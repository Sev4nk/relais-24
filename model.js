import { buildPlan } from './plan.js'
import { strength } from './training.js'

export const pad = (x) => String(x).padStart(2, '0')
export const date = (s) => new Date(s + 'T12:00:00')
export const iso = (d) => [d.getFullYear(), pad(d.getMonth() + 1), pad(d.getDate())].join('-')
export const today = () => iso(new Date())
export function shift(s, days) {
  const d = date(s)
  d.setDate(d.getDate() + days)
  return iso(d)
}
export const monday = (s) => shift(s, -(date(s).getDay() + 6) % 7)
export const days = (a, b) => Math.round((date(b) - date(a)) / 86400000)
export const weekNo = (p, day) => Math.floor(days(p.start, day) / 7) + 1
export const dayOf = (p, n, day = 0) => shift(p.start, (n - 1) * 7 + day)
export const fr = (s, options) => date(s).toLocaleDateString('fr-FR', options)
export const short = (s) => fr(s, { day: 'numeric', month: 'short' })
export const full = (s) => fr(s, { day: 'numeric', month: 'long', weekday: 'long' })
export const cap = (s) => s[0].toUpperCase() + s.slice(1)
export function range(s, e) {
  return (
    (s.slice(0, 7) === e.slice(0, 7) ? date(s).getDate() : short(s)) + ' – ' + short(e) + ' ' + e.slice(0, 4)
  )
}
export const duration = (m) =>
  m < 60 ? m + ' min' : Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + pad(m % 60) : '')
export const clock = (s) => pad(Math.floor(s / 60)) + ':' + pad(s % 60)
export const time = (s) =>
  s % 60 ? (s > 60 ? Math.floor(s / 60) + ' min ' : '') + (s % 60) + ' s' : duration(s / 60)
export const sum = (arr, fn) => arr.reduce((n, x) => n + fn(x), 0)
export const minutes = (arr) => sum(arr, (x) => x.seconds / 60)
export const types = {
  run: { name: 'Course à pied', icon: 'shoe' },
  gym: { name: 'Renforcement', icon: 'gym' },
  moto: { name: 'Moto', icon: 'flag' }
}
export const focuses = {
  moto: 'Endurance moto 24 h',
  cardio: 'Endurance cardio',
  strength: 'Force et posture'
}
export const modes = {
  balanced: [
    'Équilibré',
    '3 sorties et 2 renforcements',
    'Conserve tes trois sorties et apprends les deux circuits.'
  ],
  light: [
    'Allégé',
    '3 sorties et 1 renforcement',
    'Alterne les circuits une semaine sur deux pour libérer un jour.'
  ],
  base: [
    'Fondations',
    '2 sorties et 2 renforcements',
    'Deux sorties faciles, sans fractionné, pour privilégier les appuis.'
  ]
}
export const key = 'relais24.v2'
export const fresh = () => ({
  version: 2,
  serial: 1,
  profile: {
    name: '',
    vma: 15,
    weekly: 120,
    start: monday(shift(today(), 6)),
    race: '',
    weeks: 12,
    focus: 'moto',
    mode: 'balanced',
    band: false
  },
  custom: [],
  logs: {},
  moves: {},
  levels: {},
  skipped: []
})
export function schedule(db) {
  const p = db.profile
  const weeks = buildPlan(p)
  const sessions = weeks.flatMap((w) =>
    w.sessions.map((s) => {
      const id = db.serial + '-' + s.id
      const gym = s.kind === 'A' || s.kind === 'B'
      const level = db.levels[id] || w.level
      const data = gym && level !== w.level ? strength(s.kind, level, p.band) : {}
      const original = dayOf(p, w.number, s.day)
      return {
        ...s,
        ...data,
        id,
        level,
        original,
        week: w.number,
        day: db.logs[id]?.day || db.moves[id] || original,
        sport: gym ? 'gym' : 'run'
      }
    })
  )
  const personal = db.custom.map((s) => ({ ...s, day: db.logs[s.id]?.day || s.day }))
  return { weeks, sessions: [...sessions, ...personal].sort((a, b) => a.day.localeCompare(b.day)) }
}
export function updateProfile(db, profile) {
  const reset = ['start', 'weeks', 'mode', 'focus', 'race', 'weekly'].some(
    (k) => db.profile[k] !== profile[k]
  )
  if (reset) {
    db.serial++
    db.moves = {}
    db.skipped = db.skipped.filter((id) => id.startsWith('c'))
    db.levels = {}
  }
  db.profile = profile
}

const isDay = (s) => typeof s === 'string' && /^20\d\d-\d\d-\d\d$/.test(s) && iso(date(s)) === s
const int = (n, a, b) => Number.isInteger(n) && n >= a && n <= b
const str = (s, max) => typeof s === 'string' && s.length <= max
const validId = (id) =>
  typeof id === 'string' && /^(?:c[\da-f-]{8,50}|\d+-\d+-(?:easy|long|quality|A|B))$/.test(id)
const has = (obj, k) => typeof k === 'string' && Object.hasOwn(obj, k)
export function validProfile(p) {
  return (
    !!p &&
    str(p.name, 40) &&
    Number.isFinite(p.vma) &&
    p.vma >= 8 &&
    p.vma <= 26 &&
    int(p.weekly, 60, 240) &&
    isDay(p.start) &&
    p.start === monday(p.start) &&
    int(p.weeks, 4, 24) &&
    (p.race === '' || (isDay(p.race) && weekNo(p, p.race) === p.weeks + 1)) &&
    has(focuses, p.focus) &&
    has(modes, p.mode) &&
    typeof p.band === 'boolean'
  )
}
export function restore(raw) {
  const data = JSON.parse(raw)
  const map = (m, test) =>
    m &&
    typeof m === 'object' &&
    !Array.isArray(m) &&
    Object.entries(m).every(([k, v]) => validId(k) && test(v))
  const entry = (x) => x && str(x.title, 70) && x.title.trim() && isDay(x.day) && has(types, x.sport)
  if (
    data.version !== 2 ||
    !validProfile(data.profile) ||
    !int(data.serial, 1, 1e6) ||
    !map(data.moves, isDay) ||
    !map(data.levels, (n) => int(n, 1, 12)) ||
    !Array.isArray(data.skipped) ||
    !data.skipped.every(validId) ||
    !map(
      data.logs,
      (x) =>
        entry(x) &&
        int(x.minutes, 1, 1440) &&
        int(x.effort, 1, 10) &&
        str(x.notes, 1000) &&
        int(x.planned, 1, 1440)
    ) ||
    !Array.isArray(data.custom) ||
    !data.custom.every(
      (x) =>
        entry(x) &&
        validId(x.id) &&
        x.id.startsWith('c') &&
        int(x.seconds, 60, 86400) &&
        x.seconds % 60 === 0 &&
        str(x.notes, 1000)
    )
  )
    throw new Error('Sauvegarde non valide')
  // Only rebuild user fields. No executable workout steps or markup are imported.
  data.custom = data.custom.map(({ id, title, day, sport, seconds, notes }) => ({
    id,
    title,
    day,
    sport,
    seconds,
    notes
  }))
  return data
}
