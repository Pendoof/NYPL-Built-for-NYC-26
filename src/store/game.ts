import { create } from 'zustand'
import {
  BASE_REVENUE,
  BOROUGH_APPROVAL_INIT,
  BOROUGH_IDS,
  CONSTRUCTION_TRACKS,
  CRISIS_TEMPLATES,
  DEPARTMENTS,
  ISSUES_BY_BOROUGH,
  MID_YEAR_EVENTS,
  PROGRAM_TYPES,
  PROJECT_TEMPLATES,
  YEARS,
} from '../data'
import { rankAll, selectProjectPool } from '../preferences'
import type { PrefState } from '../preferences'
import { PROGRAM_MAX, operatingTotal, programDef } from '../programs'
import { BOROUGHS } from '../mapData'
import { createRng } from '../rng'
import type { Rng } from '../rng'
import type {
  BoroughId,
  CrisisResult,
  DeptId,
  EffectRange,
  Effects,
  EventDef,
  Issue,
  LeverState,
  Phase,
  ProgramDef,
  ProjectInstance,
  ProgramType,
  Recap,
  RunConfig,
  YearSnapshot,
} from '../types'

const clamp = (v: number, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, v))
const round1 = (v: number) => Math.round(v * 10) / 10

const clampEffect = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v))

function programApprovalBoost(d: ProgramDef, boroughIssues: Issue[]): number {
  const matched = boroughIssues
    .filter((i) => d.issueMatch.includes(i.id))
    .reduce((a, i) => a + Math.max(0, i.severity), 0)
  if (matched === 0) return 0
  return clamp(Math.round((matched * Math.abs(d.issueSeverityDelta)) / 22) / 10, 0, 5)
}

function resolveEffects(e: EffectRange, rng: Rng): Effects {
  const out: Effects = {}
  if (e.revenue) out.revenue = round1(clampEffect(rng.gauss(e.revenue[0], e.revenue[1]), e.revenue[0], e.revenue[1]))
  if (e.debt) out.debt = Math.round(clampEffect(rng.gauss(e.debt[0], e.debt[1]), e.debt[0], e.debt[1]))
  if (e.approval) out.approval = Math.round(clampEffect(rng.gauss(e.approval[0], e.approval[1]), e.approval[0], e.approval[1]))
  if (e.deptSat) {
    const sat: Partial<Record<DeptId, number>> = {}
    for (const [k, v] of Object.entries(e.deptSat)) {
      if (v) sat[k as DeptId] = Math.round(clampEffect(rng.gauss(v[0], v[1]), v[0], v[1]))
    }
    out.deptSat = sat
  }
  if (e.issueShift) {
    out.issueShift = e.issueShift.map((s) => ({
      issueId: s.issueId,
      delta: Math.round(clampEffect(rng.gauss(s.delta[0], s.delta[1]), s.delta[0], s.delta[1])),
    }))
  }
  return out
}

function resolveEvent(
  t: { id: string; title: string; blurb: (rng: { int: (min: number, max: number) => number }) => string; realContext?: string },
  rng: Rng,
  choices: { label: string; description: string; effects: EffectRange }[],
  year: number,
): EventDef {
  return {
    id: t.id,
    year,
    title: t.title,
    blurb: t.blurb(rng),
    realContext: t.realContext ?? '',
    choices: rng.pickN(choices, 3).map((c) => ({
      label: c.label,
      description: c.description,
      effects: resolveEffects(c.effects, rng),
    })),
  }
}

export function buildRunConfig(seed: number): RunConfig {
  const rng = createRng(seed)
  const issues = structuredClone(ISSUES_BY_BOROUGH) as Record<BoroughId, Issue[]>
  for (const list of Object.values(issues)) {
    const boroughOffset = rng.gauss(-3, 3)
    for (const issue of list) {
      issue.severity = clamp(Math.round(issue.severity + boroughOffset + rng.gauss(-2, 2)), 1, 100)
    }
  }
  const crises: EventDef[] = CRISIS_TEMPLATES.map((t) =>
    resolveEvent(t, rng, t.choices, t.year),
  )
  const midYearPool: EventDef[] = MID_YEAR_EVENTS.map((t) =>
    resolveEvent(t, rng, t.choices, 0),
  )
  const startingBoroughApproval = Object.fromEntries(
    BOROUGH_IDS.map((b) => [b, clamp(Math.round(BOROUGH_APPROVAL_INIT[b] + rng.gauss(-3, 3)), 1, 100)]),
  ) as Record<BoroughId, number>
  const startingSat = cityDeptSat(freshBoroughSat(seed))
  const prefState: PrefState = {
    issues,
    boroughApproval: startingBoroughApproval,
    deptSatisfaction: startingSat,
  }
  const templates = selectProjectPool(seed, PROJECT_TEMPLATES, prefState)
  const projects: ProjectInstance[] = templates.map((t) => {
    const cost = clamp(round1(rng.gauss(t.baseCost[0], t.baseCost[1])), t.baseCost[0], t.baseCost[1])
    const buildTurns = clamp(
      Math.round(rng.gauss(t.baseBuildTurns[0], t.baseBuildTurns[1])),
      t.baseBuildTurns[0],
      t.baseBuildTurns[1],
    )
    return {
      ...t,
      cost,
      buildTurns,
      state: 'pending',
      turnsWorked: 0,
      quality: 50,
      scaleLevel: 2,
      paused: false,
    }
  })
  return {
    seed,
    startingApproval: clamp(Math.round(rng.gauss(38, 46)), 20, 70),
    startingDebt: clamp(Math.round(rng.gauss(34, 46)), 0, 100),
    startingCash: clamp(Math.round(rng.gauss(0.5, 3.5)), 0, 20),
    startingBoroughApproval,
    issues,
    crises,
    midYearPool,
    projects,
  }
}

