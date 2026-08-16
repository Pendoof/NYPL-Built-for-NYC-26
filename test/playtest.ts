import { useGame } from '../src/store/game.ts'

type Strategy = 'balanced' | 'austerity' | 'spender' | 'builder' | 'random'

function play(seed: number, strat: Strategy) {
  const g = useGame
  g.getState().start(seed)
  let safety = 0

  g.getState().continueFromBriefing()
  while (g.getState().phase !== 'endgame' && safety < 80) {
    safety++
    const s = g.getState()
    if (s.phase === 'event') {
      const ev = (s.currentEventKind === 'midyear' ? s.runConfig?.midYearPool : s.runConfig?.crises)?.find(
        (e) => e.id === s.currentEventId,
      )
      let idx = 0
      if (ev && strat !== 'random') {
        // pick choice that improves debt most, then approval, then revenue
        const scored = ev.choices
          .map((c, i) => ({ i, debt: c.effects.debt?.[0] ?? 0, approval: c.effects.approval?.[0] ?? 0, revenue: c.effects.revenue?.[0] ?? 0 }))
          .sort((a, b) => (a.debt - b.debt) || (b.approval - a.approval) || (b.revenue - a.revenue))
        idx = scored[0].i
      }
      s.chooseEvent(idx)
    } else if (s.phase === 'crisisResult') {
      s.continueToPlan()
    } else if (s.phase === 'midYearEvent') {
      s.chooseEvent(0)
    } else if (s.phase === 'plan') {
      const st = g.getState()
      // dept alloc: try to stay near baseline, shift toward worst dept
      const worstDept = Object.entries(st.issues)
        .flatMap(([_b, list]) => list.map((i) => ({ dept: i.dept, sev: i.severity })))
        .sort((a, b) => b.sev - a.sev)[0]?.dept
      const baseline = { education: 34, police: 12.5, health: 15, housing: 5.5, transport: 10, sanitation: 3 }
      for (const d of Object.keys(baseline) as (keyof typeof baseline)[]) {
        const target = d === worstDept ? baseline[d] * 1.15 : baseline[d] * (strat === 'austerity' ? 0.9 : 1)
        g.getState().setDeptAlloc(d, Math.round(target * 2) / 2)
      }
      if (strat === 'spender' || strat === 'builder') {
        for (const p of st.projects) {
          if (p.state === 'pending' && g.getState().cash >= p.cost) g.getState().approveProject(p.id)
        }
      } else {
        // approve only affordable projects
        for (const p of st.projects) {
          if (p.state === 'pending') {
            if (g.getState().cash >= p.cost) g.getState().approveProject(p.id)
            else g.getState().rejectProject(p.id)
          }
        }
      }
      // spend surplus on ongoing programs
      const st2 = g.getState()
      const pgm = { schools: 'education', hospitals: 'health', transit: 'transport', water: 'sanitation', housing: 'housing', safety: 'police' } as const
      const opBudget = 12
      let spent = 0
      for (const b of ['bronx', 'queens', 'brooklyn', 'manhattan', 'statenisland'] as const) {
        for (const [type, dept] of Object.entries(pgm) as [keyof typeof pgm, string][]) {
          if (spent >= opBudget) break
          if (st2.programs[b][type] >= 3) continue
          const issueOk = st2.issues[b].some((i) => i.dept === dept && i.severity > 40)
          if (!issueOk) continue
          g.getState().buildProgram(b, type)
          spent += 1.1
        }
      }
      g.getState().endTurn()
    } else if (s.phase === 'recap') {
      s.nextYear()
    }
  }

  const end = g.getState()
  const history = end.history
  const avgIssue = Math.round(Object.values(end.issues).flat().reduce((a, i) => a + i.severity, 0) / 15)
  const completed = end.projects.filter((p) => p.state === 'completed').length
  const rejected = end.projects.filter((p) => p.state === 'rejected').length
  const pendingAtEnd = end.projects.filter((p) => p.state === 'pending').length

  return {
    seed,
    strat,
    finalApproval: end.approval,
    finalDebt: end.debt,
    finalCash: end.cash,
    avgIssue,
    completed,
    rejected,
    pendingAtEnd,
    maxDebt: Math.max(...history.map((h) => h.debt)),
    minApproval: Math.min(...history.map((h) => h.approval)),
    totalDeficits: history.filter((h) => h.balance < 0).length,
    worstBalance: Math.min(...history.map((h) => h.balance)),
    projectCosts: end.projects.map((p) => p.cost),
  }
}

const seeds = [2020, 7, 1234, 4242, 999]
for (const strat of ['balanced', 'austerity', 'spender', 'builder'] as Strategy[]) {
  for (const seed of seeds) {
    const r = play(seed, strat)
    console.log(
      `${strat.padEnd(9)} seed=${String(seed).padEnd(5)} approval=${r.finalApproval} debt=${r.finalDebt} cash=${r.finalCash} avgIssue=${r.avgIssue} done=${r.completed} rej=${r.rejected} pend=${r.pendingAtEnd} maxDebt=${r.maxDebt} minApp=${r.minApproval} deficits=${r.totalDeficits} worstBal=${r.worstBalance}`,
    )
  }
}
