import { test } from 'node:test'
import assert from 'node:assert/strict'
import { buildPlan, pace } from '../plan.js'

const profile = {
  vma: 15,
  weekly: 120,
  weeks: 12,
  mode: 'balanced',
  focus: 'moto',
  race: '',
  start: '2026-12-28',
  band: false
}
const runs = (week) => week.sessions.filter((s) => !['A', 'B'].includes(s.kind))
const volume = (week) => runs(week).reduce((total, s) => total + s.seconds, 0)
const quality = (week) => week.sessions.find((s) => s.kind === 'quality')

test('La VMA détermine les allures, sans confondre vitesse et temps au km', () => {
  assert.deepEqual(
    [60, 70, 75, 80, 85].map((p) => pace(15, p)),
    ['6′40″', '5′43″', '5′20″', '5′00″', '4′42″']
  )
  const plan = buildPlan({ ...profile, vma: 16 })
  assert.match(runs(plan[0])[0].steps[1].dose, /6′15″ à 5′21″/)
})

test('Deux semaines faciles avant les premiers blocs, récupération entre les répétitions uniquement', () => {
  const [first, second, third, fourth] = buildPlan(profile)
  assert.deepEqual(
    first.sessions.map((s) => s.day),
    [0, 1, 3, 4, 6]
  )
  for (const week of [first, second, fourth]) {
    assert.equal(quality(week).title, 'Footing léger')
  }
  assert.equal(quality(third).summary, '3 × 2 min')
  assert.deepEqual(
    quality(third).steps.map((s) => s.type),
    ['warm', 'work', 'rest', 'work', 'rest', 'work', 'cool']
  )
  assert.ok(volume(first) <= profile.weekly * 60)
  assert.ok(volume(fourth) < volume(third))
  assert.ok(fourth.level < third.level)
})

test('La formule et la priorité modifient réellement les séances', () => {
  const light = buildPlan({ ...profile, mode: 'light' })
  assert.deepEqual(
    light.slice(0, 4).map((week) => week.sessions[0].kind),
    ['A', 'B', 'A', 'B']
  )
  const moto = buildPlan(profile)
  assert.equal(quality(moto[8]).title, 'Tempo')
  assert.equal(quality(buildPlan({ ...profile, focus: 'cardio' })[8]).title, 'Fractionné')
  assert.ok(volume(buildPlan({ ...profile, focus: 'strength' })[8]) < volume(moto[8]))
  assert.ok(buildPlan({ ...profile, mode: 'base' }).every((week) => !quality(week)))
})

test('Affûtage avant l’épreuve, dimanche libre et dernière sortie facultative', () => {
  const plan = buildPlan({ ...profile, race: '2027-03-27' })
  const last = plan.at(-1)
  assert.equal(last.phase, 'Affûtage')
  assert.equal(last.level, 1)
  assert.equal(last.sessions.at(-1).summary, 'Facultatif')
  assert.ok(last.sessions.every((s) => s.day < 6))
  assert.ok(volume(last) < volume(plan.at(-2)))
})

test('Les créneaux, durées et paliers sont cohérents aux limites du générateur', () => {
  for (const mode of ['balanced', 'base', 'light']) {
    for (const focus of ['moto', 'cardio', 'strength']) {
      for (const weekly of [60, 120, 240]) {
        for (const weeks of [4, 5, 6, 7, 24]) {
          const plan = buildPlan({ ...profile, mode, focus, weekly, weeks })
          assert.equal(plan.length, weeks)
          for (const [i, week] of plan.entries()) {
            assert.equal(week.sessions.length, mode === 'balanced' ? 5 : 4)
            assert.equal(runs(week).length, mode === 'base' ? 2 : 3)
            assert.equal(new Set(week.sessions.map((s) => s.day)).size, week.sessions.length)
            assert.ok(week.level >= 1 && week.level <= 12)
            if (i) assert.ok(week.level <= plan[i - 1].level + 1)
            for (const s of week.sessions) {
              assert.equal(s.id, week.number + '-' + s.kind)
              assert.equal(
                s.seconds,
                s.steps.reduce((sum, step) => sum + step.seconds, 0)
              )
              assert.ok(
                s.steps.every((step) => step.seconds > 0 && step.how && step.tip && step.dose && step.why)
              )
              assert.ok(!JSON.stringify(s).includes('NaN'))
            }
          }
        }
      }
    }
  }
})
