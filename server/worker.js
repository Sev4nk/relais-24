const ORIGIN = 'https://sev4nk.github.io'
const LIMIT = 128 * 1024
const PEERS = 30
const MESSAGES = 100
const HOUR = 3600000
const SECRET = /^[0-9a-f]{64}$/
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/
const SESSION = /^(?:c[\da-f-]{8,50}|\d+-\d+-(?:easy|long|quality|A|B))$/
const success = { ok: true }

class ApiError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

function check(condition, message = 'Données invalides.', status = 400) {
  if (!condition) throw new ApiError(status, message)
}

const hex = bytes => Array.from(bytes, n => n.toString(16).padStart(2, '0')).join('')
const secret = () => hex(crypto.getRandomValues(new Uint8Array(32)))
const digest = async text => hex(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))))
const int = (x, min, max) => Number.isInteger(x) && x >= min && x <= max
const matches = (x, pattern) => typeof x === 'string' && pattern.test(x)
const text = (x, min, max) => typeof x === 'string' && x.length <= max && x.trim().length >= min &&
  !/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f\u202a-\u202e\u2066-\u2069]/u.test(x)
const day = x => matches(x, /^20\d\d-\d\d-\d\d$/) && Number.isFinite(Date.parse(x)) &&
  new Date(x).toISOString().slice(0, 10) === x

function fields(value, keys) {
  check(value && typeof value === 'object' && !Array.isArray(value) &&
    Object.keys(value).length === keys.length && keys.every(k => Object.hasOwn(value, k)),
    'Champs manquants ou non autorisés.')
  return value
}

// La taille réelle est bornée aussi en l’absence de Content-Length.
async function read(request, keys) {
  check(request.headers.get('Content-Type')?.split(';')[0].trim().toLowerCase() === 'application/json',
    'Format JSON requis.', 415)
  const over = 'Données trop volumineuses (128 Kio maximum).'
  check(Number(request.headers.get('Content-Length')) <= LIMIT, over, 413)
  check(request.body, 'Corps JSON manquant.')
  const reader = request.body.getReader()
  const bytes = new Uint8Array(LIMIT)
  let length = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    if (length + value.byteLength > LIMIT) {
      await reader.cancel()
      throw new ApiError(413, over)
    }
    bytes.set(value, length)
    length += value.byteLength
  }
  let body
  try {
    body = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes.subarray(0, length)))
  } catch {
    throw new ApiError(400, 'JSON illisible.')
  }
  return fields(body, keys)
}

function validatePlan(plan) {
  fields(plan, ['serial', 'start', 'weeks', 'race', 'focus', 'mode', 'weekly', 'sessions'])
  check(int(plan.serial, 1, 1e6) && int(plan.weeks, 4, 24) && int(plan.weekly, 60, 240) &&
    ['moto', 'cardio', 'strength'].includes(plan.focus) &&
    ['balanced', 'base', 'light'].includes(plan.mode), 'Paramètres du plan invalides.')
  check(day(plan.start) && new Date(plan.start).getUTCDay() === 1 &&
    (plan.race === '' || (day(plan.race) &&
      Math.floor((Date.parse(plan.race) - Date.parse(plan.start)) / 604800000) === plan.weeks)),
    'Dates du plan invalides.')
  check(Array.isArray(plan.sessions) && plan.sessions.length <= 500, '500 séances au maximum.')
  const seen = new Set()
  for (const s of plan.sessions) {
    fields(s, ['id', 'day', 'title', 'sport', 'seconds', 'done', 'level'])
    check(matches(s.id, SESSION) && s.id.length <= 60 && !seen.has(s.id) && day(s.day) &&
      text(s.title, 1, 70) && !/[\r\n\t]/.test(s.title) && ['run', 'gym', 'moto'].includes(s.sport) &&
      int(s.seconds, 60, 86400) && int(s.done, 0, 1440) && int(s.level, 0, 12),
      'Séance invalide ou en double.')
    seen.add(s.id)
  }
}

// Fenêtres fixes. L’adresse IP ne quitte pas le Worker et change d’empreinte à chaque fenêtre.
async function authorize(request, sql, env, route, now) {
  const ip = request.headers.get('CF-Connecting-IP') || 'local'
  const publicRoute = route === 'POST /join' || route === 'POST /preview'
  if (publicRoute && env.LIMITER) {
    const key = await digest('public/' + Math.floor(now / (24 * HOUR)) + '/' + ip)
    const { success } = await env.LIMITER.limit({ key })
    check(success, 'Trop de demandes. Réessaie plus tard.', 429)
  }
  const queries = [sql('DELETE FROM quotas WHERE expires <= ?1', now)]
  const quota = async (group, period, max) => {
    const until = (Math.floor(now / period) + 1) * period
    const bucket = await digest('quota/' + group + '/' + until + '/' + ip)
    queries.push(sql(`INSERT INTO quotas (bucket,expires,hits) VALUES (?1,?2,1)
      ON CONFLICT(bucket) DO UPDATE SET hits = hits+1 WHERE hits < ?3 RETURNING hits`,
      bucket, until, max))
  }
  await quota('all', 60000, 120)
  if (route === 'POST /join') await quota('join', HOUR, 10)
  if (['POST /invite', 'POST /preview', 'POST /accept', 'POST /comments'].includes(route)) await quota(route, 60000, 30)
  if (!publicRoute) {
    const token = request.headers.get('Authorization')?.match(/^Bearer ([0-9a-f]{64})$/)?.[1]
    check(token, 'Accès non reconnu sur cet appareil.', 401)
    queries.push(sql('SELECT id FROM members WHERE token_hash = ?1', await digest(token)))
  }
  const results = await env.DB.batch(queries)
  const user = publicRoute ? null : results.pop().results[0]
  check(results.slice(1).every(row => row.results.length), 'Trop de demandes. Réessaie plus tard.', 429)
  check(publicRoute || user, 'Accès non reconnu sur cet appareil.', 401)
  return user?.id
}

