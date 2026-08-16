import { DEPARTMENTS, BASE_REVENUE } from '../data'
import { BUDGET_MAX, leverFactor, pendingSpend, policyRevenue, useGame } from '../store/game'
import { InfoTip } from './InfoTip'

const fmt = (v: number) => `$${v.toFixed(1)}B`

export function BudgetAllocation() {
  const { currentYear, deptAlloc, setDeptAlloc, levers, eventRevenue, debt, projects, programs, cash } = useGame()
  const baseRev = BASE_REVENUE[currentYear] ?? 0
  const revenue = baseRev * leverFactor(levers) + eventRevenue + policyRevenue(levers)
  const fixed = 0.12 * baseRev + 0.05 * debt
  const available = revenue - fixed
  const projectCost = pendingSpend(projects, programs)
  const total = Object.values(deptAlloc).reduce((a, b) => a + b, 0)
  const balance = available - total - projectCost

  return (
    <div>
      <div className="mb-2 grid grid-cols-2 gap-1.5 text-sm sm:grid-cols-3">
        <Stat label="Revenue" value={fmt(revenue)} />
        <Stat label="Fixed" value={fmt(fixed)} />
        <Stat label="Available" value={fmt(available)} />
        <Stat label="Projects+Programs" value={fmt(projectCost)} />
        <Stat label="Forecast" value={fmt(balance)} tone={balance >= 0 ? 'good' : 'bad'} />
        <Stat label="Cash" value={fmt(cash)} />
      </div>

      <div className="space-y-1.5">
        {total >= available && (
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-2 text-[10px] text-amber-800">
            At the budget cap — every dollar you raise in one department must come out of another. You
            can't spend more than the city takes in.
          </div>
        )}
        {DEPARTMENTS.map((d) => {
          const value = deptAlloc[d.id]
          const pct = Math.round(((value - d.baseline) / d.baseline) * 100)
          return (
            <div key={d.id} className="rounded-xl border border-line bg-card p-2.5">
              <div className="flex items-center gap-2">
                <span className="rounded bg-gray-100 px-1.5 py-0.5 text-[9px] font-mono text-gray-600">{d.short}</span>
                <h3 className="text-sm font-bold leading-tight text-ink">{d.name}</h3>
                <InfoTip title={d.name}>
                  {d.description} {d.why} Baseline funding is {fmt(d.baseline)}. Every slider shares
                  the same $0–{fmt(BUDGET_MAX)} scale, so bars are comparable across departments.
                </InfoTip>
                <div className="ml-auto w-16 shrink-0 text-right">
                  <p className="font-mono text-sm font-bold text-ink">{fmt(value)}</p>
                  <p
                    className={`text-[9px] font-semibold ${
                      pct === 0 ? 'text-gray-400' : pct > 0 ? 'text-emerald-600' : 'text-red-600'
                    }`}
                  >
                    {pct === 0 ? 'baseline' : `${pct > 0 ? '+' : ''}${pct}%`}
                  </p>
                </div>
              </div>
              <div className="mt-1.5 flex items-center gap-2">
                <span className="shrink-0 text-[9px] text-gray-400">$0</span>
                <input
                  type="range"
                  aria-label={d.name}
                  min={0}
                  max={BUDGET_MAX}
                  step={0.5}
                  value={value}
                  onChange={(e) => setDeptAlloc(d.id, Number(e.target.value))}
                  className="min-w-0 flex-1 accent-dept"
                />
                <span className="shrink-0 text-[9px] text-gray-400">{fmt(BUDGET_MAX)}</span>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

function Stat({ label, value, tone }: { label: string; value: string; tone?: 'good' | 'bad' }) {
  return (
    <div className="rounded-lg border border-line bg-card px-2 py-1.5">
      <p className="text-[9px] font-medium uppercase tracking-wider text-gray-400">{label}</p>
      <p className={`font-mono text-sm font-bold ${tone === 'good' ? 'text-emerald-600' : tone === 'bad' ? 'text-red-600' : 'text-ink'}`}>
        {value}
      </p>
    </div>
  )
}