import { sharedPlan, copySchedule } from './sharing.js'
import {
  monday,
  shift,
  range,
  cap,
  full,
  today,
  types,
  duration,
  focuses,
  modes,
  dayOf,
  minutes
} from './model.js'

const base = 'https://relais24-equipe.suivi-sync.workers.dev'
const site = 'https://sev4nk.github.io/relais-24/'
const authKey = 'relais24.team.device'
const $ = (s) => document.querySelector(s)
const validCode = (s) => /^[a-f0-9]{64}$/.test(s)
const stamp = (t) =>
  new Date(t).toLocaleString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
const consent =
  'Tes partenaires verront ton pseudo, ton objectif, le volume de course, les dates, les titres et les durées des séances, y compris tes ajouts personnels et les séances réalisées. VMA, effort et notes restent privés.'

export function createTeam(ui) {
  const {
    btn,
    ic,
    esc,
    iconBtn,
    heading,
    field,
    note,
    panel,
    open,
    close,
    confirmAction,
    toast,
    navigate,
    render,
    getDb,
    onScreen,
    shareable,
    importPlan
  } = ui
  let token = '',
    data,
    peer,
    remote,
    week,
    thread,
    code = '',
    sender = '',
    failure = '',
    busy = false,
    loading = false
  let dirty = false,
    syncTimer,
    refreshTimer,
    activeSync,
    inviteUrl = ''
  const local = () => sharedPlan(getDb())
  const redraw = () => {
    if (onScreen()) render()
  }
  const other = (c) => (c.author === data.me.id ? c.peer : c.author)
  const seenKey = authKey + '.seen'
  let seenAt = 0
  const unread = () => data?.comments.some((c) => c.author !== data.me.id && c.created > seenAt)
  const badge = () => (unread() ? '<i class="team-badge" aria-label="Nouveau commentaire"></i>' : '')
  function updateBadge() {
    const tab = $('nav [data-value=team]')
    tab?.querySelector('.team-badge')?.remove()
    if (tab && unread()) tab.insertAdjacentHTML('beforeend', badge())
  }
  const partner = (id) => data?.peers.find((x) => x.id === id)
  const name = (id) => (id === data.me.id ? 'Moi' : esc(partner(id)?.name || 'Ancien partenaire'))
  function status(msg) {
    const target = $('dialog[open] .team-alert')
    if (target) target.textContent = msg
    else {
      failure = msg
      redraw()
      if (!onScreen()) toast(msg)
    }
  }
  async function api(path, method = 'GET', body) {
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 15000)
    try {
      const response = await fetch(base + path, {
        method,
        credentials: 'omit',
        cache: 'no-store',
        referrerPolicy: 'no-referrer',
        signal: controller.signal,
        headers: {
          ...(token ? { Authorization: 'Bearer ' + token } : {}),
          ...(body ? { 'Content-Type': 'application/json' } : {})
        },
        body: body ? JSON.stringify(body) : undefined
      })
      const json = await response.json()
      if (!response.ok) {
        if (response.status === 401 && path !== '/preview') {
          token = ''
          data = peer = remote = null
          localStorage.removeItem(authKey)
        }
        throw new Error(json.error || 'Opération impossible.')
      }
      return json
    } catch (error) {
      if (error.name === 'AbortError' || error instanceof TypeError || error instanceof SyntaxError)
        throw new Error('Connexion à l’équipe indisponible. Réessaie en ligne.')
      throw error
    } finally {
      clearTimeout(timeout)
    }
  }
  let queue = Promise.resolve()
  function run(fn) {
    queue = queue.then(async () => {
      try {
        failure = ''
        await fn()
      } catch (err) {
        status(err.message)
      }
    })
    return queue
  }
  // Serialize writes so that a slow response cannot replace a newer workout.
  async function sync() {
    if (!token || !shareable()) return
    if (activeSync) return activeSync
    activeSync = (async () => {
      while (dirty && token) {
        dirty = false
        try {
          await api('/plan', 'PUT', { plan: local() })
          localStorage.removeItem(authKey + '.pending')
        } catch (e) {
          dirty = true
          throw e
        }
      }
    })()
    try {
      await activeSync
    } finally {
      activeSync = null
    }
  }
  function scheduleSync() {
    if (!token || !shareable()) return
    dirty = true
    localStorage.setItem(authKey + '.pending', '1')
    clearTimeout(syncTimer)
    syncTimer = setTimeout(
      () =>
        sync().catch((e) => {
          failure = e.message
          redraw()
        }),
      400
    )
  }
  async function refresh() {
    if (!token) return
    try {
      await sync()
    } catch (error) {
      failure = error.message
    }
    const next = await api('/team')
    if (!token) return
    data = next
    updateBadge()
    if (peer) {
      peer = peer.id === data.me.id ? data.me : partner(peer.id)
      remote = null
      if (peer) remote = (await api('/plan/' + peer.id)).plan
    }
    redraw()
  }
  function enter() {
    clearInterval(refreshTimer)
    loading = true
    run(async () => {
      try {
        if (code) {
          try {
            sender = (await api('/preview', 'POST', { code })).name
          } catch (e) {
            if (!e.message.includes('Connexion')) code = ''
            throw e
          }
        }
        await refresh()
      } finally {
        loading = false
        redraw()
      }
    })
    refreshTimer = setInterval(() => {
      if (!onScreen()) {
        clearInterval(refreshTimer)
        return
      }
      if (token && !code && !document.hidden && !$('#modal').open && !document.activeElement?.closest('form'))
        run(refresh)
    }, 45000)
  }
  function readHash() {
    const value = new URLSearchParams(location.hash.slice(1)).get('invitation')
    if (!value) return
    history.replaceState(null, '', location.pathname + location.search)
    if (!validCode(value)) return toast('Invitation non valide.')
    code = value
    sender = ''
    peer = remote = null
    navigate('team')
  }
  function init() {
    try {
      const saved = localStorage.getItem(authKey)
      if (validCode(saved)) token = saved
      dirty = !!localStorage.getItem(authKey + '.pending')
      seenAt = Number(localStorage.getItem(seenKey) || 0)
    } catch {
      return
    }
    window.addEventListener('hashchange', readHash)
    window.addEventListener('online', () => {
      if (token) run(refresh)
    })
    readHash()
    if (token && !code && navigator.onLine) run(refresh)
    setInterval(() => {
      if (token && !code && !document.hidden && !onScreen() && !$('#modal').open && navigator.onLine)
        run(async () => {
          data = await api('/team')
          updateBadge()
        })
    }, 120000)
  }

  const warning = () =>
    failure
      ? `<div class="team-warning">${esc(failure)} ${btn('teamRefresh', 'Réessayer', 'link')}</div>`
      : ''
  const alertBox = '<div class="team-alert error" role="alert"></div>'
  const row = (action, id, icon, title, sub, extra = '') =>
    btn(
      action,
      `<span class="badge team-mark">${ic(icon, 20)}</span><span class="grow"><b>${title}</b><small>${sub}</small></span>${extra}${ic('next', 16)}`,
      'item',
      id
    )
  function welcome() {
    const invitation = code && sender
    const intro = invitation ? 'Invitation de ' + esc(sender) : 'Partager mon calendrier'
    const content = invitation
      ? 'En acceptant, vous verrez vos deux calendriers respectifs et pourrez commenter vos séances en privé.'
      : 'Invite une personne pour suivre vos entraînements, commenter une séance ou reprendre son programme.'
    return `<div class="columns team-start">
      ${panel(
        intro,
        `<p>${content}</p>
        <form class="fields" id="join-team">
        ${token ? '' : field('Pseudo visible par mes partenaires', '<input name="name" required minlength="2" maxlength="32" autocomplete="nickname" value="' + esc(getDb().profile.name.slice(0, 32)) + '" placeholder="Ton pseudo">')}
        <small>${consent}</small>
        <label class="check"><input type="checkbox" required name="consent">J’accepte de partager ces données avec ${invitation ? esc(sender) : 'les personnes que j’invite'}.</label>
        <div class="actions"><button class="btn primary" type="submit">${invitation ? 'Accepter l’invitation' : 'Activer mon espace'}</button>
        ${invitation ? btn('teamDismiss', 'Refuser') : ''}</div></form>`
      )}
      ${panel(
        'Accès privé',
        `<div class="team-guide"><b>Sur invitation uniquement</b><p>Un lien par personne, valable 48 h. Tu peux couper un accès à tout moment.</p>
      <b>Tu gardes la main</b><p>Chacun décide de ses séances. Une copie de programme évolue indépendamment.</p>
      <b>Sur cet appareil</b><p>Ton accès est lié à ce navigateur. Les données partagées sont hébergées dans une base Cloudflare en Union européenne.</p>
      ${!invitation ? btn('teamPaste', 'J’ai reçu un lien d’invitation', 'link') : ''}</div>`
      )}
    </div>`
  }
  function screen() {
    const title = heading(
      'Mon équipe',
      token && data ? 'Espace de ' + esc(data.me.name) : 'Calendriers et discussions privés',
      token && data && !code
        ? iconBtn('teamRefresh', 'reset', 'Actualiser') +
            btn('teamSettings', ic('sliders', 16) + 'Gérer') +
            btn('teamInvite', ic('share', 17) + 'Inviter', 'btn primary')
        : ''
    )
    if (!shareable())
      return title + note('Active le stockage du navigateur pour pouvoir conserver ton accès.', 'warn')
    if ((loading && !data) || (loading && code))
      return title + '<div class="empty" role="status">Ouverture de ton espace…</div>'
    if (code && !sender) return title + warning() + btn('teamDismiss', 'Fermer l’invitation')
    if (!token || code) return title + warning() + welcome()
    if (!data) return title + warning()
    if (peer && remote) return title + warning() + otherCalendar()
    if (!peer && onScreen() && unread()) {
      seenAt = Math.max(...data.comments.map((x) => x.created))
      localStorage.setItem(seenKey, String(seenAt))
      updateBadge()
    }
    const contacts = data.peers
      .map((x) =>
        row(
          'teamPeer',
          x.id,
          'user',
          esc(x.name),
          x.updated ? 'Mis à jour le ' + stamp(x.updated) : 'En attente du calendrier'
        )
      )
      .join('')
    const seen = new Set()
    const chats = data.comments
      .slice()
      .sort((a, b) => b.created - a.created)
      .filter((c) => {
        const key = [other(c), c.owner, c.session].join('/')
        if (seen.has(key)) return false
        seen.add(key)
        return true
      })
      .map((c) =>
        row(
          'teamThread',
          c.id,
          'message',
          name(other(c)) + ' · ' + stamp(c.created),
          esc((c.author === data.me.id ? 'Moi · ' : '') + c.text.slice(0, 90))
        )
      )
      .join('')
    return (
      title +
      warning() +
      `<div class="columns">
      <div>${panel(
        'Calendriers',
        `<div class="team-self"><span class="avatar">${ic('calendar', 19)}</span><div class="grow"><b>Mon calendrier</b><small>${dirty ? 'Synchronisation en attente' : data.me.updated ? 'Synchronisé le ' + stamp(data.me.updated) : 'Non partagé'}</small></div>${btn('teamSelf', 'Aperçu', 'link')}</div>
      ${contacts || `<div class="empty"><h3>Invite ton premier partenaire</h3><p>Ton calendrier sera visible uniquement après acceptation de ton lien privé.</p>${btn('teamInvite', 'Créer une invitation', 'btn')}</div>`}<div class="paste-row">${btn('teamPaste', 'J’ai reçu un lien d’invitation', 'link')}</div>`
      )}</div>
      <aside>${panel('Discussions', chats || '<p>Ouvre la séance d’un partenaire pour l’encourager, lui poser une question ou proposer un autre jour.</p>')}</aside></div>`
    )
  }
  async function join(form) {
    if (!token) {
      const name = form.elements.name.value.trim()
      if (name.length < 2) throw new Error('Choisis un pseudo d’au moins deux caractères.')
      const identity = await api('/join', 'POST', { name })
      token = identity.token
      try {
        localStorage.setItem(authKey, token)
      } catch {
        await api('/me', 'DELETE')
        token = ''
        throw new Error('Impossible de conserver ton accès sur cet appareil.')
      }
      scheduleSync()
    }
    await sync()
    if (code) {
      try {
        await api('/accept', 'POST', { code })
      } finally {
        code = sender = ''
      }
    }
    await refresh()
  }
  const linkField = () =>
    `<input id="private-link" aria-label="Lien privé" readonly value="${esc(inviteUrl)}">`
  async function invite() {
    await sync()
    const { code, expires } = await api('/invite', 'POST', {})
    inviteUrl = site + '#invitation=' + code
    open(
      'Inviter un partenaire',
      `<p>Envoie ce lien à une seule personne de confiance. Il donne accès à ton calendrier et expire le ${stamp(expires)}.</p>
      ${linkField()}<small>Ce lien remplace toute invitation précédente encore en attente.</small>
      ${alertBox}<div class="invite-actions">${btn('teamCancelInvite', 'Annuler cette invitation', 'link')}</div>`,
      btn('teamCopy', ic('copy', 16) + 'Copier le lien', 'btn primary') +
        (navigator.share ? btn('teamShare', ic('share', 16) + 'Partager') : ''),
      'compact'
    )
  }
  function settings() {
    open(
      'Gérer mon équipe',
      `<h3>${esc(data.me.name)}</h3><p>${consent}</p>
      <h3>Partenaires autorisés</h3>${data.peers.map((x) => `<div class="zone"><b class="grow">${esc(x.name)}</b>${btn('teamRemove', 'Retirer', 'link danger', x.id)}</div>`).join('') || '<p>Aucun partenaire.</p>'}
      ${btn('teamCancelInvite', 'Annuler le lien d’invitation en attente', 'link')}<hr>
      <h3>Accès sur cet appareil</h3><p>Ton identité est liée à ce navigateur. Supprime ton espace avant d’effacer les données du navigateur. Les sauvegardes du carnet ne contiennent pas ta clé d’accès.</p>
      ${btn('teamDelete', 'Supprimer mon espace partagé', 'link danger')}${alertBox}`,
      '',
      'drawer'
    )
  }
  function otherCalendar() {
    const end = shift(week, 6)
    const shown = remote.sessions.filter((s) => s.day >= week && s.day <= end)
    const first = monday([remote.start, ...remote.sessions.map((s) => s.day)].sort()[0])
    const last = monday(
      [dayOf(remote, remote.weeks, 6), remote.race, ...remote.sessions.map((s) => s.day)].sort().at(-1)
    )
    const mine = peer.id === data.me.id
    const items = Array.from({ length: 7 }, (_, i) => {
      const day = shift(week, i)
      const list = shown.filter((s) => s.day === day)
      return `<div class="day-row"><div class="day-info">${cap(full(day))}</div><div class="grow">
        ${day === remote.race ? '<b>Épreuve · 24 h moto</b>' : ''}
        ${
          list
            .map((s) =>
              btn(
                mine ? 'detail' : 'teamDiscuss',
                `<span class="badge ${s.sport}">${ic(types[s.sport].icon, 19)}</span>
        <span class="grow"><b>${esc(s.title)}</b><small>${s.done ? 'Réalisée · ' + duration(s.done) : 'Prévue · ' + duration(s.seconds / 60)}${s.level ? ' · Palier ' + s.level : ''}</small></span>
        ${ic(mine ? 'next' : 'message', 17)}`,
                'item',
                s.id
              )
            )
            .join('') || (!remote.race || day !== remote.race ? '<span class="rest">Repos</span>' : '')
        }
      </div></div>`
    }).join('')
    return `<div class="peer-head">${btn('teamHome', ic('back', 17) + 'Équipe', 'link')}<h2 class="grow">${mine ? 'Aperçu de mon calendrier' : esc(peer.name)}</h2>
      ${mine ? '' : btn('teamImport', ic('copy', 17) + 'Reprendre le plan')}</div>
      <section class="calendar panel"><div class="toolbar"><div class="dates"><div class="arrows">
      ${btn('teamPrev', ic('prev', 17), 'icon-btn', '', 'aria-label="Semaine précédente" ' + (week <= first ? 'disabled' : ''))}
      ${btn('teamNext', ic('next', 17), 'icon-btn', '', 'aria-label="Semaine suivante" ' + (week >= last ? 'disabled' : ''))}
      </div><h2>${range(week, end)}</h2></div>
      <small>${focuses[remote.focus]} · ${remote.weeks} semaines</small></div>
      <div class="week-intro"><b>Prévu · ${duration(minutes(shown))}</b><b>Réalisé · ${duration(shown.reduce((n, x) => n + x.done, 0))}</b></div>${items}</section>`
  }
  async function showPeer(id) {
    const result = await api('/plan/' + id)
    const selected = id === data.me.id ? data.me : partner(id)
    if (!result.plan || !selected) throw new Error('Ce calendrier est indisponible.')
    remote = result.plan
    peer = selected
    week = today() < remote.start || today() > dayOf(remote, remote.weeks, 6) ? remote.start : monday(today())
    redraw()
  }
  function copyForm() {
    const extras = remote.sessions.some((s) => s.id.startsWith('c'))
    open(
      'Reprendre ce plan',
      `<h3>${focuses[remote.focus]} · ${modes[remote.mode][0]}</h3>
      <p>${remote.weeks} semaines · base de ${duration(remote.weekly)} de course par semaine. Vérifie que cette charge te convient.</p>
      <form class="fields" id="copy-plan">
        ${field('Premier lundi', '<input type="date" name="start" min="2000-01-03" max="2099-12-31" required value="' + (remote.start < today() ? monday(shift(today(), 6)) : remote.start) + '">')}
        ${extras ? '<label class="check"><input type="checkbox" name="extras">Inclure les séances personnelles du partenaire</label>' : ''}
        <small>La copie remplace ton programme et ses ajustements. Tu conserves ta VMA, ton matériel, tes séances personnelles et tes bilans. Un changement de départ retire la date d’épreuve.</small>
        ${alertBox}
      </form>`,
      btn('close', 'Annuler') + '<button form="copy-plan" class="btn primary">Remplacer mon plan</button>',
      'compact'
    )
  }
  function discussButton(s) {
    return token && !getDb().skipped.includes(s.id)
      ? btn('teamMine', ic('message', 16) + 'Discuter de cette séance', 'link discuss', s.id)
      : ''
  }
  async function selectPartner(session) {
    await refresh()
    if (!data.peers.length) {
      open(
        'Discuter de cette séance',
        '<p>Ajoute un partenaire dans ton équipe pour échanger sur cette séance.</p>',
        btn('nav', 'Voir mon équipe', 'btn primary', 'team'),
        'compact'
      )
      return
    }
    open(
      'Choisir un partenaire',
      data.peers.map((x) => row('teamTo', x.id, 'user', esc(x.name), 'Discussion privée')).join('') +
        alertBox,
      '',
      'compact'
    )
    thread = { session, owner: data.me.id }
  }
  async function conversation(person, owner, session) {
    const own = owner === data.me.id
    const plan = own ? local() : (await api('/plan/' + owner)).plan
    const s = plan?.sessions.find((x) => x.id === session)
    thread = { peer: person, session, owner }
    const comments = data.comments
      .filter((c) => c.session === session && c.owner === owner && other(c) === person)
      .sort((a, b) => a.created - b.created)
    const messages = comments
      .map((c) => {
        const proposed = /^Date proposée · (20\d\d-\d\d-\d\d)$/.exec(c.text)?.[1]
        const valid = proposed && shift(proposed, 0) === proposed
        const canMove =
          valid && own && s && !s.done && c.author !== data.me.id && s.day !== proposed && proposed >= today()
        return `<div class="msg ${c.author === data.me.id ? 'mine' : ''}">
        <div><small>${name(c.author)} · ${stamp(c.created)}</small>${c.author === data.me.id ? iconBtn('teamErase', 'trash', 'Supprimer mon commentaire', c.id) : ''}</div>
        <p class="pre">${valid ? 'Date proposée · ' + full(proposed) + ' ' + proposed.slice(0, 4) : esc(c.text)}</p>
        ${canMove ? btn('teamReschedule', 'Déplacer ma séance', 'link', proposed) : ''}</div>`
      })
      .join('')
    open(
      'Discussion avec ' + name(person),
      `<small>Calendrier · ${name(owner)}</small><h2 class="title">${s ? esc(s.title) : 'Ancienne séance'}</h2>
      ${s ? '<b>' + cap(full(s.day)) + ' · ' + duration(s.done || s.seconds / 60) + '</b>' : ''}
      <div class="messages">${messages || '<small>Seuls vous deux pouvez lire cet échange.</small>'}</div>
      ${
        s && !s.done && !own
          ? `<details class="suggestion"><summary>${ic('date', 16)}Proposer un autre jour ${ic('down', 16)}</summary>
       <form id="suggest-date"><input aria-label="Jour proposé" required name="day" type="date" min="${today()}" max="2099-12-31">
       <button class="btn" type="submit">Proposer</button></form></details>`
          : ''
      }
      ${s ? '<form id="comment-team"><textarea name="text" aria-label="Commentaire privé" placeholder="Écrire un commentaire…" maxlength="400" rows="3" required></textarea></form>' : '<small>Cette séance n’est plus dans le calendrier.</small>'}
      ${alertBox}`,
      btn('teamReloadChat', ic('reset', 16) + 'Actualiser') +
        (s ? '<button type="submit" class="btn primary" form="comment-team">Envoyer</button>' : ''),
      'drawer'
    )
    $('.modal-body').scrollTop = $('.modal-body').scrollHeight
  }
  async function reloadChat() {
    await refresh()
    if (!partner(thread.peer)) {
      close()
      return
    }
    await conversation(thread.peer, thread.owner, thread.session)
  }

  document.addEventListener('submit', (e) => {
    const f = e.target
    if (!['join-team', 'copy-plan', 'comment-team', 'suggest-date', 'paste-link'].includes(f.id)) return
    e.preventDefault()
    if (f.id === 'paste-link') {
      const value = f.elements.link.value.trim()
      const incoming = value.startsWith(site + '#invitation=')
        ? value.slice((site + '#invitation=').length)
        : value
      if (!validCode(incoming)) return status('Colle le lien complet reçu de ton partenaire.')
      code = incoming
      sender = ''
      peer = remote = null
      close()
      enter()
      redraw()
      return
    }
    if (busy) return
    busy = true
    run(async () => {
      if (f.id === 'join-team') return join(f)
      if (f.id === 'comment-team' || f.id === 'suggest-date') {
        const text =
          f.id === 'comment-team' ? f.elements.text.value.trim() : 'Date proposée · ' + f.elements.day.value
        if (!text) throw new Error('Écris un commentaire.')
        await api('/comments', 'POST', { ...thread, text })
        f.reset()
        return reloadChat()
      }
      const { plan } = await api('/plan/' + peer.id)
      if (JSON.stringify(plan) !== JSON.stringify(remote))
        throw new Error('Ce programme a changé. Actualise le calendrier et réessaie.')
      const copy = copySchedule(getDb(), plan, f.elements.start.value, !!f.elements.extras?.checked)
      peer = remote = null
      importPlan(copy)
    }).finally(() => {
      busy = false
    })
  })
  const actions = {
    teamPaste: () =>
      open(
        'Rejoindre un partenaire',
        `<form id="paste-link">${field('Lien d’invitation', '<input required type="text" name="link" autocomplete="off" placeholder="Colle ton lien ici">')}${alertBox}</form>`,
        btn('close', 'Annuler') + '<button class="btn primary" form="paste-link">Vérifier le lien</button>',
        'compact'
      ),
    teamReschedule: (day) => {
      const s = local().sessions.find((x) => x.id === thread.session)
      if (thread.owner !== data.me.id || !s || s.done) return
      confirmAction(
        'Déplacer ma séance',
        esc(s.title) +
          ' sera déplacée au ' +
          full(day) +
          ' ' +
          day.slice(0, 4) +
          '. Vérifie que cette date laisse assez de récupération.',
        () => {
          navigate('calendar')
          ui.move(s.id, day)
        },
        'Déplacer'
      )
    },
    teamRefresh: () => {
      if (peer?.id === data?.me?.id) peer = null
      enter()
    },
    teamDismiss: () => {
      sender = code = failure = ''
      enter()
      redraw()
    },
    teamSettings: settings,
    teamInvite: () => run(invite),
    teamCancelInvite: () =>
      run(async () => {
        await api('/invite', 'DELETE')
        inviteUrl = ''
        close()
        toast('Invitation annulée.')
      }),
    teamCopy: () =>
      run(async () => {
        try {
          await navigator.clipboard.writeText(inviteUrl)
          $('.invite-actions').textContent = 'Lien copié.'
        } catch {
          $('#private-link').select()
          throw new Error('Copie le lien sélectionné.')
        }
      }),
    teamShare: () =>
      run(async () => {
        try {
          await navigator.share({
            title: 'Relais 24',
            text: 'Rejoins mon équipe sur Relais 24',
            url: inviteUrl
          })
        } catch (e) {
          if (e.name !== 'AbortError') throw e
        }
      }),
    teamDelete: () =>
      confirmAction(
        'Supprimer mon espace',
        'Tes données partagées, accès et discussions seront supprimés. Ton entraînement local reste sur cet appareil.',
        () =>
          run(async () => {
            await api('/me', 'DELETE')
            token = sender = code = inviteUrl = ''
            data = peer = remote = thread = null
            dirty = false
            localStorage.removeItem(authKey)
            localStorage.removeItem(authKey + '.pending')
            localStorage.removeItem(seenKey)
            seenAt = 0
            redraw()
            toast('Espace partagé supprimé.')
          }),
        'Supprimer'
      ),
    teamRemove: (id) =>
      confirmAction(
        'Retirer ' + name(id),
        'Le partage sera coupé dans les deux sens et vos discussions seront supprimées. Les copies déjà faites restent indépendantes.',
        () =>
          run(async () => {
            await api('/peers/' + id, 'DELETE')
            peer = remote = null
            await refresh()
          }),
        'Retirer'
      ),
    teamPeer: (id) => run(() => showPeer(id)),
    teamSelf: () => run(() => showPeer(data.me.id)),
    teamHome: () => {
      peer = remote = null
      enter()
      redraw()
    },
    teamPrev: () => {
      week = shift(week, -7)
      redraw()
    },
    teamNext: () => {
      week = shift(week, 7)
      redraw()
    },
    teamImport: copyForm,
    teamMine: (id) => run(() => selectPartner(id)),
    teamTo: (id) => run(() => conversation(id, thread.owner, thread.session)),
    teamDiscuss: (id) => run(() => conversation(peer.id, peer.id, id)),
    teamThread: (id) =>
      run(() => {
        const c = data.comments.find((x) => x.id === id)
        if (!c) throw new Error('Cet échange n’est plus disponible.')
        return conversation(other(c), c.owner, c.session)
      }),
    teamReloadChat: () => run(reloadChat),
    teamErase: (id) =>
      confirmAction(
        'Retirer mon commentaire',
        'Ton partenaire ne pourra plus le lire.',
        () =>
          run(async () => {
            await api('/comments/' + id, 'DELETE')
            await reloadChat()
          }),
        'Supprimer'
      )
  }
  return { screen, init, enter, scheduleSync, discussButton, actions, badge }
}
