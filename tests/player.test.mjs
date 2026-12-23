import test from 'node:test'
import assert from 'node:assert/strict'
import { createPlayer } from '../player.js'

// L’horloge avance indépendamment du rafraîchissement du navigateur.
function setup(t) {
  let time = 0,
    tick = null
  t.mock.method(performance, 'now', () => time)
  t.mock.method(globalThis, 'setTimeout', (fn) => {
    tick = fn
    return 1
  })
  t.mock.method(globalThis, 'clearTimeout', () => {
    tick = null
  })
  const finish = t.mock.fn()
  const player = createPlayer(
    [3, 5, 2].map((seconds) => ({ seconds })),
    () => {},
    finish
  )
  t.after(() => player.destroy())
  return {
    player,
    finish,
    advance(ms) {
      time += ms
      tick?.()
    }
  }
}

test('un affichage retardé rattrape deux étapes et termine exactement une seule fois', (t) => {
  const { player, advance, finish } = setup(t)
  assert.deepEqual(player.snapshot(), { index: 0, remaining: 3, running: false, elapsed: 0 })
  player.play()
  advance(8450)
  assert.deepEqual(player.snapshot(), { index: 2, remaining: 2, running: true, elapsed: 8 })
  advance(4000)
  player.play()
  advance(2000)
  assert.equal(finish.mock.callCount(), 1)
  assert.deepEqual(finish.mock.calls[0].arguments[0], { index: 2, remaining: 0, running: false, elapsed: 10 })
})

test('pause, saut et remise au début de l’étape comptent le temps réellement joué', (t) => {
  const { player, advance, finish } = setup(t)
  player.play()
  advance(1400)
  player.pause()
  advance(15000)
  player.go(1)
  player.go(5)
  assert.deepEqual(player.snapshot(), { index: 1, remaining: 5, running: false, elapsed: 1 })
  player.play()
  advance(1600)
  player.go(1)
  assert.deepEqual(player.snapshot(), { index: 1, remaining: 5, running: true, elapsed: 3 })
  player.go(2)
  advance(2000)
  assert.equal(finish.mock.calls[0].arguments[0].elapsed, 5)
})

test('masquer la page met en pause, revenir ne redémarre rien et fermer annule la lecture', (t) => {
  const page = (globalThis.document = new EventTarget())
  t.after(() => {
    delete globalThis.document
  })
  const { player, advance, finish } = setup(t)
  player.play()
  advance(1500)
  page.hidden = true
  page.dispatchEvent(new Event('visibilitychange'))
  player.play()
  advance(25000)
  page.hidden = false
  page.dispatchEvent(new Event('visibilitychange'))
  assert.deepEqual(player.snapshot(), { index: 0, remaining: 2, running: false, elapsed: 1 })
  player.play()
  advance(1500)
  assert.equal(player.snapshot().index, 1)
  player.destroy()
  advance(50000)
  assert.equal(finish.mock.callCount(), 0)
})
