import { useGame } from '../src/store/game.ts'

const g = useGame
g.getState().start()
let safety = 0
while (g.getState().phase !== 'endgame' && safety < 40) {
  safety++
  const s = g.getState()
  if (s.phase === 'event') {
    s.chooseEvent(1)
  } else if (s.phase === 'plan') {
    for (const d of ['education', 'police', 'health', 'housing', 'transport', 'sanitation']) {
      g.getState().setDeptAlloc(d as any, (s.deptAlloc as any)[d] - 4)
    }
    for (const p of s.projects) if (p.state === 'pending') g.getState().rejectProject(p.id)
    g.getState().setLever('property', 1.5)
    g.getState().setLever('income', 1.5)
    s.endTurn()
  } else if (s.phase === 'recap') {
    s.nextYear()
  }
}
const final = g.getState()
console.log('BAD MAYOR -> approval:', final.approval, 'debt:', final.debt, 'reserve:', final.cash)
console.log('avg issue severity:', Math.round(Object.values(final.issues).flat().reduce((a, i) => a + i.severity, 0) / Object.values(final.issues).flat().length))
