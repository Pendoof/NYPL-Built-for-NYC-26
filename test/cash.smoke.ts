import assert from 'node:assert'
import { pendingSpend, useGame } from '../src/store/game.ts'

const g = useGame

g.getState().start(4242)
g.getState().continueFromBriefing()
g.getState().chooseEvent(0)
g.getState().continueToPlan()

const s0 = g.getState()
assert.strictEqual(s0.phase, 'plan', 'reached plan phase')

const pending = s0.projects.filter((p) => p.state === 'pending')
assert.ok(pending.length > 0, 'has pending projects')

const p1 = pending.find((p) => p.controls.includes('cut')) ?? pending[0]
const p2 = pending.find((p) => p.id !== p1.id)!
const c0 = s0.cash
const c1 = s0.debt

g.getState().approveProject(p1.id)
let s1 = g.getState()
const p1b = s1.projects.find((p) => p.id === p1.id)!
assert.strictEqual(p1b.state, 'approved', 'p1 approved')
assert.strictEqual(s1.cash, c0, 'approving a project does not touch cash — funded from budget')
assert.strictEqual(s1.debt, c1, 'approving does not change debt')

const annualP1 = p1b.cost / p1b.buildTurns
const spendAfterApprove = pendingSpend(s1.projects, s1.programs)
assert.ok(Math.abs(spendAfterApprove - annualP1) < 1e-9, 'pendingSpend includes project amortization')

g.getState().approveProject(p2.id)
s1 = g.getState()
assert.strictEqual(s1.projects.find((p) => p.id === p2.id)!.state, 'approved', 'p2 approved')

const prePauseExact = s1.projects
  .filter((p) => (p.state === 'approved' || p.state === 'underConstruction') && !p.paused)
  .reduce((a, p) => a + p.cost / p.buildTurns, 0)

g.getState().pauseProject(p2.id)
const sPause = g.getState()
const p2b = sPause.projects.find((p) => p.id === p2.id)!
assert.strictEqual(p2b.paused, true, 'pause set')
assert.strictEqual(
  pendingSpend(sPause.projects, sPause.programs),
  Math.round((prePauseExact - p2b.cost / p2b.buildTurns) * 10) / 10,
  'paused project excluded from spend',
)

g.getState().resumeProject(p2.id)
assert.strictEqual(g.getState().projects.find((p) => p.id === p2.id)!.paused, false, 'resume unset')

const beforeCut = g.getState().cash
g.getState().cutScope(p1.id)
const sCut = g.getState()
const p1c = sCut.projects.find((p) => p.id === p1.id)!
assert.strictEqual(p1c.cost, Math.round(p1b.cost * 0.8 * 10) / 10, 'cutScope reduces cost 20%')
assert.strictEqual(sCut.cash, beforeCut, 'cutScope does not refund cash — cost change shows in budget')

console.log('cash smoke: PASS')
