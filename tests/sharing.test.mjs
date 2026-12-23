import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { fresh, schedule, shift, restore } from '../model.js'
import { copySchedule, sharedPlan } from '../sharing.js'
import { demo, thumbnail } from '../demos.js'
import { zones } from '../bodymap.js'
import { exercises } from '../training.js'

test('Une démonstration et au moins une zone pour chaque mouvement', () => {
  const keys = Object.keys(exercises).sort()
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
  for (const id of keys) {
    const video = demo(id, exercises[id].title, false)
    const still = demo(id, exercises[id].title, true)
    const base = `./assets/movements/${id}`
    const clip = readFileSync(new URL('.' + base + '.mp4', import.meta.url))
    const poster = readFileSync(new URL('.' + base + '.webp', import.meta.url))
    assert.equal(clip.toString('ascii', 4, 8), 'ftyp')
    assert.equal(poster.toString('ascii', 8, 12), 'WEBP')
    assert.doesNotMatch(video, /undefined/)
    assert.ok(video.includes(`src="${base}.mp4"`))
    assert.ok(still.includes(`poster="${base}.webp"`))
    assert.ok(thumbnail(id).includes(`src="${base}.webp"`))
    assert.match(video, /muted loop playsinline.*autoplay/)
    assert.match(video, /class="demo-toggle" aria-label=/)
    assert.match(still, /preload="none"/)
    assert.doesNotMatch(still, /autoplay/)
    assert.doesNotMatch(video, /iframe|controls|https?:/)
  }
})

test('Le gainage latéral du minuteur suit le côté demandé', () => {
  assert.match(demo('side', 'Gauche', false, 'left'), /class="demo mirrored"/)
  assert.doesNotMatch(demo('side', 'Droit', false, 'right'), /mirrored/)
})

test('Le navigateur peut lire des extraits de chaque démonstration hors ligne', async () => {
  const scope = 'https://example.org/relais-24/'
  const events = {}
  const files = new Set()
  const self = {
    registration: { scope },
    addEventListener: (name, handler) => {
      events[name] = handler
    },
    skipWaiting: async () => {}
  }
  const cache = {
    addAll: async (requests) => requests.forEach((req) => files.add(req.url)),
    match: async (url) => (files.has(url) ? new Response('123456') : undefined)
  }
  runInNewContext(readFileSync(new URL('../sw.js', import.meta.url), 'utf8'), {
    self,
    URL,
    Request,
    Response,
    caches: { open: async () => cache }
  })
  let ready
  events.install({
    waitUntil: (promise) => {
      ready = promise
    }
  })
  await ready
  for (const key of Object.keys(exercises)) {
    const base = scope + 'assets/movements/' + key
    assert.ok(files.has(base + '.webp'))
    assert.ok(files.has(base + '.mp4'))
  }
  for (const [range, status, value, contentRange] of [
    ['bytes=0-1', 206, '12', 'bytes 0-1/6'],
    ['bytes=3-', 206, '456', 'bytes 3-5/6'],
    ['bytes=-2', 206, '56', 'bytes 4-5/6'],
    ['bytes=4-9', 206, '56', 'bytes 4-5/6'],
    ['bytes=6-', 416, '', 'bytes */6'],
    ['bytes=4-1', 416, '', 'bytes */6']
  ]) {
    const request = new Request(scope + 'assets/movements/squat.mp4', { headers: { Range: range } })
    let response
    events.fetch({
      request,
      respondWith: (promise) => {
        response = promise
      }
    })
    const actual = await response
    assert.equal(actual.status, status)
    assert.equal(actual.headers.get('Content-Range'), contentRange)
    assert.equal(await actual.text(), value)
  }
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
