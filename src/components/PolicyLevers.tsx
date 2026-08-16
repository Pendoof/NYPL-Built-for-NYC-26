import { BASE_REVENUE, LEVER_INFO } from '../data'
import { leverFactor, policyRevenue, raisedTaxCount, useGame } from '../store/game'
import { InfoTip } from './InfoTip'

const fmt = (v: number) => `$${v.toFixed(1)}B`
const fmtSigned = (v: number) => `${v >= 0 ? '+' : '−'}${fmt(Math.abs(v))}`

export function PolicyLevers() {
  const { currentYear, levers, setLever } = useGame()
  const baseRev = BASE_REVENUE[currentYear] ?? 0

  const propertyDelta = baseRev * 0.35 * (levers.property - 1)
  const incomeDelta = baseRev * 0.25 * (levers.income - 1)
  const salesDelta = baseRev * 0.15 * (levers.sales - 1)
  const polRev = policyRevenue(levers)
  const revenue = baseRev * leverFactor(levers) + polRev
  const raised = raisedTaxCount(levers)
  const overtaxed = raised >= 2

  return (
    <div>
      <div className="mb-4 rounded-xl border border-line bg-card p-4 text-sm">
        <div className="flex justify-between">
          <span className="text-gray-500">Projected revenue with current levers</span>
          <span className="font-mono font-bold text-ink">{fmt(revenue)}</span>
        </div>
        <p className="mt-1 text-xs text-gray-500">
          Base {fmt(baseRev)} · property ~35% of revenue, income ~25%, sales ~15%.
          {polRev !== 0 && <> Policy effect {fmtSigned(polRev)}.</>}
        </p>
        {overtaxed && (
          <p className="mt-2 rounded-lg border border-amber-200 bg-amber-50 p-2 text-[11px] text-amber-800">
            You're raising {raised} taxes at once. Voters get fatigued — approval takes an extra hit
            the more taxes you stack.
          </p>
        )}
      </div>

      <div className="space-y-4">
        <LeverSlider
          label={LEVER_INFO.property.label}
          why={LEVER_INFO.property.why}
          impact={LEVER_INFO.property.impact}
          value={levers.property}
          min={0.5}
          max={1.5}
          step={0.05}
          display={`${Math.round(levers.property * 100)}% of base`}
          revDelta={propertyDelta !== 0 ? `Revenue vs base: ${fmtSigned(propertyDelta)}.` : undefined}
          tone={levers.property > 1 ? 'bad' : levers.property < 1 ? 'good' : undefined}
          ariaLabel="Property tax rate"
          onChange={(v) => setLever('property', v)}
        />
        <LeverSlider
          label={LEVER_INFO.income.label}
          why={LEVER_INFO.income.why}
          impact={LEVER_INFO.income.impact}
          value={levers.income}
          min={0.5}
          max={1.5}
          step={0.05}
          display={`${Math.round(levers.income * 100)}% of base`}
          revDelta={incomeDelta !== 0 ? `Revenue vs base: ${fmtSigned(incomeDelta)}.` : undefined}
          tone={levers.income > 1 ? 'bad' : levers.income < 1 ? 'good' : undefined}
          ariaLabel="Income tax surcharge"
          onChange={(v) => setLever('income', v)}
        />
        <LeverSlider
          label={LEVER_INFO.sales.label}
          why={LEVER_INFO.sales.why}
          impact={LEVER_INFO.sales.impact}
          value={levers.sales}
          min={0.5}
          max={1.5}
          step={0.05}
          display={`${Math.round(levers.sales * 100)}% of base`}
          revDelta={salesDelta !== 0 ? `Revenue vs base: ${fmtSigned(salesDelta)}.` : undefined}
          tone={levers.sales > 1 ? 'bad' : levers.sales < 1 ? 'good' : undefined}
          ariaLabel="Sales tax"
          onChange={(v) => setLever('sales', v)}
        />
        <ToggleLever
          label={LEVER_INFO.rentStabilization.label}
          why={LEVER_INFO.rentStabilization.why}
          impact={LEVER_INFO.rentStabilization.impact}
          on={levers.rentStabilization}
          onChange={(v) => setLever('rentStabilization', v)}
        />
        <ToggleLever
          label={LEVER_INFO.congestionPricing.label}
          why={LEVER_INFO.congestionPricing.why}
          impact={LEVER_INFO.congestionPricing.impact}
          revEffect={levers.congestionPricing ? '+$1.5B/yr' : undefined}
          on={levers.congestionPricing}
          onChange={(v) => setLever('congestionPricing', v)}
        />
        <ToggleLever
          label={LEVER_INFO.cityEitc.label}
          why={LEVER_INFO.cityEitc.why}
          impact={LEVER_INFO.cityEitc.impact}
          revEffect={levers.cityEitc ? '−$1.0B/yr' : undefined}
          on={levers.cityEitc}
          onChange={(v) => setLever('cityEitc', v)}
        />
        <ToggleLever
          label={LEVER_INFO.vacancyTax.label}
          why={LEVER_INFO.vacancyTax.why}
          impact={LEVER_INFO.vacancyTax.impact}
          revEffect={levers.vacancyTax ? '+$0.8B/yr' : undefined}
          on={levers.vacancyTax}
          onChange={(v) => setLever('vacancyTax', v)}
        />
      </div>
    </div>
  )
}

