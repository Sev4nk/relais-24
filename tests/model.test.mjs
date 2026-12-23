import test from 'node:test'
import assert from 'node:assert/strict'
import {
  fresh,
  schedule,
  restore,
  updateProfile,
  validProfile,
  shift,
  monday,
  days,
  dayOf,
  weekNo
} from '../model.js'

test('Le changement d’heure et le passage au nouvel an ne décalent pas les jours', () => {
  const p = { ...fresh().profile, start: '2026-12-28', weeks: 24 }
  for (let n = 1; n <= 24; n++)
    for (let i = 0; i < 7; i++) {
      const d = dayOf(p, n, i)
      assert.equal(weekNo(p, d), n)
      assert.equal(monday(d), dayOf(p, n))
      assert.equal(days(p.start, d), 7 * (n - 1) + i)
    }
  assert.equal(shift(p.start, 7), '2027-01-04')
})

test('Un bilan suit la date réelle et sa suppression restaure le déplacement', () => {
  const db = fresh()
  const first = schedule(db).sessions[0]
  const day = shift(first.day, 2)
  db.moves[first.id] = day
  db.logs[first.id] = {
    minutes: 14,
    planned: 16,
    day: shift(day, 1),
    effort: 3,
    sport: first.sport,
    title: first.title,
    notes: 'Facile'
  }
  const stored = restore(JSON.stringify(db))
  const reread = () => schedule(stored).sessions.find((s) => s.id === first.id)
  assert.equal(reread().day, shift(day, 1))
  delete stored.logs[first.id]
  assert.equal(reread().day, day)
  updateProfile(db, { ...db.profile, mode: 'light' })
  assert.equal(db.logs[first.id].minutes, 14)
  assert.ok(!schedule(db).sessions.find((s) => s.id === first.id))
})

test('Les paramètres et les imports sont vérifiés avant application', () => {
  const db = fresh()
  const p = db.profile
  assert.ok(validProfile({ ...p, race: dayOf(p, p.weeks + 1, 4) }))
  for (const delta of [
    { race: p.start },
    { weekly: 59 },
    { vma: 0 },
    { mode: 'inconnu' },
    { weeks: 25 },
    { start: '2027-02-29' }
  ]) {
    assert.throws(() => restore(JSON.stringify({ ...db, profile: { ...p, ...delta } })))
  }
  assert.throws(() => restore(JSON.stringify({ ...db, custom: [{ id: 'c12345678', title: 'Sans date' }] })))
  assert.throws(() => restore(JSON.stringify({ ...db, levels: { '1-1-A': 99 } })))
  assert.deepEqual(restore(JSON.stringify(db)), db)
})
