import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fresh, schedule, shift, restore } from '../model.js'
import { copySchedule, sharedPlan } from '../sharing.js'
import { videos } from '../demos.js'
import { zones } from '../bodymap.js'
import { exercises } from '../training.js'

test('Une démonstration et au moins une zone pour chaque mouvement', () => {
  const keys = Object.keys(exercises).sort()
  assert.deepEqual(Object.keys(videos).sort(), keys)
  assert.deepEqual(
    [
      ...new Set(
        Object.values(zones)
          .slice(1)
          .flatMap((z) => z.exercises)
      )
    ].sort(),
    keys
  )
  for (const [id, cue] of Object.values(videos)) {
    assert.match(id, /^[a-zA-Z0-9_-]{11}$/)
    assert.ok(cue.length > 0)
  }
  assert.equal(new Set(Object.values(videos).map((x) => x[0])).size, keys.length)
})

test('Un partage filtre notes, effort, équipement et informations privées', () => {
  const a = fresh()
  a.profile.name = 'Nom privé'
  a.profile.band = true
  a.profile.vma = 18.2
  a.logs['1-1-A'] = {
    day: a.profile.start,
    title: 'Renforcement',
    sport: 'gym',
    minutes: 18,
    effort: 6,
    planned: 16,
    notes: 'Mon bilan privé'
  }
  a.custom = [
    {
      id: 'c123456789',
      title: 'Circuit',
      day: a.profile.start,
      sport: 'moto',
      seconds: 1800,
      notes: 'Mon texte privé'
    }
  ]
  a.skipped = ['1-1-long']
  const plan = sharedPlan(a)
  assert.doesNotMatch(JSON.stringify(plan), /privé|effort|vma|band|notes|name/)
  assert.equal(plan.sessions.find((x) => x.id === '1-1-A').done, 18)
  assert.equal(
    plan.sessions.some((x) => x.id === '1-1-long'),
    false
  )
  assert.equal(plan.sessions.find((x) => x.sport === 'moto').title, 'Circuit')
})

test('La copie garde les modifications, recale les jours et ne copie pas les performances', () => {
  const a = fresh(),
    b = fresh()
  a.profile.race = shift(a.profile.start, 7 * 12 + 4)
  a.profile.weekly = 180
  a.profile.vma = 18.2
  a.moves['1-1-easy'] = shift(a.profile.start, 2)
  a.levels['1-3-A'] = 1
  a.skipped = ['1-2-B']
  a.custom = [
    {
      id: 'c123456789',
      title: 'Circuit',
      day: a.profile.start,
      sport: 'moto',
      seconds: 1800,
      notes: 'Personnel'
    }
  ]
  b.logs['1-1-A'] = {
    day: a.profile.start,
    title: 'Renforcement',
    sport: 'gym',
    minutes: 18,
    effort: 6,
    planned: 16,
    notes: 'Bilan'
  }
  const source = sharedPlan(a)
  const target = copySchedule(b, source, shift(a.profile.start, 7), true)
  assert.deepEqual(restore(JSON.stringify(target)), target)
  assert.equal(target.profile.vma, b.profile.vma)
  assert.equal(target.profile.race, '')
  assert.equal(target.profile.weekly, 180)
  assert.equal(target.moves['2-1-easy'], shift(a.profile.start, 9))
  assert.equal(target.levels['2-3-A'], 1)
  assert.equal(target.custom[0].notes, '')
  assert.deepEqual(target.skipped, ['2-2-B'])
  assert.deepEqual(target.logs, b.logs)
  assert.equal(b.profile.weekly, 120)
  const fixed = copySchedule(b, source, a.profile.start)
  assert.equal(fixed.profile.race, a.profile.race)
  assert.equal(fixed.custom.length, 0)
  assert.equal(schedule(fixed).weeks.at(-1).phase, 'Affûtage')
})
