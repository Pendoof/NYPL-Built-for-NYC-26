import assert from 'node:assert'
import { useGame } from '../src/store/game.ts'
import { rankAll } from '../src/preferences.ts'
import type { BoroughId, ProgramType } from '../src/types.ts'

const g = useGame
g.getState().start(808)
g.getState().continueFromBriefing()
g.getState().chooseEvent(0)
g.getState().continueToPlan()

g.getState().setLever('rentStabilization', true)

const s0 = g.getState()
const top = rankAll(s0.projects, s0.programs, {
  issues: s0.issues,
  boroughApproval: s0.boroughApproval,
  deptSatisfaction: s0.deptSatisfaction,
})[0]
assert.ok(top, 'has a top recommendation')

if (top.kind === 'project') {
  g.getState().approveProject(top.id)
} else {
  const [borough, type] = top.id.replace('pgm:', '').split(':') as [BoroughId, ProgramType]
  g.getState().buildProgram(borough, type)
}
g.getState().buildProgram('bronx', 'schools')
g.getState().endTurn()

const recap = g.getState().recap!
const text = recap.feedback.map((f) => f.quote).join(' | ')
assert.ok(text.includes('Rent stabilization'), 'rent stabilization quote present')
assert.ok(text.includes('program'), 'program-built quote present')
assert.ok(
  text.includes('preference analysis'),
  'advice-followed quote present (top recommendation was built or approved)',
)

console.log('recap smoke: PASS')
