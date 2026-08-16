import { PROGRAM_TYPES } from './data'
import type { BoroughId, ProgramDef, ProgramType } from './types'

export const PROGRAM_MAX = 3

export function programDef(type: ProgramType): ProgramDef {
  const d = PROGRAM_TYPES.find((p) => p.id === type)
  if (!d) throw new Error('unknown program type: ' + type)
  return d
}

export function programEffects(type: ProgramType) {
  const d = programDef(type)
  return { approval: d.approvalDelta, deptSat: d.deptSatDelta, issue: d.issueSeverityDelta }
}

export function programUnitCost(type: ProgramType): number {
  return programDef(type).unitCost
}

export function programOperating(type: ProgramType): number {
  return programDef(type).operatingPerYear
}

export function operatingTotal(programs: Record<BoroughId, Record<ProgramType, number>>): number {
  let total = 0
  for (const b of Object.keys(programs) as BoroughId[]) {
    for (const t of PROGRAM_TYPES) {
      total += programs[b][t.id] * t.operatingPerYear
    }
  }
  return Math.round(total * 10) / 10
}

export function programPreview(type: ProgramType): string {
  const d = programDef(type)
  const sat = d.deptSatDelta >= 0 ? '+' + d.deptSatDelta : '' + d.deptSatDelta
  const app = d.approvalDelta >= 0 ? '+' + d.approvalDelta : '' + d.approvalDelta
  return `${sat} ${d.dept} · ${app} approval · -$${d.unitCost.toFixed(1)}B`
}