async function accept(db, sql, me, code) {
  check(matches(code, SECRET), 'Code d’invitation invalide.')
  const hash = await digest(code)
  const id = crypto.randomUUID()
  // Aucun accès validé par une lecture préliminaire. Même sous concurrence,
  // seule la requête qui a ajouté la paire peut consommer cette invitation.
  const [, , inviter] = await db.batch([
    sql(`INSERT INTO pairs (id,a,b)
      SELECT ?1,min(owner,?2),max(owner,?2) FROM invites
      WHERE code_hash = ?3 AND expires > ?4 AND owner <> ?2
        AND (SELECT count(*) FROM pairs WHERE a = ?2 OR b = ?2) < ?5
        AND (SELECT count(*) FROM pairs WHERE a = invites.owner OR b = invites.owner) < ?5
      ON CONFLICT(a,b) DO NOTHING`, id, me, hash, Date.now(), PEERS),
    sql('DELETE FROM invites WHERE code_hash = ?1 AND EXISTS (SELECT 1 FROM pairs WHERE id = ?2)', hash, id),
    sql(`SELECT m.id,m.name FROM pairs p JOIN members m ON m.id = CASE WHEN p.a = ?1 THEN p.b ELSE p.a END
      WHERE p.id = ?2`, me, id)
  ])
  check(inviter.results.length, 'Invitation expirée, déjà utilisée, lien existant ou limite de 30 partenaires atteinte.', 409)
  return inviter.results[0]
}

