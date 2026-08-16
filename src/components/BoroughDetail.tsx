import { DEPARTMENTS } from '../data'
import { useGame } from '../store/game'
import type { BoroughId } from '../types'

function severityColor(s: number) {
  if (s < 40) return '#16a34a'
  if (s < 65) return '#ca8a04'
  return '#dc2626'
}

function goodColor(v: number) {
  if (v >= 65) return '#16a34a'
  if (v >= 40) return '#ca8a04'
  return '#dc2626'
}

export function BoroughDetail({ borough, onClose }: { borough: BoroughId; onClose: () => void }) {
  const { boroughApproval, boroughSat, issues, deptAlloc } = useGame()
  const list = issues[borough]
  const avg = list.reduce((a, i) => a + i.severity, 0) / list.length
  const health = Math.round(100 - avg)
  const sat = boroughSat[borough]

  return (
    <div>
      <div className="flex items-start justify-between">
        <div>
          <h3 className="text-sm font-bold uppercase tracking-wide text-gray-500">{borough}</h3>
          <p className="text-xl font-bold text-ink">Health {health}/100</p>
        </div>
        <p className="font-mono text-lg font-bold" style={{ color: goodColor(boroughApproval[borough]) }}>
          {Math.round(boroughApproval[borough])}% approval
        </p>
      </div>

      <div className="mt-3 space-y-1.5">
        {DEPARTMENTS.map((d) => (
          <div key={d.id} className="flex items-center gap-2">
            <span className="w-16 shrink-0 text-[10px] font-semibold text-gray-500">{d.short}</span>
            <div className="h-1.5 flex-1 overflow-hidden rounded bg-gray-200">
              <div
                className="h-full rounded"
                style={{ width: `${sat[d.id]}%`, background: goodColor(sat[d.id]) }}
              />
            </div>
            <span className="w-8 shrink-0 text-right font-mono text-[10px]" style={{ color: goodColor(sat[d.id]) }}>
              {Math.round(sat[d.id])}
            </span>
          </div>
        ))}
      </div>

      <ul className="mt-3 space-y-3">
        {list.map((issue) => {
          const dept = DEPARTMENTS.find((d) => d.id === issue.dept)!
          return (
            <li key={issue.id}>
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-ink">{issue.label}</span>
                <span className="font-mono text-xs" style={{ color: severityColor(issue.severity) }}>
                  {issue.severity}/100
                </span>
              </div>
              <p className="mt-0.5 text-xs text-gray-500">{issue.description}</p>
              <div className="mt-1 flex items-center gap-2">
                <div className="h-1.5 flex-1 overflow-hidden rounded bg-gray-200">
                  <div
                    className="h-full rounded"
                    style={{ width: `${issue.severity}%`, background: severityColor(issue.severity) }}
                  />
                </div>
                <span className="text-[10px] text-gray-500">
                  {dept.short} ${deptAlloc[dept.id].toFixed(1)}B
                </span>
              </div>
            </li>
          )
        })}
      </ul>

      <button
        onClick={onClose}
        className="mt-3 w-full rounded-lg border border-line py-1.5 text-xs font-semibold text-gray-600 hover:bg-gray-50"
      >
        Close
      </button>
    </div>
  )
}