export const BUDGET_MAX = 50

function freshIssues(): Record<BoroughId, Issue[]> {
  return structuredClone(ISSUES_BY_BOROUGH) as Record<BoroughId, Issue[]>
}

function freshProjects(): ProjectInstance[] {
  return []
}

function freshPrograms(): Record<BoroughId, Record<ProgramType, number>> {
  return Object.fromEntries(
    BOROUGH_IDS.map((b) => [
      b,
      Object.fromEntries(PROGRAM_TYPES.map((t) => [t.id, 0])),
    ]),
  ) as Record<BoroughId, Record<ProgramType, number>>
}

function freshAlloc(): Record<DeptId, number> {
  return Object.fromEntries(DEPARTMENTS.map((d) => [d.id, d.baseline])) as Record<DeptId, number>
}

const SAT_BASE: Record<DeptId, number> = {
  education: 55,
  police: 65,
  health: 58,
  housing: 52,
  transport: 62,
  sanitation: 68,
}

function mulberry32(seed: number) {
  let a = seed >>> 0
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function freshBoroughSat(seed: number): Record<BoroughId, Record<DeptId, number>> {
  const rng = mulberry32(seed)
  return Object.fromEntries(
    BOROUGH_IDS.map((b) => [
      b,
      Object.fromEntries(
        DEPARTMENTS.map((d) => [d.id, clamp(SAT_BASE[d.id] + Math.round((rng() - 0.5) * 16))]),
      ),
    ]),
  ) as Record<BoroughId, Record<DeptId, number>>
}

function cityDeptSat(boroughSat: Record<BoroughId, Record<DeptId, number>>): Record<DeptId, number> {
  return Object.fromEntries(
    DEPARTMENTS.map((d) => [
      d.id,
      clamp(round1(BOROUGH_IDS.reduce((a, b) => a + boroughSat[b][d.id], 0) / BOROUGH_IDS.length)),
    ]),
  ) as Record<DeptId, number>
}

function freshBoroughApproval(): Record<BoroughId, number> {
  return { ...BOROUGH_APPROVAL_INIT }
}

const defaultLevers: LeverState = {
  property: 1,
  income: 1,
  sales: 1,
  rentStabilization: false,
  congestionPricing: false,
  cityEitc: false,
  vacancyTax: false,
}

export function leverFactor(levers: LeverState) {
  return 0.25 + 0.35 * levers.property + 0.25 * levers.income + 0.15 * levers.sales
}

export function policyRevenue(levers: LeverState): number {
  let r = 0
  if (levers.congestionPricing) r += 1.5
  if (levers.cityEitc) r -= 1.0
  if (levers.vacancyTax) r += 0.8
  return round1(r)
}

export function raisedTaxCount(levers: LeverState): number {
  return [levers.property, levers.income, levers.sales].filter((v) => v > 1.05).length
}

export function leverApprovalDeltas(levers: LeverState): Record<BoroughId, number> {
  const d: Record<BoroughId, number> = { manhattan: 0, brooklyn: 0, queens: 0, bronx: 0, statenisland: 0 }
  if (levers.property !== 1) {
    const p = levers.property > 1 ? -1 : 1
    d.manhattan += p * 3
    d.brooklyn += p * 4
    d.queens += p * 4
    d.bronx += p * 5
    d.statenisland += p * 6
  }
  if (levers.income !== 1) {
    const p = levers.income > 1 ? -1 : 1
    d.manhattan += p * 7
    d.brooklyn += p * 3
    d.queens += p * 3
    d.bronx += p * 2
    d.statenisland += p * 3
  }
  if (levers.sales !== 1) {
    const p = levers.sales > 1 ? -1 : 1
    d.manhattan += p * 2
    d.brooklyn += p * 5
    d.queens += p * 5
    d.bronx += p * 6
    d.statenisland += p * 4
  }
  if (levers.rentStabilization) {
    d.manhattan -= 2
    d.brooklyn += 1
    d.queens += 1
    d.bronx += 1
  }
  if (levers.congestionPricing) {
    d.manhattan += 1
    d.brooklyn -= 2
    d.queens -= 3
    d.bronx -= 3
    d.statenisland -= 5
  }
  if (levers.cityEitc) {
    d.manhattan += 1
    d.brooklyn += 3
    d.queens += 3
    d.bronx += 4
    d.statenisland += 2
  }
  if (levers.vacancyTax) {
    d.manhattan -= 3
    d.brooklyn += 1
    d.queens += 1
    d.bronx += 1
  }
  return d
}

export function commitmentCeiling(year: number, levers: LeverState): number {
  return round1(0.1 * ((BASE_REVENUE[year] ?? 0) * leverFactor(levers) + policyRevenue(levers)))
}

export function availableBudget(s: {
  currentYear: number
  levers: LeverState
  eventRevenue: number
  debt: number
}): number {
  const baseRev = BASE_REVENUE[s.currentYear] ?? 0
  const revenue = baseRev * leverFactor(s.levers) + s.eventRevenue + policyRevenue(s.levers)
  const fixed = round1(0.12 * baseRev + 0.05 * s.debt)
  return round1(revenue - fixed)
}

export function recurringCommitments(
  projects: ProjectInstance[],
  programs: Record<BoroughId, Record<ProgramType, number>>,
) {
  return pendingSpend(projects, programs)
}

export function pendingSpend(
  projects: ProjectInstance[],
  programs: Record<BoroughId, Record<ProgramType, number>>,
) {
  return round1(
    projects
      .filter((p) => (p.state === 'approved' || p.state === 'underConstruction') && !p.paused)
      .reduce((sum, p) => sum + p.cost / p.buildTurns, 0) + operatingTotal(programs),
  )
}

function payCash(s: { cash: number; debt: number }, amount: number) {
  let cash = round1(s.cash - amount)
  let debt = s.debt
  if (cash < 0) {
    debt = round1(debt + -cash)
    cash = 0
  }
  return { cash, debt }
}

function fmt(v: number) {
  const a = Math.abs(v)
  const s = v < 0 ? '-' : '+'
  return `${s}$${a.toFixed(1)}B`
}

function describeEffects(effects: Effects): string[] {
  const lines: string[] = []
  if (effects.approval) {
    lines.push(`Approval ${effects.approval > 0 ? '+' : ''}${effects.approval} points, citywide.`)
  }
  if (effects.debt) {
    lines.push(
      effects.debt > 0
        ? `Debt ${fmt(effects.debt)} — borrowing to cover this decision.`
        : `Debt ${fmt(effects.debt)} — you paid some of it down.`,
    )
  }
  if (effects.revenue) {
    lines.push(`Annual revenue ${fmt(effects.revenue)}.`)
  }
  if (effects.deptSat) {
    for (const [k, v] of Object.entries(effects.deptSat)) {
      const delta = v ?? 0
      if (delta === 0) continue
      const d = DEPARTMENTS.find((x) => x.id === k)
      if (d) lines.push(`${d.name} satisfaction ${delta > 0 ? '+' : ''}${delta} in every borough.`)
    }
  }
  if (effects.issueShift) {
    for (const shift of effects.issueShift) {
      const label =
        Object.values(ISSUES_BY_BOROUGH)
          .flat()
          .find((i) => i.id === shift.issueId)?.label ?? shift.issueId
      lines.push(
        `"${label}" severity ${shift.delta > 0 ? '+' : ''}${shift.delta} where it hits hardest.`,
      )
    }
  }
  return lines
}

interface GameStore {
  phase: Phase
  currentYear: number
  currentEventId: string | null
  currentEventKind: 'crisis' | 'midyear'
  seed: number
  runConfig: RunConfig | null
  rng: Rng | null
  approval: number
  debt: number
  cash: number
  eventRevenue: number
  deptAlloc: Record<DeptId, number>
  deptSatisfaction: Record<DeptId, number>
  boroughApproval: Record<BoroughId, number>
  boroughSat: Record<BoroughId, Record<DeptId, number>>
  issues: Record<BoroughId, Issue[]>
  projects: ProjectInstance[]
  levers: LeverState
  history: YearSnapshot[]
  recap: Recap | null
  lastDecision: CrisisResult | null
  programs: Record<BoroughId, Record<ProgramType, number>>
  builtThisYear: { borough: BoroughId; type: ProgramType }[]
  approvedThisYear: string[]
  lastYearRank: Record<string, number>
  planAdviceIds: string[]

  start: (seed?: number) => void
  continueFromBriefing: () => void
  chooseEvent: (choiceIdx: number) => void
  continueToPlan: () => void
  setDeptAlloc: (id: DeptId, value: number) => void
  setLever: (key: keyof LeverState, value: number | boolean) => void
  approveProject: (id: string) => void
  rejectProject: (id: string) => void
  buildProgram: (borough: BoroughId, type: ProgramType) => void
  revokeProgram: (borough: BoroughId, type: ProgramType) => void
  scaleProject: (id: string, level: number) => void
  pauseProject: (id: string) => void
  resumeProject: (id: string) => void
  expandScope: (id: string) => void
  cutScope: (id: string) => void
  fastTrack: (id: string) => void
  endTurn: () => void
  nextYear: () => void
  restart: () => void
}

const DEFAULT_SEED = 2020

function createInitialState(seed: number) {
  const boroughSat = freshBoroughSat(seed)
  return {
    seed,
    phase: 'title' as Phase,
    currentYear: 2020,
    currentEventId: null as string | null,
    currentEventKind: 'crisis' as 'crisis' | 'midyear',
    runConfig: null as RunConfig | null,
    rng: null as Rng | null,
    approval: 55,
    debt: 40,
    cash: 0,
    eventRevenue: 0,
    deptAlloc: freshAlloc(),
    deptSatisfaction: cityDeptSat(boroughSat),
    boroughApproval: freshBoroughApproval(),
    boroughSat,
    issues: freshIssues(),
    projects: freshProjects(),
    levers: defaultLevers,
    history: [] as YearSnapshot[],
    recap: null as Recap | null,
    lastDecision: null as CrisisResult | null,
    programs: freshPrograms(),
    builtThisYear: [] as { borough: BoroughId; type: ProgramType }[],
    approvedThisYear: [] as string[],
    lastYearRank: {} as Record<string, number>,
    planAdviceIds: [] as string[],
  }
}

function applyEffects(effects: Effects, s: {
  approval: number
  debt: number
  eventRevenue: number
  deptSatisfaction: Record<DeptId, number>
  boroughApproval: Record<BoroughId, number>
  boroughSat: Record<BoroughId, Record<DeptId, number>>
  issues: Record<BoroughId, Issue[]>
}) {
  if (effects.approval) {
    s.approval = clamp(s.approval + effects.approval)
    for (const b of BOROUGH_IDS) s.boroughApproval[b] = clamp(s.boroughApproval[b] + effects.approval)
  }
  if (effects.debt) s.debt = round1(Math.max(0, s.debt + effects.debt))
  if (effects.revenue) s.eventRevenue = round1(s.eventRevenue + effects.revenue)
  if (effects.deptSat) {
    for (const [k, v] of Object.entries(effects.deptSat)) {
      const delta = v ?? 0
      s.deptSatisfaction[k as DeptId] = clamp(s.deptSatisfaction[k as DeptId] + delta)
      for (const b of BOROUGH_IDS) s.boroughSat[b][k as DeptId] = clamp(s.boroughSat[b][k as DeptId] + delta)
    }
  }
  if (effects.issueShift) {
    for (const shift of effects.issueShift) {
      for (const issues of Object.values(s.issues)) {
        for (const issue of issues) {
          if (issue.id === shift.issueId) issue.severity = clamp(issue.severity + shift.delta)
        }
      }
    }
  }
}

export const useGame = create<GameStore>((set, get) => ({
  ...createInitialState(DEFAULT_SEED),

  start: (seed?: number) => {
    const s = seed ?? Math.floor(Math.random() * 1e9)
    const run = buildRunConfig(s)
    set({
      ...createInitialState(s),
      phase: 'briefing',
      currentYear: 2020,
      currentEventId: null,
      runConfig: run,
      rng: createRng(s),
      approval: run.startingApproval,
      debt: run.startingDebt,
      cash: run.startingCash,
      boroughApproval: run.startingBoroughApproval,
      issues: run.issues,
      projects: run.projects,
      history: [],
      recap: null,
      lastDecision: null,
    })
  },

  continueFromBriefing: () => {
    const { runConfig } = get()
    const first = runConfig?.crises.find((e) => e.year === 2020)
    set({
      phase: 'event',
      currentEventKind: 'crisis',
      currentEventId: first?.id ?? null,
    })
  },

  chooseEvent: (choiceIdx) => {
    const { currentEventId, currentEventKind, runConfig } = get()
    const pool = currentEventKind === 'midyear' ? runConfig?.midYearPool : runConfig?.crises
    const ev = pool?.find((e) => e.id === currentEventId)
    if (!ev) return set({ phase: 'plan' })
    const choice = ev.choices[choiceIdx]
    const s = get()
    applyEffects(choice.effects, {
      approval: s.approval,
      debt: s.debt,
      eventRevenue: s.eventRevenue,
      deptSatisfaction: s.deptSatisfaction,
      boroughApproval: s.boroughApproval,
      boroughSat: s.boroughSat,
      issues: s.issues,
    })
    const common = {
      approval: s.approval,
      debt: s.debt,
      eventRevenue: s.eventRevenue,
      deptSatisfaction: { ...s.deptSatisfaction },
      boroughApproval: { ...s.boroughApproval },
      boroughSat: structuredClone(s.boroughSat),
      issues: structuredClone(s.issues),
    }
    if (currentEventKind === 'midyear') {
      const nextYear = s.currentYear + 1
      const nextCrisis = runConfig?.crises.find((e) => e.year === nextYear)
      set({
        ...common,
        currentEventKind: 'crisis',
        currentEventId: nextCrisis?.id ?? null,
        phase: 'event',
      })
      return
    }
    set({
      ...common,
      lastDecision: {
        year: ev.year,
        title: ev.title,
        choiceLabel: choice.label,
        choiceDescription: choice.description,
        lines: describeEffects(choice.effects),
      },
      phase: 'crisisResult',
    })
  },

  continueToPlan: () => {
    const s = get()
    const recs = rankAll(s.projects, s.programs, {
      issues: s.issues,
      boroughApproval: s.boroughApproval,
      deptSatisfaction: s.deptSatisfaction,
    })
    set({ phase: 'plan', planAdviceIds: recs.slice(0, 3).map((r) => r.id) })
  },

  setDeptAlloc: (id, value) => {
    const s = get()
    const avail = availableBudget(s)
    const total = Object.values(s.deptAlloc).reduce((a, b) => a + b, 0)
    const maxAdd = Math.max(0, avail - total)
    const cap = Math.min(BUDGET_MAX, s.deptAlloc[id] + maxAdd)
    const v = Math.max(0, Math.min(value, cap))
    set((st) => ({ deptAlloc: { ...st.deptAlloc, [id]: round1(v) } }))
  },

  setLever: (key, value) => set((s) => ({ levers: { ...s.levers, [key]: value } })),

  approveProject: (id) => {
    const s = get()
    const p = s.projects.find((x) => x.id === id)
    if (!p || p.state !== 'pending') return
    if (pendingSpend(s.projects, s.programs) + p.cost / p.buildTurns > commitmentCeiling(s.currentYear, s.levers)) {
      return
    }
    set({
      projects: s.projects.map((x) => (x.id === id ? { ...x, state: 'approved' } : x)),
      approvedThisYear: [...s.approvedThisYear, id],
    })
  },

  rejectProject: (id) =>
    set((s) => ({
      projects: s.projects.map((p) => (p.id === id ? { ...p, state: 'rejected' } : p)),
    })),

  buildProgram: (borough, type) => {
    const s = get()
    const count = s.programs[borough][type]
    if (count >= PROGRAM_MAX) return
    const d = programDef(type)
    if (pendingSpend(s.projects, s.programs) + d.operatingPerYear > commitmentCeiling(s.currentYear, s.levers)) {
      return
    }
    const boost = programApprovalBoost(d, s.issues[borough])
    const { cash, debt } = payCash(s, d.unitCost)
    const issues = structuredClone(s.issues)
    const boroughSat = structuredClone(s.boroughSat)
    for (const issue of issues[borough]) {
      if (d.issueMatch.includes(issue.id)) {
        issue.severity = clamp(issue.severity + d.issueSeverityDelta)
      }
    }
    boroughSat[borough][d.dept] = clamp(round1(boroughSat[borough][d.dept] + d.deptSatDelta))
    const boroughApproval = {
      ...s.boroughApproval,
      [borough]: clamp(round1(s.boroughApproval[borough] + d.approvalDelta + boost)),
    }
    const approval = clamp(
      Math.round(BOROUGH_IDS.reduce((a, b) => a + boroughApproval[b], 0) / BOROUGH_IDS.length),
    )
    set({
      cash,
      debt,
      issues,
      boroughSat,
      boroughApproval,
      approval,
      programs: {
        ...s.programs,
        [borough]: { ...s.programs[borough], [type]: count + 1 },
      },
      builtThisYear: [...s.builtThisYear, { borough, type }],
    })
  },

  revokeProgram: (borough, type) => {
    const s = get()
    const count = s.programs[borough][type]
    if (count <= 0) return
    const d = programDef(type)
    const boost = programApprovalBoost(d, s.issues[borough])
    const { cash, debt } = payCash(s, -d.unitCost)
    const issues = structuredClone(s.issues)
    const boroughSat = structuredClone(s.boroughSat)
    for (const issue of issues[borough]) {
      if (d.issueMatch.includes(issue.id)) {
        issue.severity = clamp(issue.severity - d.issueSeverityDelta)
      }
    }
    boroughSat[borough][d.dept] = clamp(round1(boroughSat[borough][d.dept] - d.deptSatDelta))
    const boroughApproval = {
      ...s.boroughApproval,
      [borough]: clamp(round1(s.boroughApproval[borough] - d.approvalDelta - boost)),
    }
    const approval = clamp(
      Math.round(BOROUGH_IDS.reduce((a, b) => a + boroughApproval[b], 0) / BOROUGH_IDS.length),
    )
    set({
      cash,
      debt,
      issues,
      boroughSat,
      boroughApproval,
      approval,
      programs: {
        ...s.programs,
        [borough]: { ...s.programs[borough], [type]: count - 1 },
      },
    })
  },

  scaleProject: (id, level) => {
    const s = get()
    const p = s.projects.find((x) => x.id === id)
    if (!p || (p.state !== 'approved' && p.state !== 'underConstruction') || !p.controls.includes('scale')) return
    const mult = level === 1 ? 0.8 : level === 3 ? 1.3 : 1
    const mid = (p.baseCost[0] + p.baseCost[1]) / 2
    const newCost = round1(mid * mult)
    const turnDelta = level === 1 ? 1 : level === 3 ? -1 : 0
    const newTurns = Math.max(1, p.buildTurns + turnDelta)
    set({
      projects: s.projects.map((x) =>
        x.id === id ? { ...x, cost: newCost, buildTurns: newTurns, scaleLevel: level } : x,
      ),
    })
  },

  pauseProject: (id) =>
    set((s) => ({
      projects: s.projects.map((p) => (p.id === id ? { ...p, paused: true } : p)),
    })),

  resumeProject: (id) =>
    set((s) => ({
      projects: s.projects.map((p) => (p.id === id ? { ...p, paused: false } : p)),
    })),

  expandScope: (id) => {
    const s = get()
    const p = s.projects.find((x) => x.id === id)
    if (!p || !p.controls.includes('expand')) return
    const newCost = round1(p.cost * 1.25)
    set({
      projects: s.projects.map((x) =>
        x.id === id ? { ...x, cost: newCost, buildTurns: x.buildTurns + 1 } : x,
      ),
    })
  },

  cutScope: (id) => {
    const s = get()
    const p = s.projects.find((x) => x.id === id)
    if (!p || !p.controls.includes('cut')) return
    const newCost = round1(p.cost * 0.8)
    set({
      projects: s.projects.map((x) =>
        x.id === id ? { ...x, cost: newCost, buildTurns: Math.max(1, x.buildTurns - 1) } : x,
      ),
    })
  },

  fastTrack: (id) => {
    const s = get()
    const p = s.projects.find((x) => x.id === id)
    if (!p || !p.controls.includes('fastTrack')) return
    const newCost = round1(p.cost * 1.4)
    set({
      projects: s.projects.map((x) =>
        x.id === id ? { ...x, cost: newCost, buildTurns: Math.max(1, x.buildTurns - 1) } : x,
      ),
    })
  },

endTurn: () => {
    const s = get()
    const year = s.currentYear
    const baseRev = BASE_REVENUE[year]
    const revenue = round1(baseRev * leverFactor(s.levers) + s.eventRevenue + policyRevenue(s.levers))
    const available = availableBudget(s)
    const deptSpend = round1(Object.values(s.deptAlloc).reduce((a, b) => a + b, 0))
    const projectCost = pendingSpend(s.projects, s.programs)
    const spend = round1(deptSpend + projectCost)
    const balance = round1(available - spend)
    const lines: string[] = []

    let debt = s.debt
    let cash = s.cash
    if (balance >= 0) {
      cash = round1(cash + balance)
    } else {
      const covered = Math.min(cash, -balance)
      cash = round1(cash - covered)
      const short = round1(-balance - covered)
      if (covered > 0) lines.push(`Drew ${fmt(covered)} from cash to cover the gap.`)
      if (short > 0) {
        debt = round1(debt + short)
        lines.push(`Borrowed ${fmt(short)} to close the year.`)
      }
    }

    const boroughSat = structuredClone(s.boroughSat)
    for (const b of BOROUGH_IDS) {
      for (const d of DEPARTMENTS) {
        const ratio = s.deptAlloc[d.id] / d.baseline
        const target = clamp(60 + (ratio - 1) * 75)
        const moved = round1((target - boroughSat[b][d.id]) * 0.4)
        boroughSat[b][d.id] = clamp(round1(boroughSat[b][d.id] + moved))
      }
    }

    for (const d of DEPARTMENTS) {
      const pct = Math.round((s.deptAlloc[d.id] / d.baseline - 1) * 100)
      if (Math.abs(pct) >= 5) {
        const dir = pct > 0 ? 'increased' : 'cut'
        lines.push(
          `${d.short} funding ${dir} ${Math.abs(pct)}% vs baseline. ${
            pct > 0 ? 'Satisfaction creeping up.' : 'Service strain reported.'
          }`,
        )
      }
    }

    const issues = structuredClone(s.issues)

    for (const borough of BOROUGH_IDS) {
      for (const issue of issues[borough]) {
        const dept = DEPARTMENTS.find((d) => d.id === issue.dept)!
        const ratio = s.deptAlloc[issue.dept] / dept.baseline
        const delta = Math.round(-(ratio - 1) * 20)
        issue.severity = clamp(Math.round(issue.severity + delta))
      }
      for (const issue of issues[borough]) {
        if (issue.severity > 50) {
          boroughSat[borough][issue.dept] = clamp(
            round1(boroughSat[borough][issue.dept] - (issue.severity - 50) * 0.1),
          )
        }
      }
    }

    const completionBoosts: Partial<Record<BoroughId, number>> = {}
    const projects = s.projects.map((p) => {
      if (p.state !== 'approved' && p.state !== 'underConstruction') return p
      if (p.paused) {
        lines.push(`${p.name} paused — no progress this year.`)
        return { ...p, turnsWorked: p.turnsWorked }
      }
      const dept = DEPARTMENTS.find((d) => d.id === p.dept)!
      const ratio = s.deptAlloc[p.dept] / dept.baseline
      const track =
        ratio < 0.85
          ? CONSTRUCTION_TRACKS[p.category].underfunded
          : ratio > 1.05
            ? CONSTRUCTION_TRACKS[p.category].wellFunded
            : CONSTRUCTION_TRACKS[p.category].normal
      let quality = p.quality + track.qualityDelta
      if (track.overrunChance > 0 && s.rng && s.rng.chance(track.overrunChance)) {
        const overrun = round1(p.cost * 0.15)
        debt = round1(debt + overrun)
        quality -= 10
        lines.push(`${p.name} hit a cost overrun — added ${fmt(overrun)} to debt.`)
      }
      quality = clamp(quality)
      const turnsWorked = p.turnsWorked + 1
      if (turnsWorked >= p.buildTurns) {
        const qualityScale = quality / 100
        for (const borough of BOROUGH_IDS) {
          for (const issue of issues[borough]) {
            if (issue.id === p.issueBoost) {
              issue.severity = clamp(Math.round(issue.severity - 25 * qualityScale))
            }
          }
        }
        boroughSat[p.borough][p.dept] = clamp(
          round1(boroughSat[p.borough][p.dept] + 8 * qualityScale),
        )
        completionBoosts[p.borough] = (completionBoosts[p.borough] ?? 0) + clamp(round1((25 * qualityScale) / 5), 0, 6)
        const qualityWord = quality >= 75 ? 'at full quality' : quality >= 50 ? 'to spec' : 'below spec'
        lines.push(`${p.name} completed ${qualityWord} — ${p.benefit}`)
        return { ...p, turnsWorked, quality, state: 'completed' as const }
      }
      if (p.state === 'approved') lines.push(`Work began on ${p.name}.`)
      return { ...p, turnsWorked, quality, state: 'underConstruction' as const }
    })

    let globalDelta = balance > 0 ? 2 : balance < 0 ? -3 : 0
    const leverDeltas = leverApprovalDeltas(s.levers)
    const raised = raisedTaxCount(s.levers)
    const fatigue = raised >= 3 ? -5 : raised === 2 ? -2 : 0
    if (s.levers.property !== 1) {
      lines.push(
        s.levers.property > 1
          ? `Property tax raised — homeowners grumble, revenue up.`
          : `Property tax cut — popularity up, revenue down.`,
      )
    }
    if (s.levers.income !== 1) {
      lines.push(
        s.levers.income > 1
          ? `Income surcharge up — high earners grumble.`
          : `Income surcharge down — a small popularity boost.`,
      )
    }
    if (s.levers.sales !== 1) {
      lines.push(
        s.levers.sales > 1
          ? `Sales tax raised — regressive, low-income boroughs squeezed.`
          : `Sales tax cut — shoppers cheer, revenue thinner.`,
      )
    }
    if (s.levers.rentStabilization) {
      lines.push(`Rent stabilization expanded — tenants relieved, landlords frustrated.`)
    }
    if (s.levers.congestionPricing) {
      lines.push(`Congestion pricing in effect — tolls fund transit, outer-borough commuters fume.`)
    }
    if (s.levers.cityEitc) {
      lines.push(`City EITC expanded — working families get money back.`)
    }
    if (s.levers.vacancyTax) {
      lines.push(`Commercial vacancy tax — empty storefronts cost landlords now.`)
    }
    if (fatigue < 0) {
      lines.push(`Voters feel overtaxed — stacking ${raised} tax hikes is hurting you.`)
    }

    if (s.levers.congestionPricing) {
      for (const borough of BOROUGH_IDS) {
        for (const issue of issues[borough]) {
          if (issue.id === 'mh-transit' || issue.id === 'bk-transit' || issue.id === 'qn-transit') {
            issue.severity = clamp(Math.round(issue.severity - 8))
          }
        }
      }
      for (const b of BOROUGH_IDS) boroughSat[b].transport = clamp(round1(boroughSat[b].transport + 2))
    }
    if (s.levers.cityEitc) {
      for (const borough of BOROUGH_IDS) {
        for (const issue of issues[borough]) {
          if (issue.id === 'mh-homeless' || issue.id === 'bx-housing' || issue.id === 'qn-housing') {
            issue.severity = clamp(Math.round(issue.severity - 6))
          }
        }
      }
      for (const b of BOROUGH_IDS) boroughSat[b].housing = clamp(round1(boroughSat[b].housing + 2))
    }
    if (s.levers.vacancyTax) {
      for (const borough of BOROUGH_IDS) {
        for (const issue of issues[borough]) {
          if (issue.id === 'qn-housing' || issue.id === 'bx-housing') {
            issue.severity = clamp(Math.round(issue.severity - 4))
          }
        }
      }
    }

    const boroughApproval = { ...s.boroughApproval }
    const lastYear = s.history[s.history.length - 1]
    for (const b of BOROUGH_IDS) {
      const avgIssue = issues[b].reduce((a, i) => a + i.severity, 0) / issues[b].length
      const health = 100 - avgIssue
      let healthPrev: number
      if (lastYear) {
        healthPrev = lastYear.boroughHealth[b]
      } else {
        const startIssues = s.runConfig?.issues[b] ?? ISSUES_BY_BOROUGH[b]
        healthPrev = 100 - startIssues.reduce((a, i) => a + i.severity, 0) / startIssues.length
      }
      const healthDelta = health - healthPrev
      const boost = completionBoosts[b] ?? 0
      const leverHit = leverDeltas[b] ?? 0
      const delta = round1(globalDelta + fatigue + leverHit + healthDelta * 0.3 + (health - 50) * 0.1 + boost)
      boroughApproval[b] = clamp(round1(boroughApproval[b] + delta))
    }
    if (cash > 30) {
      lines.push(`Cash reserves are $${cash.toFixed(1)}B and climbing — new projects or programs could put it to work.`)
    }
    const approval = clamp(
      Math.round(BOROUGH_IDS.reduce((a, b) => a + boroughApproval[b], 0) / BOROUGH_IDS.length),
    )

    const deptSat = Object.fromEntries(
      DEPARTMENTS.map((d) => [
        d.id,
        clamp(round1(BOROUGH_IDS.reduce((a, b) => a + boroughSat[b][d.id], 0) / BOROUGH_IDS.length)),
      ]),
    ) as Record<DeptId, number>

    const allIssues = Object.values(issues).flat()

    const worst = allIssues.reduce((a, b) => (b.severity > a.severity ? b : a))
    const worstBorough = (Object.entries(issues) as [BoroughId, Issue[]][]).find(([, list]) =>
      list.some((i) => i.id === worst.id),
    )![0]

    const balanceLine =
      balance >= 0
        ? `You closed the year with a ${fmt(balance)} surplus.`
        : `You closed the year with a ${fmt(balance)} deficit — borrowed to cover it.`
    lines.unshift(balanceLine)
    lines.push(
      `Worst trouble spot: ${worst.label} in ${worstBorough} (severity ${worst.severity}/100).`,
    )

    const recommendations = rankAll(projects, s.programs, {
      issues,
      boroughApproval,
      deptSatisfaction: deptSat,
    })
    const lastYearRank: Record<string, number> = {}
    recommendations.forEach((r, i) => {
      lastYearRank[r.id] = i
    })
    const topId = recommendations[0]?.id ?? ''
    const followed =
      s.planAdviceIds.some((id) => s.approvedThisYear.includes(id)) ||
      s.planAdviceIds.some((id) => s.builtThisYear.some((x) => `pgm:${x.borough}:${x.type}` === id))
    const advice = { topId, followed }

    const feedback = buildFeedback(deptSat, issues, approval, s.approval, s.deptSatisfaction, {
      levers: s.levers,
      builtThisYear: s.builtThisYear,
      advice,
      programs: s.programs,
      projects,
    })

    const snapshot: YearSnapshot = {
      year,
      approval,
      debt,
      balance,
      revenue,
      spending: spend,
      deptAlloc: { ...s.deptAlloc },
      deptSat,
      boroughApproval: { ...boroughApproval },
      boroughHealth: Object.fromEntries(
        BOROUGH_IDS.map((b) => [
          b,
          round1(100 - issues[b].reduce((a, i) => a + i.severity, 0) / issues[b].length),
        ]),
      ) as Record<BoroughId, number>,
    }

    set({
      approval,
      debt,
      cash,
      deptSatisfaction: deptSat,
      boroughSat,
      boroughApproval,
      issues,
      projects,
      history: [...s.history, snapshot],
      recap: {
        year,
        balance,
        lines,
        feedback,
        nextPreview: `Next year's starting conditions: base revenue ${fmt(BASE_REVENUE[year + 1])}, debt at ${fmt(debt)}, cash at ${fmt(cash)}.`,
      },
      phase: 'recap',
      lastYearRank,
      builtThisYear: [],
      approvedThisYear: [],
    })
  },

  nextYear: () => {
    const s = get()
    const next = s.currentYear + 1
    if (next > YEARS[YEARS.length - 1]) {
      set({ phase: 'endgame' })
      return
    }
    const rng = createRng(s.seed + next * 7919)
    set({ currentYear: next, eventRevenue: 0 })
    if (rng.chance(0.35) && s.runConfig) {
      const mid = rng.pick(s.runConfig.midYearPool)
      set({
        currentEventKind: 'midyear',
        currentEventId: mid.id,
        phase: 'midYearEvent',
      })
    } else {
      const crisis = s.runConfig?.crises.find((e) => e.year === next)
      set({
        currentEventKind: 'crisis',
        currentEventId: crisis?.id ?? null,
        phase: 'event',
      })
    }
  },

  restart: () => set(createInitialState(Math.floor(Math.random() * 1e9))),
}))

function buildFeedback(
  deptSat: Record<DeptId, number>,
  issues: Record<BoroughId, Issue[]>,
  approval: number,
  prevApproval: number,
  prevSat: Record<DeptId, number>,
  extra: {
    levers: LeverState
    builtThisYear: { borough: BoroughId; type: ProgramType }[]
    advice: { topId: string; followed: boolean }
    programs: Record<BoroughId, Record<ProgramType, number>>
    projects: ProjectInstance[]
  },
) {
  const quotes: { quote: string; speaker: string }[] = []
  const allIssues = Object.values(issues).flat()
  const worst = allIssues.reduce((a, b) => (b.severity > a.severity ? b : a))
  const worstBorough = (Object.entries(issues) as [BoroughId, Issue[]][]).find(([, list]) =>
    list.some((i) => i.id === worst.id),
  )![0]
  const boroughName = (b: BoroughId) => BOROUGHS.find((x) => x.id === b)?.name ?? b

  const invest = boroughInvestment(extra.programs, extra.projects)
  const ranked = BOROUGH_IDS.map((b) => ({ b, score: invest[b] })).sort((a, b) => b.score - a.score)
  const top = ranked[0]
  const second = ranked[1]
  if (top.score >= 4 && top.score - second.score >= 3) {
    const ignored = ranked[ranked.length - 1].b
    quotes.push({
      quote: `Every new program and project seems to land in ${boroughName(top.b)}. ${boroughName(ignored)} keeps getting skipped — we pay the same taxes.`,
      speaker: `Community board chair, ${boroughName(ignored)}`,
    })
  }

  if (extra.levers.property !== 1) {
    quotes.push({
      quote:
        extra.levers.property > 1
          ? 'Property tax up — homeowners grumble, but the budget breathes.'
          : 'Property tax cut — homeowners happy, revenue thinner.',
      speaker: 'Homeowner on Staten Island',
    })
  }
  if (extra.levers.income !== 1) {
    quotes.push({
      quote:
        extra.levers.income > 1
          ? 'Income surcharge up — high earners are eyeing the suburbs.'
          : 'Income surcharge down — a modest popularity bump.',
      speaker: 'Tech worker in Brooklyn',
    })
  }
  if (extra.levers.rentStabilization) {
    quotes.push({
      quote: 'Rent stabilization expansion — landlords are furious, tenants feel safer.',
      speaker: 'Renter in the Bronx',
    })
  }
  if (extra.builtThisYear.length > 0) {
    const last = extra.builtThisYear[extra.builtThisYear.length - 1]
    const d = programDef(last.type)
    quotes.push({
      quote: `The new ${d.name} program in ${last.borough} is already paying off.`,
      speaker: 'Community organizer',
    })
  }
  if (extra.advice.topId) {
    if (extra.advice.followed) {
      quotes.push({
        quote: 'You listened to the preference analysis — residents noticed.',
        speaker: 'City Hall reporter',
      })
    } else if (worst.severity > 70) {
      quotes.push({
        quote: `The analysis flagged the city’s worst issue all year. You didn’t touch it.`,
        speaker: 'Civic data analyst',
      })
    }
  }

  if (worst.severity > 70) {
    quotes.push({
      quote: `The ${worst.label.toLowerCase()} situation is out of control in ${worstBorough}. Do something.`,
      speaker: 'Local reporter',
    })
  }

  const satDeltas = DEPARTMENTS.map((d) => ({
    d,
    delta: deptSat[d.id] - prevSat[d.id],
  })).sort((a, b) => a.delta - b.delta)
  const worstDept = satDeltas[0]
  const bestDept = satDeltas[satDeltas.length - 1]

  if (worstDept.delta < -5) {
    quotes.push({
      quote: `Services under ${worstDept.d.short} are noticeably worse than last year. People are talking.`,
      speaker: 'Community board member',
    })
  }
  if (bestDept.delta > 5) {
    quotes.push({
      quote: `The ${bestDept.d.name} department is really stepping up. Noticed and appreciated.`,
      speaker: 'Retired teacher',
    })
  }

  if (approval >= prevApproval + 8) {
    quotes.push({ quote: 'Finally, a year we can feel good about.', speaker: 'Small business owner' })
  } else if (approval <= prevApproval - 8) {
    quotes.push({ quote: "This administration doesn't have a plan. Just give us relief.", speaker: 'Renter in the Bronx' })
  } else if (approval > 65) {
    quotes.push({ quote: 'Not perfect, but heading the right way.', speaker: 'Train conductor' })
  } else if (approval < 35) {
    quotes.push({ quote: 'Between taxes and cuts, people are squeezed.', speaker: 'Homeowner on Staten Island' })
  }

  if (quotes.length === 0) {
    quotes.push({ quote: 'A steady year. No disasters, no breakthroughs.', speaker: 'City Hall reporter' })
  }

  return quotes.slice(0, 5)
}

function boroughInvestment(
  programs: Record<BoroughId, Record<ProgramType, number>>,
  projects: ProjectInstance[],
): Record<BoroughId, number> {
  const out = Object.fromEntries(BOROUGH_IDS.map((b) => [b, 0])) as Record<BoroughId, number>
  for (const b of BOROUGH_IDS) {
    for (const t of PROGRAM_TYPES) out[b] += programs[b][t.id]
    for (const p of projects) {
      if (p.borough === b && (p.state === 'approved' || p.state === 'underConstruction' || p.state === 'completed')) {
        out[b] += 2
      }
    }
  }
  return out
}
