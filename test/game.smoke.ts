import { useGame } from '../src/store/game.ts'

const g = useGame
g.getState().start(77)
let safety = 0
while (g.getState().phase !== 'endgame' && safety < 40) {
  safety++
  const s = g.getState()
  if (s.phase === 'briefing') {
    s.continueFromBriefing()
  } else if (s.phase === 'event') {
    s.chooseEvent(0)
  } else if (s.phase === 'midYearEvent') {
    console.log('== mid-year event == ' + s.currentEventId)
    s.chooseEvent(0)
  } else if (s.phase === 'crisisResult') {
    s.continueToPlan()
  } else if (s.phase === 'plan') {
    for (const p of s.projects) if (p.state === 'pending') g.getState().approveProject(p.id)
    if (s.currentYear === 2020) {
      const types = ['schools', 'hospitals', 'transit', 'water', 'housing', 'safety'] as const
      ;(Object.keys(s.programs) as (keyof typeof s.programs)[]).forEach((b, i) => {
        g.getState().buildProgram(b, types[i % types.length])
      })
    }
    s.endTurn()
  } else if (s.phase === 'recap') {
    console.log(`== ${s.recap!.year} == approval=${s.approval} debt=${s.debt} cash=${s.cash}`)
    for (const l of s.recap!.lines) console.log('  ' + l)
    for (const f of s.recap!.feedback) console.log('  quote: ' + f.quote)
    s.nextYear()
  }
}
const final = g.getState()
const progCounts = Object.values(final.programs).flatMap((m) => Object.values(m)).reduce((a, b) => a + b, 0)
console.log('program counts:', progCounts)
if (Number.isNaN(final.debt) || Number.isNaN(final.approval)) {
  throw new Error('NaN leaked into game state')
}
console.log('final phase:', final.phase)
console.log('history years:', final.history.map((h) => h.year).join(','))
console.log('approval:', final.approval, 'debt:', final.debt)
const all = Object.values(final.issues).flat()
console.log('avg issue severity:', Math.round(all.reduce((a, i) => a + i.severity, 0) / all.length))
console.log('completed projects:', final.projects.filter((p) => p.state === 'completed').map((p) => p.id).join(',') || 'none')
