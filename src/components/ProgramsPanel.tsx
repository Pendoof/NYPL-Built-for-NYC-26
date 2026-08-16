import { useState } from 'react'
import { DEPARTMENTS, PROGRAM_TYPES } from '../data'
import { BOROUGHS } from '../mapData'
import { commitmentCeiling, pendingSpend, useGame } from '../store/game'
import { PROGRAM_MAX, operatingTotal, programDef, programPreview } from '../programs'
import { InfoTip } from './InfoTip'
import type { BoroughId, ProgramType } from '../types'

const fmt = (v: number) => `$${v.toFixed(1)}B`

type Drafts = Record<BoroughId, Partial<Record<ProgramType, number>>>

const emptyDrafts = (): Drafts => Object.fromEntries(BOROUGHS.map((b) => [b.id, {}])) as Drafts

function worstBorough(): BoroughId {
  const { issues } = useGame.getState()
  let best: BoroughId = 'manhattan'
  let bestAvg = -1
  for (const b of BOROUGHS) {
    const list = issues[b.id]
    const avg = list.reduce((a, i) => a + i.severity, 0) / list.length
    if (avg > bestAvg) {
      bestAvg = avg
      best = b.id
    }
  }
  return best
}

interface Result {
  borough: BoroughId
  lines: string[]
}

function stagedList(draft: Partial<Record<ProgramType, number>>) {
  return PROGRAM_TYPES.filter((t) => (draft[t.id] ?? 0) > 0).map((t) => ({
    type: t.id,
    name: t.name,
    n: draft[t.id] ?? 0,
  }))
}

function draftOpTotal(draft: Partial<Record<ProgramType, number>>) {
  return PROGRAM_TYPES.reduce((a, t) => a + programDef(t.id).operatingPerYear * (draft[t.id] ?? 0), 0)
}

