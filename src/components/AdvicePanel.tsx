import { useState } from 'react'
import { rankAll } from '../preferences'
import { useGame } from '../store/game'

export function AdvicePanel() {
  const { projects, programs, issues, boroughApproval, deptSatisfaction, lastYearRank } = useGame()
  const [open, setOpen] = useState(true)
  const top = rankAll(projects, programs, { issues, boroughApproval, deptSatisfaction }).slice(0, 3)
  if (top.length === 0) return null

  return (
    <div className="mb-3 rounded-xl border border-mta/40 bg-white/95 p-3 shadow">
      <button
        onClick={() => setOpen(!open)}
        className="flex w-full items-center justify-between text-left"
      >
        <span className="text-xs font-bold uppercase tracking-widest text-mta">
          Resident preference analysis
        </span>
        <span className="text-xs text-gray-400">{open ? '−' : '+'}</span>
      </button>
      {open && (
        <ul className="mt-2 space-y-1.5">
          {top.map((r) => {
            const prev = lastYearRank[r.id]
            const trend =
              prev === undefined ? 'new' : prev === 0 ? 'top' : prev > 0 ? 'rising' : 'cooling'
            return (
              <li key={r.id} className="rounded-lg bg-paper px-2.5 py-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-ink">
                    {r.kind === 'program' ? `${r.name} in ${r.borough}` : r.name}
                  </span>
                  <span className="font-mono text-xs text-gray-500">{r.score.toFixed(1)}</span>
                </div>
                <p className="text-xs text-gray-500">{r.reason}</p>
                <p className="text-[10px] font-medium uppercase tracking-wide text-gray-400">{trend}</p>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
