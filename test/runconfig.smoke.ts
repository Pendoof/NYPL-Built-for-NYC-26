import assert from 'node:assert'
import { PROJECT_TEMPLATES } from '../src/data.ts'
import { buildRunConfig } from '../src/store/game.ts'
import { preferenceScore } from '../src/preferences.ts'
import type { PrefState } from '../src/preferences.ts'
import type { BoroughId, DeptId } from '../src/types.ts'

const a = buildRunConfig(99)
const b = buildRunConfig(99)
assert.deepStrictEqual(a, b, 'same seed builds identical config')
assert.notDeepStrictEqual(buildRunConfig(100).crises, a.crises, 'different seed differs')

assert.strictEqual(a.crises.length, 6, 'six crises')
for (const c of a.crises) assert.strictEqual(c.choices.length, 3, `${c.id} has 3 drawn choices`)
assert.ok(a.midYearPool.length > 0, 'mid-year pool populated')
assert.ok(a.projects.length >= 5 && a.projects.length <= 7, '5-7 projects drawn')
for (const p of a.projects) {
  assert.ok(p.cost >= p.baseCost[0] && p.cost <= p.baseCost[1], `${p.id} cost in range`)
  assert.ok(p.buildTurns >= p.baseBuildTurns[0] && p.buildTurns <= p.baseBuildTurns[1], `${p.id} turns in range`)
  assert.ok(p.quality === 50 && p.scaleLevel === 2 && p.paused === false, `${p.id} initial project fields`)
}
assert.ok(a.startingApproval >= 34 && a.startingApproval <= 52, 'approval centered ~42')
assert.ok(a.startingDebt >= 32 && a.startingDebt <= 50, 'debt centered ~40')
assert.ok(a.startingCash >= 0 && a.startingCash <= 8, 'cash small (rainy-day scale)')

const prefState: PrefState = {
  issues: a.issues,
  boroughApproval: a.startingBoroughApproval,
  deptSatisfaction: {
    education: 50, police: 65, health: 58, housing: 52, transport: 62, sanitation: 68,
  },
}
const score = (b: BoroughId, d: DeptId, issue: string) =>
  preferenceScore({ dept: d, borough: b, issueMatch: [issue] }, prefState)
const poolMean =
  a.projects.reduce((acc, p) => acc + score(p.borough, p.dept, p.issueBoost), 0) / a.projects.length
const allMean =
  PROJECT_TEMPLATES.reduce((acc, t) => acc + score(t.borough, t.dept, t.issueBoost), 0) /
  PROJECT_TEMPLATES.length
assert.ok(poolMean >= allMean - 0.01, 'preference-weighted pool beats average template score')

console.log('runconfig smoke: PASS')
