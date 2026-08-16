import assert from 'node:assert'
import { createRng, randomSeed } from '../src/rng.ts'

const a = createRng(42)
const b = createRng(42)
const first: number[] = []
const second: number[] = []
for (let i = 0; i < 100; i++) {
  first.push(a.next())
  second.push(b.next())
}
assert.deepStrictEqual(first, second, 'same seed must produce identical sequence')

const r = createRng(7)
const ints = Array.from({ length: 50 }, () => r.int(-5, 5))
assert.ok(ints.every((v) => v >= -5 && v <= 5), 'int within range')

const pool = ['x', 'y', 'z']
const picks = r.pickN(pool, 2)
assert.strictEqual(picks.length, 2)
assert.ok(picks.every((p) => pool.includes(p)), 'pickN draws from pool')
assert.ok(r.chance(1) === true && r.chance(0) === false)

const s = randomSeed()
assert.ok(Number.isInteger(s) && s >= 0 && s <= 0xffffffff, 'randomSeed is unsigned 32-bit')

const g1 = createRng(42)
const g2 = createRng(42)
const firstGauss: number[] = []
const secondGauss: number[] = []
for (let i = 0; i < 50; i++) {
  firstGauss.push(g1.gauss(0, 10))
  secondGauss.push(g2.gauss(0, 10))
}
assert.deepStrictEqual(firstGauss, secondGauss, 'gauss deterministic per seed')

const g3 = createRng(7)
const draws = Array.from({ length: 500 }, () => g3.gauss(0, 10))
const mean = draws.reduce((s, v) => s + v, 0) / draws.length
assert.ok(mean > 4.5 && mean < 5.5, `gauss clusters near midpoint (mean ${mean.toFixed(2)})`)
const tight = draws.filter((v) => v > 1 && v < 9).length
assert.ok(tight > 450, `gauss mostly inside range (${tight}/500 near mid)`)

console.log('rng smoke: PASS')
