import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import worker from './worker.js'

const origin = 'https://sev4nk.github.io'
const schema = readFileSync(new URL('./schema.sql', import.meta.url), 'utf8')

// Adaptateur local des seuls appels D1 utilisés. Chaque batch est transactionnel.
function database(t) {
  const db = new DatabaseSync(':memory:')
  db.exec('PRAGMA foreign_keys=ON')
  db.exec(schema)
  t.after(() => db.close())
  return {
    db,
    prepare(sql) {
      const statement = db.prepare(sql)
      return {
        bind(...args) {
          const values = Object.fromEntries(args.map((x, i) => [i+1, x]))
          return {
            run: () => statement.run(values),
            all: () => ({results:statement.all(values)}),
            first: () => statement.get(values) ?? null
          }
        }
      }
    },
    batch(queries) {
      db.exec('BEGIN')
      try {
        const results = queries.map(q => q.all())
        db.exec('COMMIT')
        return results
      } catch (e) {
        db.exec('ROLLBACK')
        throw e
      }
    }
  }
}

function setup(t) {
  const env = { DB:database(t) }
  async function send(route, who, content, options = {}) {
    const [method, path] = route.split(' ')
    const headers = {Origin:origin, 'Content-Type':'application/json', 'CF-Connecting-IP':'192.0.2.1', ...options}
    if (who) headers.Authorization = 'Bearer ' + who.token
    const body = typeof content === 'string' ? content : JSON.stringify(content)
    return worker.fetch(new Request('https://local.invalid' + path, { method, headers, body }), env)
  }
  async function call(route, who, content, status = 200, options) {
    const response = await send(route, who, content, options)
    const result = await response.json()
    assert.equal(response.status, status, route + ' — ' + (result.error ?? response.status))
    if (status !== 200) assert.equal(typeof result.error, 'string')
    return result
  }
  const join = name => call('POST /join', null, {name})
  const connect = async (alice, bob) => {
    const {code} = await call('POST /invite', alice, {})
    return call('POST /accept', bob, {code})
  }
  return {env, send, call, join, connect, db:env.DB.db}
}

const session = {id:'1-1-A',day:'2026-12-28',title:'Renforcement A',sport:'gym',seconds:960,done:22,level:1}
const plan = {serial:1,start:'2026-12-28',weeks:12,race:'',focus:'moto',mode:'balanced',weekly:120,sessions:[session]}

test('Origine autorisée, prévol CORS et authentification par appareil', async t => {
  const {send, call, join, db} = setup(t)
  const preflight = await send('OPTIONS /team')
  assert.equal(preflight.status, 204)
  assert.equal(preflight.headers.get('access-control-allow-origin'), origin)
  const rejected = await send('POST /join', null, {name:'Ana'}, {Origin:'https://example.com'})
  assert.equal(rejected.status, 403)
  assert.equal(rejected.headers.get('access-control-allow-origin'), null)
  await call('GET /team', null, undefined, 401)
  await call('GET /team', {token:'0'.repeat(64)}, undefined, 401)
  const ana = await join('Ana')
  assert.match(ana.token, /^[0-9a-f]{64}$/)
  assert.equal(db.prepare('SELECT token_hash FROM members').get().token_hash,
    Buffer.from(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(ana.token))).toString('hex'))
  const team = await send('GET /team', ana)
  assert.match(team.headers.get('cache-control'), /no-store/)
  assert.deepEqual(await team.json(), {me:{id:ana.id,name:'Ana',updated:0},peers:[],comments:[]})
  await call('GET /team?token=forbidden', ana, undefined, 400)
})