async function api(request, env) {
  const { pathname, search } = new URL(request.url)
  check(!search, 'Aucun paramètre dans l’adresse.')
  const [, resource, target] = pathname.split('/')
  const route = request.method + ' /' + resource
  const targeted = ['GET /plan', 'DELETE /comments', 'DELETE /peers'].includes(route)
  check(targeted ? (matches(target, UUID) && pathname === '/' + resource + '/' + target) :
    pathname === '/' + resource && ['POST /join', 'GET /team', 'POST /invite', 'DELETE /invite',
      'POST /preview', 'POST /accept', 'PUT /plan', 'POST /comments', 'DELETE /me'].includes(route),
    'Ressource introuvable.', 404)
  if (['GET', 'DELETE'].includes(request.method) && request.body) {
    // Workers peut exposer un flux vide pour une requête DELETE sans contenu.
    const reader = request.body.getReader()
    const { done } = await reader.read()
    if (!done) await reader.cancel()
    check(done, 'Aucun corps attendu.')
  }
  const db = env.DB
  const sql = (query, ...values) => db.prepare(query).bind(...values)
  const now = Date.now()
  const me = await authorize(request, sql, env, route, now)

  switch (route) {
    case 'POST /join': {
      const { name } = await read(request, ['name'])
      check(text(name, 2, 32) && !/[\r\n\t]/.test(name), 'Choisis un pseudo de 2 à 32 caractères.')
      const token = secret()
      const id = crypto.randomUUID()
      await sql('INSERT INTO members (id,token_hash,name) VALUES (?1,?2,?3)', id, await digest(token), name.trim()).run()
      return { id, token }
    }
    case 'GET /team': {
      const [self, peers, comments] = await db.batch([
        sql('SELECT id,name,updated FROM members WHERE id = ?1', me),
        sql(`SELECT m.id,m.name,m.updated FROM pairs p
          JOIN members m ON m.id = CASE WHEN p.a = ?1 THEN p.b ELSE p.a END
          WHERE p.a = ?1 OR p.b = ?1 ORDER BY m.name,m.id`, me),
        sql(`SELECT c.id,c.author,c.owner,c.session,c.text,c.created,
          CASE WHEN c.author = p.a THEN p.b ELSE p.a END AS peer
          FROM pairs p JOIN comments c ON c.pair_id = p.id
          WHERE p.a = ?1 OR p.b = ?1 ORDER BY c.created,c.rowid`, me)
      ])
      check(self.results.length, 'Profil supprimé.', 401)
      return { me: self.results[0], peers: peers.results, comments: comments.results }
    }
    case 'POST /invite': {
      await read(request, [])
      const code = secret()
      const expires = Date.now() + 48 * HOUR
      await db.batch([
        sql('DELETE FROM invites WHERE expires <= ?1', now),
        sql(`INSERT INTO invites (owner,code_hash,expires) VALUES (?1,?2,?3)
          ON CONFLICT(owner) DO UPDATE SET code_hash = excluded.code_hash, expires = excluded.expires`,
          me, await digest(code), expires)
      ])
      return { code, expires }
    }
    case 'DELETE /invite':
      await sql('DELETE FROM invites WHERE owner = ?1', me).run()
      return success
    case 'POST /preview': {
      const { code } = await read(request, ['code'])
      check(matches(code, SECRET), 'Code d’invitation invalide.')
      const inviter = await sql(`SELECT m.name FROM invites i JOIN members m ON m.id = i.owner
        WHERE i.code_hash = ?1 AND i.expires > ?2`, await digest(code), Date.now()).first()
      check(inviter, 'Invitation expirée ou indisponible.', 404)
      return inviter
    }
    case 'POST /accept':
      return accept(db, sql, me, (await read(request, ['code'])).code)
    case 'DELETE /peers': {
      const [, result] = await db.batch([
        sql(`DELETE FROM invites WHERE owner = ?1
          AND EXISTS (SELECT 1 FROM pairs WHERE a = min(?1,?2) AND b = max(?1,?2))`, me, target),
        sql('DELETE FROM pairs WHERE a = min(?1,?2) AND b = max(?1,?2) RETURNING id', me, target)
      ])
      check(result.results.length, 'Partenaire introuvable.', 404)
      return success
    }
    case 'PUT /plan': {
      const { plan } = await read(request, ['plan'])
      validatePlan(plan)
      const [result] = await db.batch([
        sql('UPDATE members SET plan = ?1, updated = max(updated+1,?2) WHERE id = ?3 RETURNING id',
          JSON.stringify(plan), now, me),
        sql(`DELETE FROM comments WHERE owner = ?1 AND session NOT IN
          (SELECT json_extract(value,'$.id') FROM members, json_each(members.plan,'$.sessions') WHERE members.id = ?1)`, me)
      ])
      check(result.results.length, 'Profil supprimé.', 401)
      return success
    }
    case 'GET /plan': {
      const member = await sql(`SELECT id,name,plan FROM members WHERE id = ?1 AND
        (id = ?2 OR EXISTS (SELECT 1 FROM pairs WHERE a = min(?1,?2) AND b = max(?1,?2)))`, target, me).first()
      check(member, 'Planning inaccessible.', 404)
      return { ...member, plan: JSON.parse(member.plan) }
    }
    case 'POST /comments': {
      const { peer, owner, session, text: message } = await read(request, ['peer', 'owner', 'session', 'text'])
      check(matches(peer, UUID) && [me, peer].includes(owner) && matches(session, SESSION) &&
        session.length <= 60 && text(message, 1, 400), 'Commentaire invalide (400 caractères maximum).')
      const result = await sql(`INSERT INTO comments (id,pair_id,author,owner,session,text,created)
        SELECT ?1,p.id,?2,?3,?4,?5,?6 FROM pairs p
        WHERE p.a = min(?2,?7) AND p.b = max(?2,?7)
          AND EXISTS (SELECT 1 FROM members, json_each(members.plan,'$.sessions')
            WHERE members.id = ?3 AND json_extract(value,'$.id') = ?4)
          AND (SELECT count(*) FROM comments WHERE pair_id = p.id) < ?8
        RETURNING id`, crypto.randomUUID(), me, owner, session, message.trim(), now, peer, MESSAGES).all()
      check(result.results.length, 'Séance inaccessible ou limite de 100 messages entre ces deux membres atteinte.', 409)
      return success
    }
    case 'DELETE /comments': {
      const result = await sql('DELETE FROM comments WHERE id = ?1 AND author = ?2 RETURNING id', target, me).all()
      check(result.results.length, 'Commentaire introuvable.', 404)
      return success
    }
    case 'DELETE /me':
      await sql('DELETE FROM members WHERE id = ?1', me).run()
      return success
  }
}

export default {
  async fetch(request, env) {
    const headers = { 'Cache-Control': 'private, no-store', Vary: 'Origin', 'X-Content-Type-Options': 'nosniff' }
    try {
      check(request.headers.get('Origin') === ORIGIN, 'Origine non autorisée.', 403)
      headers['Access-Control-Allow-Origin'] = ORIGIN
      if (request.method === 'OPTIONS') {
        return new Response(null, { status: 204, headers: {
          ...headers, 'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
          'Access-Control-Allow-Headers': 'Authorization, Content-Type', 'Access-Control-Max-Age': '600'
        } })
      }
      return Response.json(await api(request, env), { headers })
    } catch (e) {
      const known = e instanceof ApiError
      return Response.json({ error: known ? e.message : 'Service temporairement indisponible.' },
        { status: known ? e.status : 503, headers })
    }
  }
}
