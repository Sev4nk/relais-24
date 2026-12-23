import { icon as ic } from './icons.js'
import { buildPlan, pace } from './plan.js'
import { exercises, strengthTarget } from './training.js'
import { createPlayer } from './player.js'
import { legacyLogs } from './legacy.js'
import { bodyMap, zones as muscleZones } from './bodymap.js'
import { bindDemos, demo, thumbnail } from './demos.js'
import { createTeam } from './team.js'
import {
  pad,
  date,
  iso,
  today,
  shift,
  monday,
  days,
  weekNo,
  dayOf,
  fr,
  short,
  full,
  cap,
  range,
  duration,
  clock,
  time,
  sum,
  minutes,
  types,
  focuses,
  modes,
  key,
  fresh,
  schedule,
  updateProfile,
  restore,
  validProfile
} from './model.js'

const $ = (s) => document.querySelector(s)
const esc = (x) => String(x ?? '').replace(/[<>"&']/g, (c) => '&#' + c.charCodeAt(0) + ';')
const btn = (a, label, cls = 'btn', value = '', attr = '') =>
  `<button type="button" class="${cls}" data-action="${a}" data-value="${esc(value)}" ${attr}>${label}</button>`
const iconBtn = (a, icon, label, value = '', cls = 'icon-btn') =>
  btn(a, ic(icon, 19), cls, value, `title="${esc(label)}" aria-label="${esc(label)}"`)
const opts = (obj, value) =>
  Object.entries(obj)
    .map(([v, s]) => `<option value="${v}" ${String(value) === v ? 'selected' : ''}>${s}</option>`)
    .join('')
const panel = (title, body, cls = '') =>
  `<section class="panel ${cls}">${title ? `<h2>${title}</h2>` : ''}${body}</section>`
const note = (s, cls = '') => `<div class="note ${cls}">${ic('info', 17)}<div>${s}</div></div>`
const tab = (action, v, current, label) =>
  btn(action, label, v === current ? 'selected' : '', v, `aria-pressed="${v === current}"`)
const navs = {
  calendar: ['calendar', 'Calendrier'],
  plan: ['layers', 'Mon plan'],
  library: ['books', 'Exercices'],
  history: ['chart', 'Suivi'],
  team: ['team', 'Équipe']
}
const main = $('#main'),
  dlg = $('#modal'),
  small = matchMedia('(max-width: 860px)')
bindDemos(dlg)
const toast = (text) => {
  const box = $('#toast')
  box.textContent = text
  box.className = 'shown'
  clearTimeout(toast.timer)
  toast.timer = setTimeout(() => (box.className = ''), 3600)
}
let db,
  loadError = false
try {
  const raw = localStorage.getItem(key)
  db = raw ? restore(raw) : fresh()
  if (!raw) {
    const old = localStorage.getItem('relais24.le-mans.2027')
    if (old) {
      try {
        db.logs = legacyLogs(JSON.parse(old))
      } catch {
        toast('Ancien carnet illisible. La copie d’origine reste disponible.')
      }
    }
    localStorage.setItem(key, JSON.stringify(db))
  }
} catch {
  db = fresh()
  loadError = true
}
let p = db.profile,
  weeks,
  sessions,
  view = small.matches ? 'week' : 'month',
  page = 'calendar'
let cursor,
  activeId,
  player,
  draft,
  filter = 'all',
  pending,
  install
const end = () => dayOf(p, p.weeks, 6)
const currentWeek = () => Math.min(p.weeks, Math.max(1, weekNo(p, today())))
function resetCursor() {
  const target = today() < p.start ? p.start : today() > end() ? end() : today()
  cursor = view === 'month' && target === p.start ? shift(target, 10) : target
}
resetCursor()
const byId = (id) => sessions.find((s) => s.id === id)
const inRange = (start, finish) => sessions.filter((s) => s.day >= start && s.day <= finish)
const skipped = (s) => db.skipped.includes(s.id)
const planned = (arr) => arr.filter((s) => !skipped(s))
const done = (arr) => arr.filter((s) => db.logs[s.id])
const custom = (s) => s.id.startsWith('c')
const heading = (name, sub, buttons = '') =>
  `<div class="heading"><div><h1>${name}</h1>${sub ? `<div class="subtitle">${sub}</div>` : ''}</div><div class="actions">${buttons}</div></div>`
const modify = () => btn('profile', ic('sliders', 17) + 'Personnaliser le plan', 'btn modify')
const addBtn = (day) => btn('add', ic('plus', 18) + 'Ajouter une séance', 'btn primary add', day)
const sportIcon = (sport, size = 18) => ic(types[sport].icon, size)
const category = (sport) => `<span class="category ${sport}">${sportIcon(sport)}${types[sport].name}</span>`
const nextFree = () => (today() >= p.start && today() <= end() ? today() : p.start)

function save(msg) {
  try {
    if (loadError) throw new Error()
    localStorage.setItem(key, JSON.stringify(db))
    if (msg) toast(msg)
    team.scheduleSync()
  } catch {
    toast('Sauvegarde locale indisponible. Exporte tes données avant de partir.')
  }
  render()
}
function render() {
  p = db.profile
  ;({ weeks, sessions } = schedule(db))
  const profile = p.name ? esc(p.name) : 'Mon profil'
  $('#head').innerHTML = `<div class="wrap topbar">
    ${btn('nav', `<img src="./assets/icon.svg" width="34" height="34" alt=""><span>Relais<strong>24</strong></span>`, 'brand', 'calendar')}
    <nav aria-label="Menu principal">${Object.entries(navs)
      .map(([id, [icon, name]]) =>
        btn(
          'nav',
          ic(icon, 18) + name + (id === 'team' ? team.badge() : ''),
          id === page ? 'active' : '',
          id,
          id === page ? 'aria-current="page"' : ''
        )
      )
      .join('')}</nav>
    <div class="account">${iconBtn('help', 'help', 'Aide et repères')}${btn('account', `<span class="avatar">${p.name ? esc(cap(p.name.slice(0, 1))) : ic('user', 18)}</span><span class="uname">${profile}</span>${ic('down', 15)}`, 'user', '', 'aria-label="Mon profil et mes données"')}</div>
    </div>`
  document.title = navs[page][1] + ' · Relais 24'
  main.innerHTML =
    (loadError
      ? note(
          'Lecture du suivi impossible. Cette session est temporaire. Vérifie le stockage de ton navigateur.',
          'warn'
        )
      : '') + { calendar, library, plan: planPage, history: historyPage, team: team.screen }[page]()
}
function navigate(id) {
  close()
  page = id
  if (page === 'team') team.enter()
  render()
  window.scrollTo(0, 0)
}

function open(title, body, foot = '', cls = '', back = '', label = 'Retour') {
  dlg.className = cls
  dlg.innerHTML = `<div class="modal-head">${back ? iconBtn(back, 'back', label) : ''}<h2 id="modal-title">${title}</h2>${iconBtn('close', 'close', 'Fermer')}</div>
  <div class="modal-body">${body}</div>${foot ? `<div class="modal-foot">${foot}</div>` : ''}`
  if (!dlg.open) dlg.showModal()
  dlg.scrollTop = 0
  dlg.querySelector('.modal-head button:last-child').focus({ preventScroll: true })
}
function close() {
  player?.destroy()
  player = null
  dlg.close()
  dlg.innerHTML = ''
}
function confirmAction(title, message, action, label = 'Confirmer') {
  pending = action
  open(title, `<p>${message}</p>`, btn('close', 'Annuler') + btn('confirm', label, 'btn primary'), 'compact')
}
dlg.addEventListener('cancel', (e) => {
  e.preventDefault()
  requestClose()
})
dlg.addEventListener('click', (e) => {
  if (e.target !== dlg) return
  const b = dlg.getBoundingClientRect()
  if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom) requestClose()
})
function requestClose() {
  if (player) {
    player.pause()
    if (!confirm('Quitter le minuteur en cours ?')) return
  }
  close()
}

// Calendar
const weekdays = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche']
function bounds() {
  if (view === 'week') return [monday(cursor), shift(monday(cursor), 6)]
  const first = cursor.slice(0, 7) + '-01'
  const last = iso(new Date(date(first).getFullYear(), date(first).getMonth() + 1, 0, 12))
  if (view === 'list') return [first, last]
  return [monday(first), shift(monday(last), 6)]
}
function changePeriod(n) {
  const d = date(cursor)
  cursor = view === 'week' ? shift(cursor, n * 7) : iso(new Date(d.getFullYear(), d.getMonth() + n, 1, 12))
  render()
}
function calendar() {
  const [start, finish] = bounds()
  const dateTitle =
    view === 'week' ? range(start, finish) : cap(fr(cursor, { month: 'long', year: 'numeric' }))
  const switcher = `<div class="seg" aria-label="Affichage">${[
    ['month', 'Mois'],
    ['week', 'Semaine'],
    ['list', 'Liste']
  ]
    .map(([v, label]) => tab('view', v, view, label))
    .join('')}</div>`
  const selection = Object.keys(types).filter(
    (k) => k !== 'moto' || p.race || db.custom.some((s) => s.sport === 'moto')
  )
  if (!selection.includes(filter)) filter = 'all'
  const legend = selection
    .map((k) =>
      btn(
        'filter',
        `<i class="dot ${k}"></i>${types[k].name}`,
        filter === 'all' || filter === k ? 'legend' : 'legend muted',
        k,
        `aria-pressed="${filter === 'all' || filter === k}"`
      )
    )
    .join('')
  const sub = btn(
    'nav',
    ic('flag', 17) + focuses[p.focus] + '<i></i>' + p.weeks + ' semaines' + ic('next', 15),
    'goal',
    'plan'
  )
  let rows = ''
  if (view === 'month' && !small.matches)
    for (let i = 0; i <= days(start, finish); i += 7) rows += weekRow(shift(start, i))
  const visible = inRange(start, finish).filter(inFilter)
  const hasPlan = finish >= p.start && start <= end()
  const target = [today(), p.start, cursor, start].find((d) => d >= start && d <= finish)
  return (
    heading('Calendrier', sub, modify() + addBtn(target)) +
    `<section class="calendar panel">
      <div class="toolbar">
        <div class="dates"><div class="arrows">${iconBtn('prev', 'prev', 'Période précédente')}${iconBtn('next', 'next', 'Période suivante')}</div>
          <h2>${dateTitle}</h2>${btn('today', 'Aujourd’hui', 'btn today')}</div>
        <div class="views"><div class="legends">${legend}</div>${switcher}</div>
      </div>
      ${!hasPlan ? note((start > end() ? 'Fin du plan le ' + short(end()) : 'Début du plan le ' + short(p.start)) + '. ' + btn('home', 'Revenir au plan', 'link')) : ''}
      ${rows ? `<div class="month"><div class="grid th">${weekdays.map((d) => `<span>${d}</span>`).join('')}<span>${ic('stats', 14)} Bilan</span></div>${rows}</div>` : ''}
      ${view === 'week' || (view === 'month' && small.matches) ? agenda(start, finish) : ''}
      ${view === 'list' ? listView(visible, cursor) : ''}
    </section>
    ${!p.name ? `<div class="assumptions">${ic('info', 15)}<span>Plan proposé pour une VMA de ${String(p.vma).replace('.', ',')} km/h et ${duration(p.weekly)} de course par semaine. ${btn('profile', 'Ajuster', 'link')}</span></div>` : ''}`
  )
}
const inFilter = (s) => filter === 'all' || s.sport === filter
const raceCard = () => `<div class="event moto race">${ic('flag', 18)} Objectif 24 h</div>`
function weekRow(start) {
  const last = shift(start, 6)
  const all = inRange(start, last),
    group = planned(all),
    w = weeks[weekNo(p, start) - 1]
  const selected = all.filter(inFilter)
  const cells = weekdays
    .map((name, i) => {
      const day = shift(start, i),
        now = day === today(),
        outside = day.slice(0, 7) !== cursor.slice(0, 7)
      const tasks = selected.filter((s) => s.day === day)
      const rest = w && !all.some((s) => s.day === day) && filter === 'all'
      const title =
        date(day).getDate() + (outside || day.endsWith('-01') ? ' ' + fr(day, { month: 'short' }) : '')
      return `<div class="cell ${now ? 'now' : ''} ${outside ? 'outside' : ''}" data-day="${day}">
      <div class="cell-top"><span>${title}</span>${iconBtn('add', 'plus', 'Ajouter le ' + full(day), day, 'day-add')}</div>
      ${day === p.race ? raceCard() : ''}
      ${tasks.map(eventTile).join('')}${rest ? '<div class="rest">' + ic('moon', 14) + 'Repos</div>' : ''}
    </div>`
    })
    .join('')
  return `<div class="grid week-row">${cells}<div class="recap">${w || all.length ? weekSummary(start, w, group) : ''}</div></div>`
}
function eventTile(s) {
  const log = db.logs[s.id],
    skip = skipped(s)
  return btn(
    'detail',
    `<span class="event-head">${sportIcon(s.sport, 19)}${log ? ic('complete', 15) : ''}
    <span>${skip ? 'Passée' : duration(log?.minutes || s.seconds / 60)}</span></span>
    <span class="event-title">${esc(s.title)}</span>`,
    'event ' + s.sport + (skip ? ' skip' : '') + (log ? ' done' : ''),
    s.id,
    `draggable="true" aria-label="${esc(full(s.day) + ' · ' + s.title + ' · ' + duration(s.seconds / 60))}"`
  )
}
function weekSummary(day, w, arr) {
  const total = minutes(arr)
  const bars = Object.keys(types)
    .map((k) => {
      const value = minutes(arr.filter((s) => s.sport === k))
      return value ? `<span class="${k}" style="width:${(100 * value) / total}%"></span>` : ''
    })
    .join('')
  return btn(
    'week',
    `<span class="recap-header">${w ? 'Semaine ' + w.number : 'Hors plan'} ${ic('next', 13)}</span>
    <strong>${duration(total)}</strong><span class="split">${bars}</span>
    <small>${done(arr).length}/${arr.length} séance${arr.length !== 1 ? 's' : ''}${done(arr).length ? ' · ' + duration(doneMinutes(arr)) : ''}</small>`,
    'recap-btn',
    day
  )
}
const doneMinutes = (arr) => sum(arr, (s) => db.logs[s.id]?.minutes || 0)
function item(s) {
  const log = db.logs[s.id]
  return btn(
    'detail',
    `<span class="badge ${s.sport}">${sportIcon(s.sport, 21)}</span>
    <span class="grow"><b>${esc(s.title)}</b><small>${skipped(s) ? 'Séance passée' : esc(s.summary || types[s.sport].name)}</small></span>
    ${log ? ic('complete', 18) : ''}<b>${duration(log?.minutes || s.seconds / 60)}</b>${ic('next', 16)}`,
    'item ' + (skipped(s) ? 'skip' : ''),
    s.id
  )
}
function agenda(start, finish) {
  const arr = inRange(start, finish)
  let html = ''
  for (let i = 0; i <= days(start, finish); i++) {
    const day = shift(start, i)
    const list = arr.filter((s) => s.day === day)
    const w = weeks[weekNo(p, day) - 1]
    if (i % 7 === 0 && w) {
      const tasks = planned(inRange(day, shift(day, 6)))
      html += `<div class="week-intro"><div><b>Semaine ${w.number} · ${w.phase}</b><small>Prévu · ${duration(minutes(tasks))} &nbsp; Fait · ${duration(doneMinutes(tasks))} (${done(tasks).length}/${tasks.length})</small></div>${btn('weekly', 'Objectif ' + ic('next', 15), 'link', w.number)}</div>`
    }
    const shown = list.filter(inFilter)
    if (!shown.length && day !== p.race && (filter !== 'all' || (!w && view === 'month'))) continue
    html += `<div class="day-row" data-day="${day}"><div class="day-info ${day === today() ? 'current' : ''}">${cap(full(day))}</div>
      <div class="grow">${day === p.race ? raceCard() : ''}${shown.map(item).join('') || (!list.length && w ? '<span class="rest">' + ic('moon', 15) + 'Repos</span>' : '')}</div>${iconBtn('add', 'plus', 'Ajouter le ' + full(day), day)}</div>`
  }
  return html || empty()
}
const empty = () => '<div class="empty">Aucune séance sur cette période.</div>'
function listView(list, c) {
  if (p.race.startsWith(c.slice(0, 7))) list.push({ day: p.race, race: true })
  const rows = list
    .sort((a, b) => a.day.localeCompare(b.day))
    .map(
      (s) =>
        `<div class="day-row"><div class="day-info">${cap(full(s.day))}</div>${s.race ? raceCard() : item(s)}</div>`
    )
    .join('')
  return rows || empty()
}

// Profile and plan selection
const submit = (form, label, cls = 'primary') =>
  `<button class="btn ${cls}" type="submit" form="${form}">${label}</button>`
const field = (label, content, cls = '') =>
  `<label class="field ${cls}"><span>${label}</span>${content}</label>`
const textInput = (name, value, max = 40, extra = '') =>
  `<input name="${name}" maxlength="${max}" value="${esc(value)}" ${extra}>`
const num = (name, value, min, max, step = 1) =>
  `<input type="number" name="${name}" min="${min}" max="${max}" step="${step}" required value="${value}" inputmode="${step === 1 ? 'numeric' : 'decimal'}">`
const dayInput = (name, value, props = 'required') =>
  `<input type="date" name="${name}" value="${value}" min="2000-01-03" max="2099-12-31" ${props}>`
const check = (name, label, checked) =>
  `<label class="check"><input type="checkbox" name="${name}" ${checked ? 'checked' : ''}>${label}</label>`
const formError = () => '<small class="error" role="alert"></small>'
const error = (msg) => {
  $('.error').textContent = msg
  $('.error').scrollIntoView({ block: 'nearest' })
}
function profile(data) {
  draft = { ...data }
  open(
    'Personnaliser mon plan',
    `<form id="profile-form" class="fields">
    ${field('Prénom ou pseudo', textInput('name', draft.name, 40, 'placeholder="Facultatif" autocomplete="given-name"'))}
    ${field('Objectif principal', `<select name="focus">${opts(focuses, draft.focus)}</select>`)}
    <div class="pair">
      ${field('VMA (km/h)', num('vma', draft.vma, 8, 26, 0.1))}
      ${field('Course (min/semaine)', num('weekly', draft.weekly, 60, 240))}
    </div>
    <small>Indique le temps total de tes 3 sorties habituelles, entre 60 et 240 min. Le renforcement commence au niveau débutant.</small>
    <div class="pair">
      ${field('Premier lundi', dayInput('start', draft.start))}
      ${field('Durée (semaines)', num('weeks', draft.weeks, 4, 24))}
    </div>
    ${field('Date de l’épreuve · facultatif', dayInput('race', draft.race, ''))}
    <small id="date-explain"></small>
    ${check('band', 'Je dispose d’une bande élastique légère', draft.band)}
    ${formError()}
  </form>`,
    btn('close', 'Annuler') + submit('profile-form', 'Voir mes plans ' + ic('arrow', 17)),
    'drawer'
  )
  const f = $('#profile-form'),
    { start, weeks: len, race } = f.elements
  function sync(e) {
    if (start.value && start.validity.valid && e?.target === start)
      start.value = monday(shift(start.value, 6))
    if (race.value) {
      const count = days(start.value, monday(race.value)) / 7
      const newStart = shift(monday(race.value), -7 * Number(len.value))
      if (e?.target === len && len.validity.valid && newStart >= monday(today())) start.value = newStart
      else if (count >= 4 && count <= 24 && Number.isInteger(count)) len.value = count
      else if (e?.target === race && len.validity.valid && newStart >= monday(today())) start.value = newStart
    }
    $('#date-explain').textContent = race.value
      ? 'Le plan couvre 4 à 24 semaines complètes avant la semaine de course. Vérifie le premier lundi recalculé.'
      : 'Choisis 4 à 24 semaines. La date de départ est arrondie au lundi suivant si besoin.'
  }
  for (const el of [start, len, race]) el.addEventListener('blur', sync)
  sync()
  f.onsubmit = (e) => {
    e.preventDefault()
    if ([start, len, race].includes(document.activeElement)) sync({ target: document.activeElement })
    const fd = new FormData(f)
    const next = {
      ...draft,
      name: fd.get('name').trim(),
      vma: +fd.get('vma'),
      weekly: +fd.get('weekly'),
      start: fd.get('start'),
      race: fd.get('race'),
      focus: fd.get('focus'),
      weeks: +fd.get('weeks'),
      band: fd.has('band')
    }
    if (!validProfile(next))
      return error(
        'Prévois 4 à 24 semaines pleines avant la semaine de course. Si l’épreuve est trop proche, ne compresse pas le plan. Consulte ton encadrement.'
      )
    draft = next
    proposals()
  }
}
function proposals() {
  const recommended = draft.focus === 'strength' ? 'base' : 'balanced'
  const choices = [recommended, ...Object.keys(modes).filter((k) => k !== recommended)]
  const selected = draft.focus === p.focus ? draft.mode : recommended
  const cards = choices
    .map((k) => {
      const [label, detail, desc] = modes[k]
      const plan = buildPlan({ ...draft, mode: k })
      return `<label class="choice"><input type="radio" name="mode" value="${k}" ${k === selected ? 'checked' : ''}>
      <span><b>${label}</b>${k === recommended ? '<em>Conseillé</em>' : ''}<span>${detail}</span><small>${desc}</small>
      <span class="choice-numbers">Départ · ${duration(minutes(plan[0].sessions))} <i></i> Maximum · ${duration(Math.max(...plan.map((w) => minutes(w.sessions))))}/sem.</span></span></label>`
    })
    .join('')
  const changed = ['start', 'weeks', 'focus', 'weekly', 'race'].some((k) => draft[k] !== p[k])
  open(
    'Choisir mon plan',
    `<h3>${focuses[draft.focus]}</h3><p>${range(draft.start, dayOf(draft, draft.weeks, 6))} · ${draft.weeks} semaines</p>
    <div class="choices">${cards}</div>
    <small>Les durées comprennent course et renforcement. Un changement de programme remplace le calendrier et ses ajustements. Ton historique et tes séances personnelles restent disponibles.</small>
    ${draft.start < today() ? note('Le plan commence dans le passé. Si tu débutes, choisis un lundi à venir pour suivre les premiers paliers.', 'warn') : ''}`,
    btn('profileBack', 'Retour') +
      btn('apply', changed ? 'Remplacer mon plan' : 'Appliquer ce plan', 'btn primary'),
    'drawer',
    'profileBack'
  )
}
function apply() {
  draft.mode = $('input[name="mode"]:checked').value
  updateProfile(db, { ...draft })
  p = db.profile
  resetCursor()
  filter = 'all'
  page = 'calendar'
  close()
  save('Plan enregistré sur cet appareil.')
  window.scrollTo(0, 0)
}

function blockChart() {
  const max = Math.max(...weeks.map((w) => minutes(w.sessions)))
  return `<div class="chart">${weeks
    .map((w) => {
      const total = minutes(w.sessions),
        gym = minutes(w.sessions.filter((s) => ['A', 'B'].includes(s.kind)))
      return btn(
        'weekly',
        `<span class="bar" style="height:${(total / max) * 100}%"><span class="gym" style="height:${(gym / total) * 100}%"></span><span class="run" style="height:${100 - (gym / total) * 100}%"></span></span><small>${w.number}</small>`,
        w.number === currentWeek() ? 'current' : '',
        w.number,
        `aria-label="Semaine ${w.number}, ${duration(total)}" title="Semaine ${w.number} · ${duration(total)}"`
      )
    })
    .join('')}</div>`
}
function zones(vma) {
  return [
    [60, 70, 'Endurance facile', '2–3/10 · phrases entières'],
    [75, 80, 'Tempo', '5–6/10 · phrases courtes'],
    [80, 85, 'Fractionné', '6–7/10 · quelques mots']
  ]
    .map(
      ([a, b, label, hint]) =>
        `<div class="zone"><div><b>${label}</b><small>${hint}</small></div><div><b>${pace(vma, a)} – ${pace(vma, b)}/km</b><small>${a}–${b} % VMA</small></div></div>`
    )
    .join('')
}
function planPage() {
  const row = (w) =>
    btn(
      'weekly',
      `<span class="week-num">S${pad(w.number)}</span><span class="grow"><b>${w.phase}</b><small>${range(dayOf(p, w.number), dayOf(p, w.number, 6))}</small></span><span class="desktop">Palier ${w.level}</span><b>${duration(minutes(w.sessions))}</b>${ic('next', 16)}`,
      'item',
      w.number
    )
  return (
    heading(
      'Mon plan',
      ic('flag', 17) + focuses[p.focus] + ' · ' + modes[p.mode][0] + ' · ' + p.weeks + ' semaines',
      modify()
    ) +
    `<div class="columns"><div>
    ${panel('Volume prévu par semaine', `<div class="chart-legend"><span><i class="dot run"></i>Course à pied</span><span><i class="dot gym"></i>Renforcement</span></div>${blockChart()}`)}
    ${panel('Progression du programme', weeks.map(row).join(''))}
    </div><aside>
    ${panel('Objectif', `<h3>${focuses[p.focus]}</h3><p>${range(p.start, end())}</p>${p.race ? '<p>Épreuve le ' + full(p.race) + '. Repos et roulage selon ton équipe la semaine de course.</p>' : ''}<p>${modes[p.mode][1]} par semaine. ${p.band ? 'Bande légère.' : 'Sans matériel de sport.'}</p>${btn('help', 'Comprendre la progression ' + ic('next', 15), 'link')}`)}
    ${panel('Allures · VMA ' + p.vma.toLocaleString('fr-FR') + ' km/h', zones(p.vma) + '<p>Sur le plat, privilégie le souffle. Ralentis si tu dépasses l’effort indiqué.</p>')}
    ${panel('Renforcement', `<p>Apprends les mouvements à poids de corps, puis ajoute des répétitions et enfin un deuxième tour. Garde trois répétitions en réserve.</p>${btn('nav', 'Voir les exercices ' + ic('next', 15), 'link', 'library')}`)}
    </aside></div>`
  )
}
function weekly(n) {
  const w = weeks[n - 1],
    prev = weeks[n - 2]
  const start = dayOf(p, n),
    items = sessions.filter((s) => s.week === n)
  const diff = prev ? minutes(w.sessions) - minutes(prev.sessions) : 0
  open(
    'Semaine ' + n + ' sur ' + p.weeks,
    `<div class="micro">${range(start, shift(start, 6))}</div><h2 class="title">${w.phase}</h2><p>${w.goal}</p>
    <div class="metrics"><div><small>Plan initial</small><b>${duration(minutes(w.sessions))}</b></div><div><small>Évolution</small><b>${prev ? (diff > 0 ? '+' : '') + diff + ' min' : 'Départ'}</b></div><div><small>Renfo</small><b>Palier ${w.level}</b></div></div>
    <details class="advice" open><summary>Repères de charge ${ic('down', 16)}</summary>
    ${weekLoad(w)}${prev ? '<div class="micro">Semaine précédente</div>' + weekLoad(prev) : ''}
    <small>Ce sont les doses principales du programme. Suis les indications propres à chaque geste.</small></details>
    <h3 class="week-list-title">Séances du programme</h3>${items.map((s) => `<div class="mini-day">${cap(full(s.day))}</div>${item(s)}`).join('')}
    ${note('Si la technique ou la récupération se dégrade, conserve le dernier palier confortable dans la fiche de la séance.')}`,
    btn('week', 'Ouvrir cette semaine ' + ic('arrow', 17), 'btn primary', start),
    'drawer'
  )
}
function weekLoad(w) {
  const runs = w.sessions.filter((s) => !['A', 'B'].includes(s.kind))
  const effort = runs.find((s) => s.summary.includes('×'))
  return `<div class="week-load"><div>${sportIcon('gym')}${strengthTarget(w.level)}</div>
   <div>${sportIcon('run')}${duration(minutes(runs))} · ${effort ? effort.title + ' ' + effort.summary : 'Endurance facile'}</div></div>`
}
function instructions(x) {
  const rows = [
    ['Exécution', x.how],
    ['Point de vigilance', x.tip],
    ['Intérêt pour le pilotage', x.why],
    ['Pour simplifier', x.easier],
    ['Pour progresser', x.harder]
  ]
  return rows
    .filter((r) => r[1])
    .map(([a, b]) => `<div class="instruction"><b>${a}</b><p>${esc(b)}</p></div>`)
    .join('')
}
let selectedZone = 'all',
  lastStep = 0
function library() {
  const zone = muscleZones[selectedZone]
  const entries = zone.exercises
    .map((id) => [id, exercises[id]])
    .sort((a, b) => a[1].title.localeCompare(b[1].title, 'fr'))
  return (
    heading(
      'Exercices',
      'Sélectionne une zone, puis un exercice pour voir le geste.',
      btn('help', ic('help', 18) + 'Conseils')
    ) +
    `<div class="atlas">${bodyMap(selectedZone)}
    <div class="catalogue"><div class="catalogue-head"><h2>${zone.label} <span>${entries.length}</span></h2>
    <div class="search">${ic('search', 17)}<input type="search" id="search" aria-label="Rechercher dans cette zone" placeholder="Rechercher un mouvement"></div></div>
    <div class="library">${entries.map(([key, x]) => btn('exercise', `${thumbnail(key)}<span class="grow"><b>${x.title}</b><small>${x.area}</small></span>${ic('next', 17)}`, 'item', key)).join('')}</div>
    <p id="no-results" hidden>Aucun mouvement dans cette zone. ${btn('zone', 'Tout afficher', 'link', 'all')}</p>
    </div></div>`
  )
}
function exercise(key, stepIndex = null) {
  const x = exercises[key]
  const associated = sessions.filter((s) => s.steps?.some((t) => t.exercise === key))
  const fromSession = stepIndex !== null
  const s = fromSession
    ? byId(activeId)
    : associated.find((s) => !db.logs[s.id] && !skipped(s) && s.day >= today()) || associated[0]
  const t = fromSession ? s.steps[stepIndex] : s?.steps.find((t) => t.exercise === key)
  const count = s?.steps.filter((a) => a.exercise === key && a.title === t.title).length
  const dose = t
    ? (count > 1 ? count + ' séries · ' : '') +
      (key === 'side' || key === 'rider' ? 'Maintenir ' : '') +
      t.dose +
      (t.dose === time(t.seconds) ? '' : ' · ' + time(t.seconds)) +
      (key === 'side' ? ' par côté' : '')
    : ''
  open(
    'Fiche exercice',
    `<span class="micro">${x.area}</span><h2 class="title">${x.title}</h2>
    ${demo(key, x.title)}
    ${t ? note((fromSession ? '' : short(s.day) + ' · ') + dose) : ''}
    ${instructions(x)}<small>Augmente la difficulté uniquement après deux séances confortables, sans douleur ni perte de posture, à volume constant.</small>`,
    fromSession
      ? btn('backToSession', ic('back', 16) + 'Retour à la séance', 'btn primary')
      : s
        ? btn('detail', 'Voir la séance ' + ic('arrow', 16), 'btn primary', s.id)
        : btn('profile', 'Ajuster le matériel', 'btn'),
    'drawer',
    fromSession ? 'backToSession' : ''
  )
}
main.addEventListener('input', (e) => {
  if (e.target.id !== 'search') return
  const norm = (s) =>
    s
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
  const tiles = [...document.querySelectorAll('.library .item')]
  for (const node of tiles) node.hidden = !norm(node.textContent).includes(norm(e.target.value.trim()))
  $('#no-results').hidden = tiles.some((el) => !el.hidden)
})

// Sessions, coaching and timer
function toggleSkip(id) {
  if (skipped(byId(id))) db.skipped = db.skipped.filter((x) => x !== id)
  else db.skipped.push(id)
  close()
  save(skipped(byId(id)) ? 'Séance mise de côté. Tu peux la rétablir.' : 'Séance rétablie.')
}
function detail(id) {
  activeId = id
  const s = byId(id),
    log = db.logs[id],
    w = weeks[s.week - 1]
  const head = `<div class="detail-top">${category(s.sport)}<span>${ic('clock', 16)}${duration(s.seconds / 60)}</span></div>
    <h2 class="title">${esc(s.title)}</h2>
    <div class="micro">${cap(full(s.day))}${s.week ? ' · Semaine ' + s.week : ''}</div>`
  const tools = log
    ? ''
    : `<div class="tools">
    ${btn('move', ic('date', 16) + 'Déplacer', 'link')}
    ${custom(s) ? btn('edit', ic('edit', 15) + 'Modifier', 'link') + iconBtn('delete', 'trash', 'Supprimer la séance') : btn('skip', skipped(s) ? 'Rétablir' : 'Passer cette séance', 'link')}
  </div>`
  const status = log
    ? `<div class="logged">${ic('complete', 18)} Faite le ${short(log.day)} · ${duration(log.minutes)} · Effort ${log.effort}/10</div>`
    : ''
  const meta = custom(s)
    ? `<p class="pre">${esc(s.notes || 'Séance personnelle')}</p>`
    : `
    <p>${s.why}</p>
    <div class="load"><div><b>${s.summary}</b><small>${s.level && s.sport === 'gym' ? 'Palier ' + s.level + ' · ' + (p.band ? 'Bande légère' : 'Poids du corps') : 'VMA ' + p.vma.toLocaleString('fr-FR') + ' km/h'}</small></div>
    ${s.sport === 'gym' && !log ? btn('level', 'Adapter', 'link') : ''}</div>
    <details class="advice"><summary>${ic('info', 17)} Effort et progression ${ic('down', 16)}</summary>
      <p>${s.advice}</p><p>${w.goal}</p>
      ${s.sport === 'gym' ? '<p>La priorité est de contrôler le geste. Après deux séances confortables, augmente un seul paramètre à la fois. Si tu reprends après une pause, redescends de palier.</p>' : ''}</details>
    ${
      s.sport === 'gym'
        ? circuit(s)
        : `<div class="section-title"><h3>Déroulé</h3><span>${s.steps.length} étapes</span></div>
    <div class="steps">${s.steps.map((t, i) => stepLine(t, i, s.steps)).join('')}</div>`
    }`
  const foot = skipped(s)
    ? btn('skip', 'Rétablir la séance', 'btn primary')
    : btn(
        'log',
        ic('check', 17) + (log ? 'Modifier le bilan' : 'Valider la séance'),
        'btn' + (custom(s) ? ' primary' : '')
      ) + (s.steps ? btn('timer', ic('play', 15) + 'Démarrer', 'btn primary') : '')
  open('Séance', head + status + tools + team.discussButton(s) + meta, foot, 'drawer')
}
function circuit(s) {
  const group = (kind, label) => {
    const entries = s.steps.filter((t) => t.type === kind)
    return `<details class="advice"><summary>${label} · ${time(sum(entries, (t) => t.seconds))}${ic('down', 16)}</summary>${entries.map((t) => `<b>${t.title} · ${time(t.seconds)}</b><p>${t.how}</p>`).join('')}</details>`
  }
  const ids = [...new Set(s.steps.filter((t) => t.exercise).map((t) => t.exercise))]
  const rows = ids
    .map((key, i) => {
      const first = s.steps.findIndex((t) => t.exercise === key),
        t = s.steps[first]
      const sets = s.steps.filter((a) => a.exercise === key && a.title === t.title).length
      return btn(
        'movement',
        `${thumbnail(key)}
     <span class="grow"><b>${exercises[key].title}</b><small>${sets > 1 ? sets + ' × ' : ''}${t.dose === time(t.seconds) ? 'Maintien' : t.dose}${key === 'side' ? ' par côté' : ''}</small></span><span>${time(t.seconds)}</span>${ic('next', 16)}`,
        'item mov',
        first
      )
    })
    .join('')
  const pauses = s.steps.filter((t) => t.type === 'rest')
  return `${group('warm', 'Échauffement')}<div class="section-title"><h3>Circuit</h3><span>${ids.length} exercices</span></div>
    ${rows}<details class="advice"><summary>Récupération · ${time(sum(pauses, (t) => t.seconds))}${ic('down', 16)}</summary>
    <p>45 s entre les mouvements.${s.kind === 'B' ? ' 20 s pour changer de côté en gainage latéral.' : ''}${s.steps.some((t) => t.round === 2) ? ' 90 s avant le second tour, uniquement pour les gestes marqués « 2 × ».' : ''}</p></details>
    ${group('cool', 'Fin de séance')}<small class="credits">${s.steps[0].tip}</small>`
}
function stepLine(t, i, steps) {
  const first = t.round && steps.findIndex((x) => x.round === t.round) === i
  const label = first ? `<div class="round">Tour ${t.round}</div>` : ''
  return (
    label +
    `<details class="step ${t.type}"><summary>
    <span class="step-no">${pad(i + 1)}</span>
    <span class="grow"><b>${t.title}</b>${t.dose !== time(t.seconds) ? '<small>' + t.dose + '</small>' : ''}</span>
    <b>${time(t.seconds)}</b>${ic('down', 15)}</summary>
    <div class="step-more">${instructions(t)}</div>
  </details>`
  )
}
function adaptLevel() {
  const s = byId(activeId),
    limit = weeks[s.week - 1].level
  const levels = Array.from({ length: limit }, (_, i) => i + 1)
    .map(
      (n) =>
        `<option value="${n}" ${n === s.level ? 'selected' : ''}>Palier ${n}${n === limit ? ' · prévu' : ''}</option>`
    )
    .join('')
  open(
    'Adapter le renforcement',
    `<p>Si tu perds ta posture ou si tu n’as pas récupéré, choisis un palier déjà confortable pour cette séance. N’augmente pas la charge en parallèle.</p>
  ${field('Palier de cette séance', '<select id="level">' + levels + '</select>')}
  ${limit === 1 ? note('Premier palier. Pour alléger, utilise les variantes « Pour simplifier » de chaque mouvement ou écourte la série.') : ''}`,
    btn('back', 'Retour') + btn('setLevel', 'Appliquer', 'btn primary'),
    'compact',
    'back'
  )
}
function timer() {
  const s = byId(activeId)
  open(
    esc(s.title),
    `<div id="coach"><div id="position" class="micro"></div><h2 id="movement" aria-live="polite"></h2>
    <p id="dose"></p><div id="countdown" role="timer"></div><progress id="remaining"></progress>
    <div class="controls">${iconBtn('previousStep', 'prev', 'Étape précédente')}${btn('pause', ic('pause') + 'Pause', 'btn primary', '', 'id="pause"')}${iconBtn('nextStep', 'next', 'Étape suivante')}</div>
    <div id="cue"></div><div class="upnext" id="upnext"></div>
    <small>Le minuteur se met en pause si l’écran se verrouille ou si tu changes d’onglet. Arrête en cas de douleur.</small></div>`,
    btn('end', 'Terminer et noter', 'btn'),
    'timer'
  )
  let index = -1,
    wasRunning
  const update = (state) => {
    const t = s.steps[state.index]
    if (index !== state.index) {
      index = state.index
      const next = s.steps[index + 1]
      $('#position').textContent =
        'Étape ' + (index + 1) + ' / ' + s.steps.length + (t.round ? ' · Tour ' + t.round : '')
      $('#movement').textContent = t.title
      $('#dose').textContent = t.dose
      $('#cue').innerHTML =
        `<p>${t.how}</p><small>${t.tip}</small>${t.exercise ? btn('coachVideo', ic('play', 13) + 'Voir le geste', 'link', t.exercise) : ''}`
      $('#upnext').textContent = next
        ? 'Ensuite · ' + next.title + ' · ' + time(next.seconds)
        : 'Dernière étape'
      $('[data-action="previousStep"]').disabled = index === 0
      $('[data-action="nextStep"]').disabled = !next
    }
    if (wasRunning !== state.running) {
      wasRunning = state.running
      $('#pause').innerHTML = state.running ? ic('pause', 16) + 'Pause' : ic('play', 16) + 'Reprendre'
    }
    $('#countdown').textContent = clock(state.remaining)
    $('#remaining').max = t.seconds
    $('#remaining').value = t.seconds - state.remaining
  }
  player = createPlayer(s.steps, update, (state) => finish(state.elapsed))
  player.play()
}
function finish(elapsed) {
  player?.destroy()
  player = null
  logForm(activeId, Math.max(1, Math.round(elapsed / 60)))
}
function logForm(id, measured) {
  activeId = id
  const old = db.logs[id],
    s = byId(id) || old
  const day = old?.day || (s.day > today() ? today() : s.day)
  open(
    old ? 'Modifier mon bilan' : 'Bilan de séance',
    `<h3>${esc(s.title)}</h3>
    <form class="fields" id="log-form">
      <div class="pair">${field('Date réelle', dayInput('day', day).replace('2099-12-31', today()))}
      ${field('Durée réelle (min)', num('minutes', measured ?? old?.minutes ?? s.seconds / 60, 1, 1440))}</div>
      ${field('Effort ressenti sur 10', `<select name="effort" required><option value="">Choisir</option>${opts({ 1: '1 · Très léger', 2: '2 · Facile', 3: '3 · Confortable', 4: '4 · Modéré', 5: '5 · Soutenu', 6: '6 · Assez difficile', 7: '7 · Difficile', 8: '8 · Très difficile', 9: '9 · Presque maximal', 10: '10 · Maximal' }, old?.effort)}</select>`)}
      ${field('Notes · facultatif', `<textarea name="notes" rows="4" maxlength="1000" placeholder="Posture, souffle, gêne, variante utilisée…">${esc(old?.notes)}</textarea>`)}
      ${old ? btn('unlog', 'Supprimer le bilan', 'link danger') : ''}
      ${formError()}
    </form>`,
    btn('close', 'Annuler') + submit('log-form', 'Enregistrer'),
    'compact',
    byId(id) ? 'back' : ''
  )
  $('#log-form').onsubmit = (e) => {
    e.preventDefault()
    const fd = new FormData(e.target)
    const effort = +fd.get('effort')
    db.logs[id] = {
      title: s.title,
      sport: s.sport,
      planned: old?.planned ?? s.seconds / 60,
      minutes: +fd.get('minutes'),
      day: fd.get('day'),
      effort,
      notes: fd.get('notes').trim()
    }
    close()
    save(
      effort >= 8
        ? 'Effort élevé. Récupère avant de reprendre et allège la prochaine séance.'
        : 'Séance enregistrée.'
    )
  }
}
function add(day, s) {
  open(
    s ? 'Modifier la séance' : 'Ajouter une séance',
    `<form class="fields" id="add-form">
    ${field('Discipline', `<select name="sport">${opts(Object.fromEntries(Object.entries(types).map(([k, t]) => [k, t.name])), s?.sport || 'run')}</select>`)}
    ${field('Nom de la séance', textInput('title', s?.title, 70, 'required placeholder="Ex. Roulage sur circuit"'))}
    <div class="pair">${field('Date', dayInput('day', day || nextFree()))}${field('Durée (min)', num('minutes', s ? s.seconds / 60 : 30, 1, 1440))}</div>
    ${field('Consignes · facultatif', `<textarea name="notes" rows="3" maxlength="1000">${esc(s?.notes)}</textarea>`)}
    ${note('Un roulage exigeant compte comme un effort intense. Passe la séance rythmée de la semaine si besoin. Aucun ajustement automatique.')}
    ${formError()}</form>`,
    btn('close', 'Annuler') + submit('add-form', 'Enregistrer'),
    'compact'
  )
  $('#add-form').onsubmit = (e) => {
    e.preventDefault()
    const f = new FormData(e.target)
    if (!f.get('title').trim()) return error('Saisis un nom de séance.')
    const next = {
      id: s?.id || 'c' + Date.now(),
      sport: f.get('sport'),
      title: f.get('title').trim(),
      day: f.get('day'),
      seconds: +f.get('minutes') * 60,
      notes: f.get('notes').trim()
    }
    if (s)
      Object.assign(
        db.custom.find((x) => x.id === s.id),
        next
      )
    else db.custom.push(next)
    cursor = next.day
    filter = 'all'
    close()
    save('Séance personnelle enregistrée.')
  }
}
function move(id, day) {
  const s = byId(id)
  if (db.logs[id]) return toast('Cette séance a déjà été réalisée.')
  if (!day) {
    open(
      'Déplacer la séance',
      `<form id="move-form" class="fields"><h3>${esc(s.title)}</h3>${field('Nouvelle date', dayInput('day', s.day))}
      ${note('Conserve des jours de récupération et évite d’enchaîner deux efforts intenses.')}</form>`,
      btn('back', 'Retour') + submit('move-form', 'Déplacer'),
      'compact',
      'back'
    )
    $('#move-form').onsubmit = (e) => {
      e.preventDefault()
      move(id, new FormData(e.target).get('day'))
    }
    return
  }
  const action = () => {
    if (custom(s)) db.custom.find((x) => x.id === id).day = day
    else db.moves[id] = day
    cursor = day
    close()
    save('Séance déplacée au ' + full(day) + '.')
  }
  if (day !== s.day && planned(inRange(day, day)).length)
    confirmAction(
      'Journée déjà occupée',
      'Une autre séance est prévue ce jour. Vérifie que le cumul laisse assez de récupération.',
      action,
      'Déplacer quand même'
    )
  else action()
}
let dragging
main.addEventListener('dragstart', (e) => {
  dragging = e.target.closest('.event')?.dataset.value
  if (dragging) e.dataTransfer.setData('text/plain', dragging)
})
main.addEventListener('dragover', (e) => {
  if (dragging && e.target.closest('[data-day]')) {
    e.preventDefault()
    e.target.closest('[data-day]').classList.add('over')
  }
})
main.addEventListener('dragleave', (e) => e.target.closest('[data-day]')?.classList.remove('over'))
main.addEventListener('drop', (e) => {
  const day = e.target.closest('[data-day]')?.dataset.day
  if (!dragging || !day) return
  e.preventDefault()
  move(dragging, day)
})
main.addEventListener('dragend', () => {
  dragging = null
  main.querySelectorAll('.over').forEach((el) => el.classList.remove('over'))
})

function historyPage() {
  const logs = Object.entries(db.logs).sort((a, b) => b[1].day.localeCompare(a[1].day))
  const current = logs.filter(([id]) => byId(id)?.week)
  const total = planned(sessions.filter((s) => s.week)).length
  const logged = sum(logs, ([, log]) => log.minutes)
  const effort = logs.length
    ? (sum(logs, ([, log]) => log.effort) / logs.length).toLocaleString('fr-FR', {
        maximumFractionDigits: 1
      }) + '/10'
    : '—'
  const stats = `<div class="metrics panel"><div><small>Plan actuel</small><b>${current.length} / ${total}</b></div><div><small>Durée cumulée</small><b>${duration(logged)}</b></div><div><small>Effort moyen</small><b>${effort}</b></div></div>`
  const rows = logs
    .map(([id, x]) =>
      btn(
        'log',
        `<span class="badge ${x.sport}">${sportIcon(x.sport, 21)}</span><span class="grow"><b>${esc(x.title)}</b><small>${cap(full(x.day))} ${x.day.slice(0, 4)} · ${duration(x.planned)} prévues</small>${x.notes ? '<small class="pre">' + esc(x.notes) + '</small>' : ''}</span>
    <div><b>${duration(x.minutes)}</b><small>${x.effort}/10</small></div>${ic('next', 16)}`,
        'item',
        id
      )
    )
    .join('')
  return (
    heading('Suivi', 'Historique de tes séances réalisées', btn('export', ic('file', 18) + 'Sauvegarder')) +
    stats +
    `<div class="columns"><div>${panel('Carnet d’entraînement', rows || `<div class="empty">${ic('complete', 30)}<h3>Aucune séance validée</h3><p>Ouvre une séance dans le calendrier pour enregistrer ta durée et ton effort.</p>${btn('nav', 'Voir le calendrier', 'btn', 'calendar')}</div>`)}</div>
    <aside>${panel(
      'Temps réalisé',
      Object.entries(types)
        .map(
          ([k, t]) =>
            `<div class="zone">${category(k)}<b>${duration(
              sum(
                logs.filter(([, l]) => l.sport === k),
                ([, x]) => x.minutes
              )
            )}</b></div>`
        )
        .join('')
    )}
    ${panel('Repère de progression', '<p>Sur un même parcours, compare ton souffle et ton effort à allure identique toutes les quatre semaines. En renforcement, note le palier tenu sans perte de posture.</p>')}</aside></div>`
  )
}
function help() {
  const tips = [
    [
      'Comment démarrer ?',
      'Vérifie ton volume hebdomadaire et ton objectif dans « Personnaliser le plan ». Ouvre une séance, puis chaque étape pour lire le geste et la dose. Le minuteur enchaîne les efforts et les pauses. Valide ensuite ton bilan.'
    ],
    [
      'Course et intensité',
      'La VMA est ta vitesse maximale aérobie. Les allures calculées sont indicatives. Les deux premières semaines se courent facilement. À partir de la troisième, un tempo peut remplacer un footing. Le fractionné plus vif est réservé à la priorité cardio à partir de la neuvième semaine. Le plan Fondations reste facile.'
    ],
    [
      'Répétitions, tours et charge',
      'Une répétition correspond à un mouvement complet. Un tour regroupe les exercices indiqués. Commence sans lest, à un niveau où trois répétitions de plus seraient possibles. Aux paliers 1 à 3, apprends les gestes. Aux paliers 4 à 6, le deuxième tour commence par 2, puis 4, puis 6 exercices. Dès le palier 7, deux tours complets. Les maintiens augmentent ensuite.'
    ],
    [
      'Fatigue et séances manquées',
      'Chaque quatrième semaine et la dernière sont allégées pour récupérer. Pas de rattrapage en doublant la dose. Si la récupération reste difficile, choisis un palier plus bas, garde la course facile ou repose-toi. Le ressenti est consigné sans modifier la suite automatiquement.'
    ],
    [
      'Semaine de roulage',
      'Compte un roulage exigeant comme une séance intense. Remplace le tempo par du repos ou un footing facile et allège le renforcement si tes appuis ou tes avant-bras restent fatigués. Ne consulte jamais l’écran en pilotant.'
    ],
    [
      'Avant de commencer',
      'Plan indicatif pour adulte en bonne santé, déjà habitué à trois sorties par semaine. Fais valider la préparation par ton médecin du sport et ton encadrement, surtout en cas de problème de santé ou de reprise. Arrête en cas de douleur, malaise, palpitations ou essoufflement anormal. Demande un avis médical avant toute reprise. En cas de douleur thoracique ou de signe grave, appelle les urgences (15 ou 112 en France).'
    ]
  ]
  open(
    'Aide et repères',
    tips
      .map(
        ([a, b], i) =>
          `<details class="advice" ${i === 0 ? 'open' : ''}><summary>${a}${ic('down', 16)}</summary><p>${b}</p></details>`
      )
      .join('') +
      `<p>Repères généraux, sans protocole validé pour les 24 h moto.</p><div class="sources">
    <a target="_blank" rel="noopener" href="https://acsm.org/resistance-training-guidelines-update-2026/">ACSM · Renforcement</a>
    <a target="_blank" rel="noopener" href="https://www.cdc.gov/physical-activity-basics/measuring/index.html">CDC · Test de la parole</a>
    <a target="_blank" rel="noopener" href="https://pubmed.ncbi.nlm.nih.gov/29536263/">Pilotage sur circuit · Revue de littérature</a>
    <a target="_blank" rel="noopener" href="https://www.ameli.fr/assure/sante/themes/activite-physique-sante/l-activite-physique-selon-ses-aptitudes-et-en-securite">Assurance Maladie · Précautions</a></div>`,
    btn('profile', 'Personnaliser mon plan', 'btn primary'),
    'drawer'
  )
}
function account() {
  open(
    'Mon profil',
    `<h3>${esc(p.name || 'Profil sportif')}</h3>
    <p>VMA de ${p.vma.toLocaleString('fr-FR')} km/h · ${duration(p.weekly)} de course par semaine</p>
    ${modify()}<hr><h3>Mes données</h3><p>Le carnet reste dans ce navigateur. Si tu actives Équipe, ton calendrier et les durées réalisées sont synchronisés. Une sauvegarde conserve ton carnet, sans ton accès à l’équipe.</p>
    <div class="actions">${btn('export', ic('file', 16) + 'Sauvegarder')}${btn('import', ic('save', 16) + 'Restaurer')}</div>
    <input id="upload" type="file" accept=".json,application/json" hidden>${formError()}<hr>
    <h3>Installation</h3><p>Sur iPhone, ouvre le menu Partager dans Safari, puis « Sur l’écran d’accueil ». Sur Android, utilise « Installer l’application » dans le menu du navigateur.</p>
    ${install ? btn('install', 'Installer Relais 24', 'btn primary') : ''}`,
    '',
    'compact'
  )
  $('#upload').onchange = async (e) => {
    const f = e.target.files[0]
    if (!f) return
    try {
      if (f.size > 4000000) throw new Error()
      const raw = await f.text()
      const imported = JSON.parse(raw)
      if (imported.version === 1) {
        const logs = legacyLogs(imported)
        confirmAction(
          'Importer l’ancien carnet',
          Object.keys(logs).length + ' bilan(s) à importer. Le plan actuel et tes bilans restent en place.',
          () => {
            db.logs = { ...logs, ...db.logs }
            close()
            save('Ancien carnet importé.')
          },
          'Importer'
        )
        return
      }
      const copy = restore(raw)
      confirmAction(
        'Restaurer la sauvegarde',
        'Ce fichier contient ' +
          Object.keys(copy.logs).length +
          ' bilan(s). Le plan et les bilans de ce navigateur seront remplacés. Si le partage est activé, tes partenaires verront le nouveau calendrier.',
        () => {
          db = copy
          p = db.profile
          resetCursor()
          filter = 'all'
          loadError = false
          close()
          save('Sauvegarde restaurée.')
        },
        'Restaurer'
      )
    } catch {
      error('Sauvegarde invalide. Choisis un fichier JSON de cette version de Relais 24.')
    }
  }
}
function backup() {
  const url = URL.createObjectURL(new Blob([JSON.stringify(db, null, 2)], { type: 'application/json' }))
  const a = document.createElement('a')
  a.href = url
  a.download = 'relais24-' + today() + '.json'
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}

const actions = {
  nav: navigate,
  close: requestClose,
  confirm: () => {
    close()
    pending()
  },
  account,
  help,
  prev: () => changePeriod(-1),
  next: () => changePeriod(1),
  today: () => {
    cursor = today()
    render()
  },
  home: () => {
    resetCursor()
    render()
  },
  filter: (k) => {
    filter = filter === k ? 'all' : k
    render()
  },
  view: (v) => {
    if (v === 'week' && view !== 'week') {
      const [a, b] = bounds()
      cursor = [today(), p.start, cursor].find((d) => d >= a && d <= b)
    }
    if (v === 'month' && view === 'week') cursor = shift(monday(cursor), 3)
    view = v
    render()
  },
  week: (day) => {
    cursor = day
    view = 'week'
    filter = 'all'
    navigate('calendar')
  },
  weekly: (n) => weekly(+n),
  profile: () => profile(p),
  profileBack: () => profile(draft),
  apply,
  detail,
  back: () => detail(activeId),
  exercise,
  movement: (i) => {
    lastStep = Number(i)
    exercise(byId(activeId).steps[lastStep].exercise, lastStep)
  },
  backToSession: () => {
    detail(activeId)
    dlg.querySelector('[data-action=movement][data-value="' + lastStep + '"]')?.focus()
  },
  coachVideo: (key) => {
    player.pause()
    const step = byId(activeId).steps[player.snapshot().index]
    if (step.exercise !== key) return
    $('#cue [data-action=coachVideo]').outerHTML = demo(key, step.title, undefined, step.side)
    $('#cue .demo-toggle')?.focus()
  },
  zone: (id) => {
    selectedZone = id
    render()
    $('.body-map button[data-value="' + id + '"]')?.focus({ preventScroll: true })
    if (small.matches) $('.catalogue').scrollIntoView({ block: 'start' })
  },
  add: (day) => add(day),
  edit: () => add(byId(activeId).day, byId(activeId)),
  level: adaptLevel,
  setLevel: () => {
    db.levels[activeId] = +$('#level').value
    save()
    detail(activeId)
  },
  move: () => move(activeId),
  skip: () => toggleSkip(activeId),
  delete: () =>
    confirmAction(
      'Supprimer la séance',
      'Retirer cette séance personnelle du calendrier ?',
      () => {
        db.custom = db.custom.filter((x) => x.id !== activeId)
        save('Séance supprimée.')
      },
      'Supprimer'
    ),
  log: (id) => logForm(id || activeId),
  unlog: () =>
    confirmAction(
      'Supprimer le bilan',
      'Le temps et les notes de cette séance seront effacés.',
      () => {
        delete db.logs[activeId]
        save('Bilan supprimé.')
      },
      'Supprimer'
    ),
  timer,
  pause: () => (player.snapshot().running ? player.pause() : player.play()),
  previousStep: () => player.go(player.snapshot().index - 1),
  nextStep: () => player.go(player.snapshot().index + 1),
  end: () => {
    player.pause()
    if (player) finish(player.snapshot().elapsed)
  },
  export: backup,
  import: () => $('#upload').click(),
  install: () => {
    install?.prompt()
    install = null
    close()
  }
}
const team = createTeam({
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
  move,
  getDb: () => db,
  onScreen: () => page === 'team',
  shareable: () => !loadError,
  importPlan: (next) => {
    db = next
    p = db.profile
    filter = 'all'
    resetCursor()
    navigate('calendar')
    save('Plan copié. Tes allures et tes bilans sont conservés.')
  }
})
Object.assign(actions, team.actions)
document.addEventListener('click', (e) => {
  const button = e.target.closest('button[data-action]')
  if (button) actions[button.dataset.action]?.(button.dataset.value)
})
small.addEventListener('change', () => {
  if (page === 'calendar') render()
})
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault()
  install = e
})
render()
team.init()
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('./sw.js').catch(() => toast('Mode hors ligne indisponible.'))
}