function LeverSlider({
  label,
  why,
  impact,
  value,
  min,
  max,
  step,
  display,
  revDelta,
  tone,
  ariaLabel,
  onChange,
}: {
  label: string
  why: string
  impact?: string
  value: number
  min: number
  max: number
  step: number
  display: string
  revDelta?: string
  tone?: 'good' | 'bad'
  ariaLabel: string
  onChange: (v: number) => void
}) {
  return (
    <div className="rounded-xl border border-line bg-card p-3">
      <div className="flex items-center justify-between">
        <h3 className="flex items-center gap-1.5 text-sm font-bold text-ink">
          {label}
          <InfoTip title={label}>{why}</InfoTip>
        </h3>
        <p className={`font-mono text-base font-bold ${tone === 'good' ? 'text-emerald-600' : tone === 'bad' ? 'text-red-600' : 'text-ink'}`}>
          {display}
        </p>
      </div>
      <div className="mt-1 flex items-center gap-3">
        <span className="text-[9px] text-gray-400">cut</span>
        <input
          type="range"
          aria-label={ariaLabel}
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => onChange(Number(e.target.value))}
          className="flex-1 accent-dept"
        />
        <span className="text-[9px] text-gray-400">raise</span>
      </div>
      <p className="mt-1 text-[10px] text-gray-500">
        {revDelta ?? 'At base rate — no change in revenue.'}
      </p>
      {impact && <p className="text-[10px] text-gray-400">{impact}</p>}
    </div>
  )
}

function ToggleLever({
  label,
  why,
  impact,
  revEffect,
  on,
  onChange,
}: {
  label: string
  why: string
  impact?: string
  revEffect?: string
  on: boolean
  onChange: (v: boolean) => void
}) {
  return (
    <div className="rounded-xl border border-line bg-card p-3">
      <div className="flex items-center justify-between gap-3">
        <h3 className="flex items-center gap-1.5 text-sm font-bold text-ink">
          {label}
          <InfoTip title={label}>{why}</InfoTip>
        </h3>
        <button
          onClick={() => onChange(!on)}
          aria-pressed={on}
          className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${
            on ? 'bg-dept' : 'bg-gray-300'
          }`}
        >
          <span
            className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${
              on ? 'left-[22px]' : 'left-0.5'
            }`}
          />
        </button>
      </div>
      <p className="mt-1 text-[10px] text-gray-500">
        <span className={on ? 'font-semibold text-dept' : ''}>{on ? 'On' : 'Off'}</span>
        {revEffect && <span className="ml-1 font-mono text-gray-600">· {revEffect}</span>}
      </p>
      {impact && <p className="mt-0.5 text-[10px] text-gray-400">{impact}</p>}
    </div>
  )
}
