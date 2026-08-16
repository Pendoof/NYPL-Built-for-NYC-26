import assert from 'node:assert'
import { useGame } from '../src/store/game.ts'

const g = useGame
g.getState().start(1234)
assert.strictEqual(g.getState().phase, 'briefing', 'start -> briefing')

g.getState().continueFromBriefing()
assert.strictEqual(g.getState().phase, 'event', 'briefing -> first crisis event')
assert.ok(g.getState().currentEventId, 'has an event id')

let midyearSeen = false
let safety = 0
while (g.getState().phase !== 'endgame' && safety < 60) {
  safety++
  const s = g.getState()
  if (s.phase === 'event') {
    s.chooseEvent(0)
  } else if (s.phase === 'crisisResult') {
    s.continueToPlan()
  } else if (s.phase === 'midYearEvent') {
    midyearSeen = true
    s.chooseEvent(0)
    assert.strictEqual(g.getState().phase, 'event', 'mid-year choice returns to event phase')
  } else if (s.phase === 'plan') {
    for (const p of s.projects) if (p.state === 'pending') g.getState().approveProject(p.id)
    s.endTurn()
  } else if (s.phase === 'recap') {
    s.nextYear()
  }
}

assert.strictEqual(g.getState().phase, 'endgame', 'reaches endgame')
assert.ok(g.getState().history.length >= 5, 'played most years')
console.log('flow smoke: PASS (midyear seen:', midyearSeen, ')')