test('Un aperçu ne consomme rien, une seule acceptation concurrente crée la paire', async t => {
  const {send, call, join, db} = setup(t)
  const ana = await join('Ana'), bob = await join('Bob'), cam = await join('Cam')
  const now = Date.now()
  const {code,expires} = await call('POST /invite', ana, {})
  assert.ok(expires >= now + 48*3600000 && expires <= Date.now() + 48*3600000)
  assert.notEqual(db.prepare('SELECT code_hash FROM invites').get().code_hash, code)
  assert.deepEqual(await call('POST /preview', null, {code}), {name:'Ana'})
  assert.deepEqual((await call('GET /team', ana)).peers, [])
  await call('POST /accept', ana, {code}, 409)
  const requests = await Promise.all([bob,cam].map(u => send('POST /accept',u,{code})))
  assert.deepEqual(requests.map(r => r.status).sort(), [200,409])
  const winner = requests[0].ok ? bob : cam
  assert.deepEqual(await requests.find(r=>r.ok).json(), {id:ana.id,name:'Ana'})
  assert.equal((await call('GET /team', winner)).peers[0].id, ana.id)
  assert.equal((await call('GET /team', ana)).peers[0].id, winner.id)
  await call('POST /preview', null, {code}, 404)
  await call('POST /accept', winner, {code}, 409)
  assert.deepEqual(await call('GET /plan/'+ana.id, winner), {id:ana.id,name:'Ana',plan:null})
})

test('Remplacement, annulation et expiration d’une invitation', async t => {
  const {call, join, db} = setup(t)
  const ana = await join('Ana'), bob = await join('Bob')
  const create = async () => ({code:(await call('POST /invite', ana, {})).code})
  const first = await create(), second = await create()
  await call('POST /accept', bob, first, 409)
  await call('DELETE /invite', ana)
  await call('POST /preview', null, second, 404)
  const last = await create()
  db.exec('UPDATE invites SET expires=0')
  await call('POST /accept', bob, last, 409)
  await call('POST /preview', null, last, 404)
})

test('Plan et messages privés entre deux membres, même avec un partenaire commun', async t => {
  const {call, join, connect} = setup(t)
  const ana = await join('Ana'), bob = await join('Bob'), cam = await join('Cam')
  await call('PUT /plan', ana, {plan})
  await call('GET /plan/'+ana.id, bob, undefined, 404)
  await connect(ana,bob)
  await connect(ana,cam)
  assert.deepEqual((await call('GET /plan/'+ana.id,bob)).plan, plan)
  assert.ok((await call('GET /team',bob)).peers[0].updated)
  const data = {peer:bob.id,owner:ana.id,session:session.id,text:'Bon relais !'}
  await call('POST /comments', ana, data)
  await call('POST /comments', bob, {...data,peer:ana.id,text:'Merci'})
  await call('POST /comments', ana, {...data,session:'1-2-A'}, 409)
  await call('POST /comments', cam, data, 400)
  await call('POST /comments', cam, {...data,owner:bob.id}, 409)
  assert.deepEqual((await call('GET /team',cam)).comments, [])
  const {comments} = await call('GET /team',bob)
  assert.deepEqual(comments, (await call('GET /team',ana)).comments)
  assert.deepEqual(comments.map(c => [c.author,c.peer,c.text]), [[ana.id,bob.id,data.text],[bob.id,ana.id,'Merci']])
  await call('DELETE /comments/'+comments[0].id,bob,undefined,404)
  await call('DELETE /comments/'+comments[0].id,ana)
  assert.equal((await call('GET /team',bob)).comments.length,1)
  await call('PUT /plan',ana,{plan:{...plan,sessions:[]}})
  assert.deepEqual((await call('GET /team',bob)).comments, [])
})

test('Retrait mutuel, effacement des échanges et suppression du profil', async t => {
  const {call, join, connect, db} = setup(t)
  const ana = await join('Ana'), bob = await join('Bob')
  await connect(ana,bob)
  await call('PUT /plan',ana,{plan})
  const post = () => call('POST /comments', bob, {peer:ana.id,owner:ana.id,session:session.id,text:'À demain'})
  await post()
  await call('DELETE /peers/'+ana.id,bob)
  await call('GET /plan/'+bob.id,ana,undefined,404)
  await call('GET /plan/'+ana.id,bob,undefined,404)
  await connect(ana,bob)
  assert.deepEqual((await call('GET /team',ana)).comments, [])
  await post()
  await call('POST /invite',ana,{})
  await call('DELETE /me',ana)
  await call('GET /team',ana,undefined,401)
  assert.deepEqual((await call('GET /team',bob)).peers, [])
  for(const name of ['pairs','invites','comments']) {
    assert.equal(db.prepare('SELECT count(*) AS n FROM '+name).get().n,0)
  }
})

