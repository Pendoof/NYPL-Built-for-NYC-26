import assert from 'node:assert'
import { PROGRAM_TYPES } from '../src/data.ts'
import { PROGRAM_MAX, operatingTotal, programDef, programEffects, programPreview } from '../src/programs.ts'
import { useGame } from '../src/store/game.ts'

assert.strictEqual(PROGRAM_TYPES.length, 6, 'six types')
assert.strictEqual(programDef('schools').dept, 'education', 'schools -> education')

const fx = programEffects('water')
assert.strictEqual(fx.issue, -14, 'water issue delta')
assert.strictEqual(fx.approval, 1, 'water approval delta')

const preview = programPreview('water')
assert.ok(preview.includes('sanitation'), 'preview names dept')
assert.ok(preview.includes('approval'), 'preview names approval')
assert.ok(preview.includes('$'), 'preview shows cost')

const programs = {
  queens: { schools: 1, hospitals: 0, transit: 0, water: 2, housing: 0, safety: 0 },
  brooklyn: { schools: 0, hospitals: 1, transit: 0, water: 0, housing: 0, safety: 0 },
  manhattan: { schools: 0, hospitals: 0, transit: 0, water: 0, housing: 0, safety: 0 },
  bronx: { schools: 0, hospitals: 0, transit: 0, water: 0, housing: 0, safety: 0 },
  statenisland: { schools: 0, hospitals: 0, transit: 0, water: 0, housing: 0, safety: 0 },
}
const expected = 1 * 0.3 + 2 * 0.35 + 1 * 0.45
assert.strictEqual(operatingTotal(programs), Math.round(expected * 10) / 10, 'operating total sums per-type costs')

const g = useGame
g.getState().start(123)
g.getState().continueFromBriefing()
g.getState().chooseEvent(0)
g.getState().continueToPlan()

const c0 = g.getState().cash
const bxSchools = g.getState().issues.bronx.find((i) => i.id === 'bx-schools')!.severity
g.getState().buildProgram('bronx', 'schools')
const s1 = g.getState()
assert.strictEqual(s1.programs.bronx.schools, 1, 'count incremented')
assert.ok(s1.cash < c0, 'cash spent')
assert.strictEqual(
  s1.issues.bronx.find((i) => i.id === 'bx-schools')!.severity,
  Math.max(1, bxSchools - 12),
  'issue severity dropped by issueSeverityDelta',
)
assert.ok(s1.builtThisYear.some((x) => x.borough === 'bronx' && x.type === 'schools'), 'builtThisYear tracked')

const c1 = g.getState().cash
g.getState().revokeProgram('bronx', 'schools')
const s2 = g.getState()
assert.strictEqual(s2.programs.bronx.schools, 0, 'revoke decrements')
assert.ok(s2.cash > c1, 'refund returned cash')

for (let i = 0; i < 5; i++) g.getState().buildProgram('queens', 'hospitals')
assert.ok(g.getState().programs.queens.hospitals <= PROGRAM_MAX, 'count capped at PROGRAM_MAX')

console.log('programs smoke: PASS')