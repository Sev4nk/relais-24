import { schedule, restore, validProfile, shift, days } from './model.js'

// Une liste blanche sépare le planning partagé du carnet et du profil privés.
export function sharedPlan(db) {
  const { start, weeks, race, focus, mode, weekly } = db.profile
  const sessions = schedule(db)
    .sessions.filter((s) => !db.skipped.includes(s.id))
    .map((s) => ({
      id: s.id,
      day: s.day,
      title: s.title,
      sport: s.sport,
      seconds: s.seconds,
      done: db.logs[s.id]?.minutes || 0,
      level: s.sport === 'gym' ? s.level || 0 : 0
    }))
  return { serial: db.serial, start, weeks, race, focus, mode, weekly, sessions }
}

// Copie du programme, jamais du carnet du partenaire. Les allures et le matériel
// sont recalculés pour le destinataire. Une copie devient indépendante.
export function copySchedule(db, plan, start, includeExtras = false) {
  const { weeks, mode, focus, weekly } = plan
  const delta = days(plan.start, start)
  const race = delta === 0 ? plan.race : ''
  const profile = { ...db.profile, start, weeks, mode, focus, weekly, race }
  if (!validProfile(profile)) throw new Error('Choisis un lundi valide.')
  const copy = {
    ...db,
    profile,
    serial: db.serial + 1,
    moves: {},
    levels: {},
    skipped: [],
    custom: [...db.custom]
  }
  const lookup = new Map(plan.sessions.map((s) => [s.id, s]))
  for (const s of schedule(copy).sessions) {
    if (!s.week) continue
    const source = lookup.get(s.id.replace(/^\d+-/, plan.serial + '-'))
    if (!source) {
      copy.skipped.push(s.id)
      continue
    }
    const day = shift(source.day, delta)
    if (day !== s.day) copy.moves[s.id] = day
    if (s.sport === 'gym' && source.level > 0 && source.level < s.level) copy.levels[s.id] = source.level
  }
  if (includeExtras)
    for (const s of plan.sessions.filter((x) => x.id.startsWith('c'))) {
      const day = shift(s.day, delta)
      if (copy.custom.some((x) => x.day === day && x.title === s.title && x.sport === s.sport)) continue
      copy.custom.push({
        id: 'c' + crypto.randomUUID(),
        day,
        title: s.title,
        sport: s.sport,
        seconds: s.seconds,
        notes: ''
      })
    }
  return restore(JSON.stringify(copy))
}
