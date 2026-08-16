import { BOROUGH_IDS, DEPARTMENTS } from '../data'
import { useGame } from '../store/game'
import { goodColor } from './colors'
import type { BoroughId } from '../types'

export function CityOverview() {
  const { approval, deptSatisfaction, issues } = useGame()

  const boroughHealth = (b: BoroughId) => {
    const list = issues[b]
    const avg = list.reduce((a, i) => a + i.severity, 0) / list.length
    return Math.round(100 - avg)
  }
  const health = Math.round(
    BOROUGH_IDS.reduce((a, b) => a + boroughHealth(b), 0) / BOROUGH_IDS.length,
  )

  return (
    <div>
      <div className="flex items-start justify-between">
        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500">Citywide</h3>
          <p className="text-xl font-bold text-ink">Health {health}/100</p>
        </div>
        <p className="font-mono text-lg font-bold" style={{ color: goodColor(approval) }}>
          {approval}% approval
        </p>
      </div>
      <div className="mt-2 space-y-1">
        {DEPARTMENTS.map((d) => (
          <div key={d.id} className="flex items-center gap-2">
            <span className="w-10 shrink-0 text-[9px] font-semibold text-gray-500">{d.short}</span>
            <div className="h-1.5 flex-1 overflow-hidden rounded bg-gray-200">
              <div
                className="h-full rounded"
                style={{ width: `${deptSatisfaction[d.id]}%`, background: goodColor(deptSatisfaction[d.id]) }}
              />
            </div>
            <span
              className="w-7 shrink-0 text-right font-mono text-[10px]"
              style={{ color: goodColor(deptSatisfaction[d.id]) }}
            >
              {Math.round(deptSatisfaction[d.id])}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}