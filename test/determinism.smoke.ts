import assert from 'node:assert'
import { useGame } from '../src/store/game.ts'

function playOut(seed: number) {
  const g = useGame
  g.getState().start(seed)
  let safety = 0
  while (g.getState().phase !== 'endgame' && safety < 60) {
    safety++
    const s = g.getState()
    if (s.phase === 'briefing') s.continueFromBriefing()
    else if (s.phase === 'event') s.chooseEvent(0)
    else if (s.phase === 'midYearEvent') s.chooseEvent(0)
    else if (s.phase === 'crisisResult') s.continueToPlan()
    else if (s.phase === 'plan') {
      for (const p of s.projects) if (p.state === 'pending') g.getState().approveProject(p.id)
      g.getState().fastTrack(s.projects.find((p) => p.state === 'approved')?.id ?? '')
      g.getState().endTurn()
    } else if (s.phase === 'recap') s.nextYear()
  }
  const f = g.getState()
  return JSON.stringify({
    years: f.history.map((h) => [h.year, h.approval, h.debt, h.balance]),
    approval: f.approval,
    debt: f.debt,
    issues: Object.values(f.issues).flat().map((i) => i.severity),
    projects: f.projects.map((p) => [p.state, p.quality, p.turnsWorked]),
  })
}

const a = playOut(31415)
const b = playOut(31415)
assert.strictEqual(a, b, 'same seed, identical full run')
assert.notStrictEqual(playOut(27182), a, 'different seed, different run')

console.log('determinism smoke: PASS')