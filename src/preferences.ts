import { BOROUGH_IDS, PROGRAM_TYPES } from './data'
import { PROGRAM_MAX } from './programs'
import { createRng } from './rng'
import type {
  BoroughId,
  DeptId,
  Issue,
  ProjectInstance,
  ProjectTemplate,
  ProgramType,
  Recommendation,
} from './types'

export interface PrefState {
  issues: Record<BoroughId, Issue[]>
  boroughApproval: Record<BoroughId, number>
  deptSatisfaction: Record<DeptId, number>
}

interface Scorable {
  dept: DeptId
  borough: BoroughId
  issueMatch: string[]
}

export function preferenceScore(item: Scorable, state: PrefState): number {
  const issueNeed = (state.issues[item.borough] ?? [])
    .filter((i) => item.issueMatch.length === 0 || item.issueMatch.includes(i.id))
    .reduce((a, i) => Math.max(a, i.severity), 0)
  const approvalGap = Math.max(0, 70 - state.boroughApproval[item.borough])
  const satGap = Math.max(0, 65 - state.deptSatisfaction[item.dept])
  const raw = issueNeed * 0.6 + approvalGap * 0.25 + satGap * 0.15
  return Math.round((raw + (issueNeed === 0 ? 0.5 : 0)) * 10) / 10
}

function reasonFor(item: Scorable, state: PrefState): string {
  const matched = (state.issues[item.borough] ?? []).filter((i) => item.issueMatch.includes(i.id))
  const top = matched.slice().sort((x, y) => y.severity - x.severity)[0]
  if (top && top.severity >= 55) return `${top.label} severe in ${item.borough}`
  if (state.boroughApproval[item.borough] < 55) return `${item.borough} approval low — residents want visible fixes`
  return `${item.borough} services could improve`
}

export function rankAll(
  projects: ProjectInstance[],
  programs: Record<BoroughId, Record<ProgramType, number>>,
  state: PrefState,
): Recommendation[] {
  const out: Recommendation[] = []
  for (const p of projects) {
    if (p.state === 'rejected' || p.state === 'completed') continue
    const item: Scorable = { dept: p.dept, borough: p.borough, issueMatch: [p.issueBoost] }
    out.push({
      id: p.id,
      kind: 'project',
      name: p.name,
      borough: p.borough,
      dept: p.dept,
      score: preferenceScore(item, state),
      reason: reasonFor(item, state),
    })
  }
  for (const borough of BOROUGH_IDS) {
    for (const t of PROGRAM_TYPES) {
      if (programs[borough][t.id] >= PROGRAM_MAX) continue
      const item: Scorable = { dept: t.dept, borough, issueMatch: t.issueMatch }
      out.push({
        id: `pgm:${borough}:${t.id}`,
        kind: 'program',
        name: t.name,
        borough,
        dept: t.dept,
        score: preferenceScore(item, state),
        reason: reasonFor(item, state),
      })
    }
  }
  return out.sort((x, y) => y.score - x.score)
}

export function selectProjectPool(
  seed: number,
  templates: ProjectTemplate[],
  state: PrefState,
): ProjectTemplate[] {
  const rng = createRng(seed)
  const count = rng.int(5, 7)
  const scored = templates.map((t) => ({
    t,
    score: preferenceScore({ dept: t.dept, borough: t.borough, issueMatch: [t.issueBoost] }, state),
  }))
  const pool = [...scored]
  const picked: ProjectTemplate[] = []
  for (let i = 0; i < count && pool.length > 0; i++) {
    const total = pool.reduce((a, x) => a + x.score, 0)
    if (total <= 0) {
      picked.push(pool.shift()!.t)
      continue
    }
    let r = rng.next() * total
    let idx = 0
    for (let j = 0; j < pool.length; j++) {
      r -= pool[j].score
      if (r <= 0) {
        idx = j
        break
      }
    }
    picked.push(pool[idx].t)
    pool.splice(idx, 1)
  }
  return picked
}