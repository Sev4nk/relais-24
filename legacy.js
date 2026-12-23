// En v1, les bilans ne stockaient que le décalage depuis le 28/12/2026.
// Pour retrouver la durée prévue et le titre, chaque groupe associe jour et minutes.
const schedule = new Map(
  [
    [
      'gym',
      'Renforcement A',
      {
        0: 25,
        7: 35,
        14: 35,
        21: 25,
        28: 35,
        35: 40,
        42: 45,
        49: 30,
        56: 45,
        63: 45,
        70: 45,
        77: 30,
        84: 35,
        91: 25
      }
    ],
    ['gym', 'Renforcement B', { 4: 25, 11: 35, 18: 35, 25: 25, 32: 35, 39: 40, 46: 45, 53: 30, 81: 30 }],
    ['gym', 'Circuit spécifique', { 60: 30, 67: 30, 74: 38, 88: 35 }],
    ['gym', 'Mobilité douce', { 99: 10 }],
    [
      'run',
      'Footing facile',
      {
        1: 40,
        2: 35,
        8: 40,
        15: 45,
        22: 35,
        23: 30,
        29: 45,
        36: 45,
        43: 45,
        50: 35,
        51: 35,
        57: 45,
        64: 45,
        71: 45,
        78: 35,
        79: 30,
        85: 40,
        92: 35,
        95: 30
      }
    ],
    ['run', 'Course tempo', { 9: 38, 16: 41, 30: 44, 37: 45, 58: 47, 72: 49, 86: 44, 93: 35 }],
    ['run', 'Intervalles', { 44: 48, 65: 48 }],
    [
      'run',
      'Sortie longue',
      { 6: 55, 13: 55, 20: 60, 27: 45, 34: 60, 41: 65, 48: 65, 55: 50, 62: 60, 76: 65, 83: 45 }
    ],
    ['run', 'Deux footings', { 69: 60, 90: 65 }],
    ['run', 'Footing facultatif', { 98: 20 }]
  ].flatMap(([sport, title, days]) =>
    Object.entries(days).map(([i, planned]) => [i, { sport, title, planned }])
  )
)

const int = (v, min, max) => Number.isInteger(v) && v >= min && v <= max
const record = (x) => x && typeof x === 'object' && !Array.isArray(x)
const invalid = () => {
  throw new Error('Bilan Relais 24 v1 invalide')
}

function convert(x, i, session) {
  if (
    !session ||
    !record(x) ||
    !int(x.minutes, 1, 1440) ||
    !int(x.rpe, 1, 10) ||
    typeof x.note !== 'string' ||
    x.note.length > 500 ||
    [x.legs, x.arms].some((v) => v != null && !int(v, 0, 10))
  )
    invalid()
  const day = new Date(Date.UTC(2026, 11, 28 + i)).toISOString().slice(0, 10)
  const notes = [
    x.legs != null && 'Adducteurs ' + x.legs + '/10',
    x.arms != null && 'Haut du corps ' + x.arms + '/10',
    x.note
  ]
    .filter(Boolean)
    .join(' · ')
  return { ...session, day, notes, minutes: x.minutes, effort: x.rpe }
}

export function legacyLogs(old) {
  if (
    !record(old) ||
    ('version' in old && old.version !== 1) ||
    !record(old.done) ||
    !Array.isArray(old.rides)
  )
    invalid()
  const logs = {}
  for (const [i, x] of Object.entries(old.done)) {
    logs['c000000000' + i] = convert(x, Number(i), schedule.get(i))
  }
  for (const r of old.rides) {
    if (!record(r) || !int(r.i, 0, 104) || typeof r.id !== 'string' || !/^\d{1,40}$/.test(r.id)) invalid()
    const id = 'c010000000' + r.id
    if (logs[id]) invalid()
    logs[id] = convert(r, r.i, { sport: 'moto', title: 'Relais en piste', planned: r.minutes })
  }
  return logs
}