test('Le plan refuse les données privées, les champs inconnus et les volumes invalides', async t => {
  const {call, join} = setup(t)
  const ana = await join('Ana')
  for(const changed of [{vma:15},{weekly:59},{start:'2026-02-31'},{sessions:[session,session]},
    {sessions:[{...session,notes:'confidentiel'}]}, {sessions:[{...session,done:-1}]}]){
    await call('PUT /plan',ana,{plan:{...plan,...changed}},400)
  }
  await call('PUT /plan',ana,'{',400)
  await call('PUT /plan',ana,'x'.repeat(131073),413)
  await call('PUT /plan',ana,{plan},415,{'Content-Type':'text/plain'})
  assert.equal((await call('GET /plan/'+ana.id,ana)).plan,null)
})

test('Une erreur SQL au milieu de l’acceptation annule la transaction entière', async t => {
  const {call, join, db} = setup(t)
  const ana = await join('Ana'), bob = await join('Bob')
  const {code} = await call('POST /invite',ana,{})
  db.exec("CREATE TRIGGER stop_accept BEFORE DELETE ON invites BEGIN SELECT RAISE(ABORT,'arrêt'); END")
  await call('POST /accept',bob,{code},503)
  assert.deepEqual((await call('GET /team',bob)).peers,[])
  assert.deepEqual(await call('POST /preview',null,{code}),{name:'Ana'})
})

test('Les quotas fonctionnent avec ou sans le binding facultatif de limitation', async t => {
  const {call, join, env} = setup(t)
  for(let i=0;i<10;i++) await join('Pilote '+i)
  await call('POST /join',null,{name:'Encore'},429)
  env.LIMITER = {limit: async ({key}) => {
    assert.match(key,/^[0-9a-f]{64}$/)
    return {success:false}
  }}
  await call('POST /preview',null,{code:'0'.repeat(64)},429)
})

test('Le plafond est contrôlé aussi pour le membre qui a généré l’invitation', async t => {
  const {call, join, db} = setup(t)
  const ana = await join('Ana'), bob = await join('Bob')
  const insert = db.prepare('INSERT INTO members(id,name,token_hash) VALUES (?,?,?)')
  const link = db.prepare('INSERT INTO pairs(id,a,b) VALUES (?,?,?)')
  for(let i=0;i<30;i++){
    const id = crypto.randomUUID()
    insert.run(id,'Pilote '+i,'test'+i)
    link.run(crypto.randomUUID(),...[id,ana.id].sort())
  }
  const {code} = await call('POST /invite',ana,{})
  await call('POST /accept',bob,{code},409)
  assert.equal((await call('GET /team',ana)).peers.length,30)
  assert.equal((await call('GET /team',bob)).peers.length,0)
})

test('Un plan proche de la taille maximale reste lisible et permet les commentaires', async t => {
  const {call, join, connect} = setup(t)
  const ana = await join('Ana'), bob = await join('Bob')
  await connect(ana,bob)
  const sessions = Array.from({length:500}, (_, i) => ({
    ...session, title:'É'.repeat(70), id:'c'+String(i).padStart(13,'0')
  }))
  const large = {...plan,sessions}
  assert.ok(Buffer.byteLength(JSON.stringify(large)) > 100000)
  await call('PUT /plan',ana,{plan:large})
  const read = await call('GET /plan/'+ana.id,bob)
  assert.equal(read.plan.sessions.length,500)
  const message = {peer:ana.id, owner:ana.id, session:sessions.at(-1).id, text:'OK'}
  await call('POST /comments',bob,message)
  await call('PUT /plan',ana,{plan:large})
  assert.equal((await call('GET /team',ana)).comments.length,1)
  await call('PUT /plan',ana,{plan:{...plan,sessions:[...sessions,session]}},400)
})
