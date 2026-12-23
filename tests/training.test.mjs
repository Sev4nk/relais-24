import { test } from 'node:test'
import assert from 'node:assert/strict'
import { exercises, strength } from '../training.js'

test('Les 48 séances correspondent au chronomètre et progressent sans raccourcir les pauses', () => {
  const used = new Set()
  for (const kind of ['A', 'B']) {
    for (const band of [true, false]) {
      let previousWork = 0
      for (let level = 1; level <= 12; ++level) {
        const { steps, seconds } = strength(kind, level, band)
        const work = steps.filter((s) => s.type === 'work')
        const effort = work.reduce((sum, s) => sum + s.seconds, 0)
        assert.ok(effort > previousWork)
        previousWork = effort
        assert.equal(
          steps.reduce((sum, s) => sum + s.seconds, 0),
          seconds
        )
        assert.equal(seconds % 60, 0)
        assert.equal(steps[0].type, 'warm')
        assert.equal(steps.at(-1).type, 'cool')
        assert.ok(work.some((s) => s.exercise === (band ? 'bandPull' : 'wallPull')))
        assert.ok(!work.some((s) => s.exercise === (band ? 'wallPull' : 'bandPull')))
        const ids = (round) => [...new Set(work.filter((s) => s.round === round).map((s) => s.exercise))]
        assert.equal(ids(1).length, 7)
        assert.deepEqual(ids(2), ids(1).slice(0, Math.min(7, Math.max(0, (level - 3) * 2))))
        for (const [i, step] of steps.entries()) {
          assert.ok(Number.isInteger(step.seconds) && step.seconds > 0)
          for (const field of ['title', 'dose', 'how', 'tip', 'why']) assert.ok(step[field]?.trim())
          if (step.type !== 'work') continue
          assert.ok(exercises[step.exercise])
          used.add(step.exercise)
          const prev = steps[i - 1]
          if (prev.type === 'warm') continue
          assert.equal(prev.type, 'rest')
          const lastWork = steps[i - 2]
          if (lastWork.round !== step.round) assert.equal(prev.seconds, 90)
          else if (lastWork.exercise !== step.exercise) assert.equal(prev.seconds, 45)
          else {
            assert.equal(prev.seconds, 20)
            assert.equal(step.exercise, 'side')
            assert.equal(step.seconds, lastWork.seconds)
            assert.match(lastWork.title, /gauche/)
            assert.match(step.title, /droit/)
          }
        }
      }
    }
  }
  assert.deepEqual(used, new Set(Object.keys(exercises)))
  for (const exercise of Object.values(exercises)) {
    assert.ok(exercise.easier && exercise.harder && exercise.area)
  }
})

test('Un palier ou un circuit inconnu ne peut pas produire de séance', () => {
  for (const level of [0, -1, 13, 1.5, NaN, undefined]) {
    assert.throws(() => strength('A', level), RangeError)
  }
  assert.throws(() => strength('C', 1), RangeError)
})