export function ProgramsPanel() {
  const { programs, issues, projects, buildProgram, cash, currentYear, levers } = useGame()
  const [borough, setBorough] = useState<BoroughId>(worstBorough)
  const [drafts, setDrafts] = useState<Drafts>(emptyDrafts)
  const [result, setResult] = useState<Result | null>(null)

  const issuesHere = issues[borough]
  const opTotal = operatingTotal(programs)
  const activeSpend = pendingSpend(projects, programs)
  const ceiling = commitmentCeiling(currentYear, levers)
  const draft = drafts[borough]

  const stage = (type: ProgramType, delta: number) => {
    setDrafts((prev) => {
      const cur = prev[borough][type] ?? 0
      const next = cur + delta
      if (next < 0) return prev
      if (delta > 0 && programs[borough][type] + next > PROGRAM_MAX) return prev
      if (delta > 0 && activeSpend + draftOpTotal({ ...prev[borough], [type]: next }) > ceiling) return prev
      return { ...prev, [borough]: { ...prev[borough], [type]: next } }
    })
    setResult(null)
  }

  const clearDraft = () => setDrafts((prev) => ({ ...prev, [borough]: {} }))

  const confirm = () => {
    const pendingTypes = stagedList(draft)
    if (pendingTypes.length === 0) return
    const before = useGame.getState()
    const beforeIssues = new Map(before.issues[borough].map((i) => [i.id, i.severity] as const))
    const cashBefore = before.cash
    const opBefore = operatingTotal(before.programs)

    for (const p of pendingTypes) {
      for (let i = 0; i < p.n; i++) buildProgram(borough, p.type)
    }

    const after = useGame.getState()
    const cashDelta = after.cash - cashBefore
    const opDelta = operatingTotal(after.programs) - opBefore

    const deptDeltas = new Map<string, number>()
    const issueDelta = new Set<string>()
    for (const p of pendingTypes) {
      const d = programDef(p.type)
      deptDeltas.set(d.dept, (deptDeltas.get(d.dept) ?? 0) + d.deptSatDelta * p.n)
      for (const id of d.issueMatch) issueDelta.add(id)
    }

    const lines: string[] = [`Spent ${fmt(Math.abs(cashDelta))} from cash`]
    if (opDelta !== 0) lines.push(`Added ${fmt(opDelta)}/yr to the operating budget`)
    for (const [deptId, dd] of deptDeltas) {
      if (dd === 0) continue
      const dept = DEPARTMENTS.find((x) => x.id === deptId)
      lines.push(`${dept?.name ?? deptId} satisfaction ${dd > 0 ? '+' : '−'}${Math.abs(dd)}`)
    }
    for (const i of after.issues[borough]) {
      const was = beforeIssues.get(i.id)
      if (was === undefined || !issueDelta.has(i.id)) continue
      lines.push(`${i.label}: ${was} → ${i.severity}`)
    }

    setResult({ borough, lines })
    clearDraft()
  }

  const draftList = stagedList(draft)
  const draftCount = draftList.reduce((a, p) => a + p.n, 0)
  const draftCash = draftList.reduce((a, p) => a + programDef(p.type).unitCost * p.n, 0)
  const draftOp = draftList.reduce((a, p) => a + programDef(p.type).operatingPerYear * p.n, 0)
  const draftSummary = draftList.map((p) => `+${p.n} ${p.name}`).join(' · ')

  return (
    <div>
      <div className="mb-2 rounded-xl border border-line bg-card p-2.5">
        <p className="text-[11px] text-gray-600">
          Ongoing programs are recurring investments. Stage all your builds in one borough, then
          confirm once to apply them together. Confirmed programs stay — you can only add more later.
        </p>
        <div className="mt-1.5 flex flex-wrap gap-1">
          {BOROUGHS.map((b) => (
            <button
              key={b.id}
              onClick={() => setBorough(b.id)}
              className={`rounded-md px-2 py-0.5 text-[10px] font-semibold ${
                borough === b.id ? 'bg-dept text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {b.name}
            </button>
          ))}
        </div>
      </div>

      <div className="mb-2 grid grid-cols-2 gap-1.5 text-sm">
        <div className="rounded-lg border border-line bg-card px-2 py-1.5">
          <p className="text-[9px] font-medium uppercase tracking-wider text-gray-400">Programs citywide</p>
          <p className="font-mono text-sm font-bold text-ink">{fmt(opTotal)}/yr operating</p>
        </div>
        <div className="rounded-lg border border-line bg-card px-2 py-1.5">
          <p className="text-[9px] font-medium uppercase tracking-wider text-gray-400">Cash on hand</p>
          <p className="font-mono text-sm font-bold text-ink">{fmt(cash)}</p>
        </div>
      </div>

      <div className="mb-2 rounded-lg border border-line bg-card p-2">
        <div className="flex items-center justify-between">
          <p className="text-[9px] font-medium uppercase tracking-wider text-gray-400">Recurring commitments</p>
          <p className="font-mono text-[11px] font-bold text-ink">
            ${activeSpend.toFixed(1)}B / ${ceiling.toFixed(1)}B
          </p>
        </div>
        <div className="mt-1 h-1.5 w-full overflow-hidden rounded bg-gray-200">
          <div
            className={`h-full rounded ${activeSpend + draftOp > ceiling * 0.8 ? 'bg-red-500' : 'bg-dept'}`}
            style={{ width: `${Math.min(100, ((activeSpend + draftOp) / ceiling) * 100)}%` }}
          />
        </div>
        <p className="mt-1 text-[9px] text-gray-500">
          Programs + active projects count against the city's recurring-commitment ceiling (10% of
          revenue). You can't buy everything.
        </p>
      </div>

      {draftCount > 0 && (
        <div className="mb-2 rounded-xl border border-dept bg-teal-50 p-2.5">
          <p className="text-xs font-bold text-ink">
            Pending in {borough}: {draftCount} {draftCount === 1 ? 'program' : 'programs'}
          </p>
          <p className="mt-0.5 text-[10px] text-gray-600">
            {draftSummary} · will spend {fmt(draftCash)} and add {fmt(draftOp)}/yr
          </p>
          <div className="mt-1.5 flex gap-1.5">
            <button
              onClick={confirm}
              className="flex-1 rounded-md bg-dept px-2 py-1 text-xs font-semibold text-white hover:bg-teal-800"
            >
              Confirm — {fmt(draftCash)} now
            </button>
            <button
              onClick={clearDraft}
              className="flex-1 rounded-md border border-gray-300 px-2 py-1 text-xs font-semibold text-gray-600 hover:bg-gray-50"
            >
              Clear
            </button>
          </div>
        </div>
      )}

      {result && result.borough === borough && (
        <div className="mb-2 rounded-xl border border-emerald-200 bg-emerald-50 p-2.5 text-[11px] text-emerald-900">
          <p className="font-bold">All programs confirmed in {borough}</p>
          <ul className="mt-1 space-y-0.5">
            {result.lines.map((l, i) => (
              <li key={i}>▸ {l}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="space-y-1.5">
        {PROGRAM_TYPES.map((t) => {
          const count = programs[borough][t.id]
          const d = programDef(t.id)
          const matched = issuesHere.filter((i) => d.issueMatch.includes(i.id))
          const staged = draft[t.id] ?? 0
          const maxed = count + staged >= PROGRAM_MAX
          const canUnstage = staged > 0
          const atCeiling = activeSpend + draftOp + d.operatingPerYear > ceiling

          return (
            <div key={t.id} className="rounded-xl border border-line bg-card p-2.5">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="text-sm font-bold text-ink">
                    {t.name}
                    <span className="ml-1.5 rounded bg-gray-100 px-1.5 py-0.5 text-[9px] font-mono text-gray-600">
                      {count}/{PROGRAM_MAX}
                    </span>
                    {staged > 0 && (
                      <span className="ml-1 rounded bg-teal-100 px-1.5 py-0.5 text-[9px] font-mono text-teal-700">
                        +{staged} staged
                      </span>
                    )}
                  </h3>
                  <p className="mt-0.5 text-[11px] text-gray-500">{t.blurb}</p>
                </div>
                <InfoTip title={t.name}>
                  One-time capital outlay {fmt(d.unitCost)} from cash · adds {fmt(d.operatingPerYear)}/yr
                  to the budget · +{d.deptSatDelta} {d.dept} satisfaction where built · cuts matched
                  issue severity by {Math.abs(d.issueSeverityDelta)}.
                </InfoTip>
              </div>

              {matched.length > 0 && (
                <ul className="mt-1 space-y-0.5">
                  {matched.map((i) => (
                    <li key={i.id} className="flex items-center justify-between text-[10px]">
                      <span className="text-gray-600">{i.label}</span>
                      <span className={`font-mono font-semibold ${i.severity >= 65 ? 'text-red-600' : i.severity >= 40 ? 'text-amber-600' : 'text-emerald-600'}`}>
                        {i.severity}/100
                      </span>
                    </li>
                  ))}
                </ul>
              )}

              <div className="mt-1.5 flex items-center justify-between gap-2">
                <span className="rounded-md bg-paper px-2 py-1 font-mono text-[10px] text-gray-600">
                  {programPreview(t.id)}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => stage(t.id, -1)}
                    disabled={!canUnstage}
                    aria-label={`Unstage ${t.name} in ${borough}`}
                    className="flex h-6 w-6 items-center justify-center rounded-md border border-red-200 text-sm font-bold text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:border-gray-200 disabled:text-gray-300"
                  >
                    −
                  </button>
                  <span className="w-4 text-center font-mono text-xs font-bold text-ink">{count + staged}</span>
                  <button
                    onClick={() => stage(t.id, 1)}
                    disabled={maxed || atCeiling}
                    aria-label={`Build ${t.name} in ${borough}`}
                    title={atCeiling ? 'At the recurring-commitment limit' : undefined}
                    className="flex h-6 w-6 items-center justify-center rounded-md bg-dept text-sm font-bold text-white hover:bg-teal-800 disabled:cursor-not-allowed disabled:bg-gray-300 disabled:text-gray-500"
                  >
                    +
                  </button>
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
