import { useGame } from '../store/game'
import { BASE_REVENUE, DEPARTMENTS } from '../data'
import { leverFactor, policyRevenue } from '../store/game'

const fmt = (v: number) => `$${v.toFixed(1)}B`

export function Header({ overlay }: { overlay?: boolean }) {
  const { currentYear, approval, debt, cash, levers, phase, history, deptAlloc, seed } = useGame()
  const baseRev = BASE_REVENUE[currentYear] ?? 0
  const revenue = baseRev * leverFactor(levers) + policyRevenue(levers)
  const deptSpend = DEPARTMENTS.reduce((a, d) => a + deptAlloc[d.id], 0)
  const title = phase === 'title' ? 'New York City' : `Fiscal Year ${currentYear}`

  return (
    <header
      className={
        overlay
          ? 'border-b border-line/60 bg-white/80 backdrop-blur'
          : 'border-b border-line bg-card'
      }
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-6 py-2.5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-mta">NYC Fiscal Simulator</p>
          <h1 className="text-lg font-bold text-ink">{title}</h1>
          {phase !== 'title' && (
            <p className="text-[11px] text-gray-500">
              Year {history.length} of 6 · {phase === 'event' || phase === 'midYearEvent' ? 'crisis briefing' : phase === 'recap' ? 'yearly report' : 'making decisions'}
            </p>
          )}
        </div>
        <div className="flex items-center gap-2.5 text-xs">
          <Stat label="Approval" value={`${approval}%`} tone={approval >= 50 ? 'good' : 'bad'} />
          <Stat label="Revenue" value={fmt(revenue)} />
          <Stat label="Debt" value={fmt(debt)} tone={debt > 60 ? 'bad' : 'ok'} />
          <Stat label="Cash" value={fmt(cash)} />
          {phase !== 'title' && (
            <span className="rounded bg-gray-100 px-1.5 py-0.5 font-mono text-[9px] text-gray-500">seed #{seed}</span>
          )}
          <div className="ml-2 rounded-md bg-ink px-3 py-1.5 text-xs font-semibold text-white">
            ${deptSpend.toFixed(1)}B allocated
          </div>
        </div>
      </div>
    </header>
  )
}

function Stat({ label, value, tone }: { label: string; value: string; tone?: 'good' | 'bad' | 'ok' }) {
  const color =
    tone === 'good' ? 'text-emerald-600' : tone === 'bad' ? 'text-red-600' : tone === 'ok' ? 'text-amber-600' : 'text-ink'
  return (
    <div className="text-right">
      <p className="text-[9px] font-medium uppercase tracking-wider text-gray-400">{label}</p>
      <p className={`font-mono font-semibold ${color}`}>{value}</p>
    </div>
  )
}
