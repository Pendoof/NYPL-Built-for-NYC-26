export type DeptId =
  | 'education'
  | 'police'
  | 'health'
  | 'housing'
  | 'transport'
  | 'sanitation'

export type BoroughId =
  | 'manhattan'
  | 'brooklyn'
  | 'queens'
  | 'bronx'
  | 'statenisland'

export type ProjectState = 'pending' | 'approved' | 'underConstruction' | 'completed' | 'rejected'

export type Phase = 'title' | 'briefing' | 'event' | 'crisisResult' | 'plan' | 'midYearEvent' | 'recap' | 'endgame'

export interface Issue {
  id: string
  label: string
  dept: DeptId
  severity: number
  description: string
}

export interface DeptDef {
  id: DeptId
  name: string
  short: string
  description: string
  why: string
  baseline: number
  min: number
  max: number
  realShare2025: number
  realContext: string
}

export interface ProjectDef {
  id: string
  name: string
  borough: BoroughId
  dept: DeptId
  cost: number
  buildTurns: number
  description: string
  benefit: string
  issueBoost: string
}



export interface LeverState {
  property: number
  income: number
  sales: number
  rentStabilization: boolean
  congestionPricing: boolean
  cityEitc: boolean
  vacancyTax: boolean
}

export interface EventChoice {
  label: string
  description: string
  effects: Effects
}

export interface Effects {
  revenue?: number
  debt?: number
  approval?: number
  deptSat?: Partial<Record<DeptId, number>>
  issueShift?: { issueId: string; delta: number }[]
}

export interface EventDef {
  id: string
  year: number
  title: string
  blurb: string
  realContext: string
  choices: EventChoice[]
}

export interface YearSnapshot {
  year: number
  approval: number
  debt: number
  balance: number
  revenue: number
  spending: number
  deptAlloc: Record<DeptId, number>
  deptSat: Record<DeptId, number>
  boroughApproval: Record<BoroughId, number>
  boroughHealth: Record<BoroughId, number>
}

export interface CrisisResult {
  year: number
  title: string
  choiceLabel: string
  choiceDescription: string
  lines: string[]
}

export interface FeedbackLine {
  quote: string
  speaker: string
}

export interface Recap {
  year: number
  balance: number
  lines: string[]
  feedback: FeedbackLine[]
  nextPreview: string
}

export interface BorMapDef {
  id: BoroughId
  name: string
  path: string
  labelX: number
  labelY: number
}

export type CategoryId =
  | 'schools'
  | 'subways'
  | 'housing'
  | 'parks'
  | 'hospitals'
  | 'publicSafety'

export type ProjectControl = 'scale' | 'phase' | 'pause' | 'expand' | 'cut' | 'fastTrack'

export interface Category {
  id: CategoryId
  name: string
  dept: DeptId
  blurb: string
}

export interface SubwayMetrics {
  ridership: number
  reliabilityTarget: number
  stations: number
}

export interface ProjectTemplate {
  id: string
  category: CategoryId
  name: string
  borough: BoroughId
  description: string
  benefit: string
  dept: DeptId
  baseCost: [number, number]
  baseBuildTurns: [number, number]
  controls: ProjectControl[]
  issueBoost: string
  subwayMetrics?: SubwayMetrics
}

export interface ProjectInstance extends ProjectTemplate {
  state: ProjectState
  turnsWorked: number
  cost: number
  buildTurns: number
  quality: number
  scaleLevel: number
  paused: boolean
}

export interface EffectRange {
  revenue?: [number, number]
  debt?: [number, number]
  approval?: [number, number]
  deptSat?: Partial<Record<DeptId, [number, number]>>
  issueShift?: { issueId: string; delta: [number, number] }[]
}

export interface CrisisChoicePool {
  label: string
  description: string
  effects: EffectRange
}

export interface CrisisTemplate {
  id: string
  year: number
  title: string
  blurb: (rng: { int: (min: number, max: number) => number }) => string
  realContext: string
  choices: CrisisChoicePool[]
}

export interface MidYearEventDef {
  id: string
  title: string
  blurb: (rng: { int: (min: number, max: number) => number }) => string
  realContext?: string
  choices: CrisisChoicePool[]
}

export interface ConstructionTrack {
  progress: number
  overrunChance: number
  qualityDelta: number
}

export interface ConstructionTracks {
  underfunded: ConstructionTrack
  normal: ConstructionTrack
  wellFunded: ConstructionTrack
}

export interface RunConfig {
  seed: number
  startingApproval: number
  startingDebt: number
  startingCash: number
  startingBoroughApproval: Record<BoroughId, number>
  issues: Record<BoroughId, Issue[]>
  crises: EventDef[]
  midYearPool: EventDef[]
  projects: ProjectInstance[]
}

export type ProgramType = 'schools' | 'hospitals' | 'transit' | 'water' | 'housing' | 'safety'

export interface ProgramDef {
  id: ProgramType
  dept: DeptId
  name: string
  unitCost: number
  operatingPerYear: number
  approvalDelta: number
  deptSatDelta: number
  issueSeverityDelta: number
  issueMatch: string[]
  blurb: string
}

export interface Recommendation {
  id: string
  kind: 'project' | 'program'
  name: string
  borough: BoroughId
  dept: DeptId
  score: number
  reason: string
}
