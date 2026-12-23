import { test } from 'node:test'
import assert from 'node:assert/strict'
import { legacyLogs } from '../legacy.js'
import { fresh, restore } from '../model.js'

const entry = { minutes: 32, rpe: 6, note: 'Série 1 · facile' }
const ride = { ...entry, i: 104, id: '1818098492156', arms: 0, legs: 5 }
const old = { done: { 0: entry, 44: entry, 99: entry }, rides: [ride] }

test('Stockage local et sauvegarde v1 donnent les mêmes bilans compatibles v2', () => {
  const logs = legacyLogs({ ...old, progress: { 4: 1 } })
  assert.deepEqual(logs, legacyLogs({ ...old, version: 1 }))
  assert.deepEqual(restore(JSON.stringify({ ...fresh(), logs })).logs, logs)
  assert.ok(Object.keys(logs).every((id) => /^c0\d{8,}$/.test(id)))
  const [first, run, last, moto] = Object.values(logs)
  assert.equal(first.day, '2026-12-28')
  assert.equal(first.planned, 25)
  assert.deepEqual(run, {
    sport: 'run',
    title: 'Intervalles',
    day: '2027-02-10',
    minutes: 32,
    planned: 48,
    notes: entry.note,
    effort: 6
  })
  assert.equal(last.day, '2027-04-06')
  assert.equal(last.sport, 'gym')
  assert.deepEqual(moto, {
    sport: 'moto',
    title: 'Relais en piste',
    day: '2027-04-11',
    minutes: 32,
    planned: 32,
    notes: 'Adducteurs 5/10 · Haut du corps 0/10 · Série 1 · facile',
    effort: 6
  })
})

test('Un jour de repos, un doublon ou une valeur invalide empêchent tout import partiel', () => {
  for (const x of [
    null,
    {},
    { version: 2 },
    { done: [] },
    { done: { 3: entry } },
    { done: { '01': entry } },
    { done: { 0: { ...entry, rpe: 11 } } },
    { rides: [ride, ride] },
    { rides: [{ ...ride, i: 105 }] },
    { rides: [{ ...ride, arms: -1 }] },
    { rides: [{ ...ride, id: 'texte' }] }
  ]) {
    assert.throws(() => legacyLogs(x && Object.keys(x).length ? { ...old, ...x } : x))
  }
})
