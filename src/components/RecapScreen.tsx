import { useGame } from '../store/game'
import { MarqueeRow } from './MarqueeRow'

const fmt = (v: number) => `${v >= 0 ? '+' : ''}$${v.toFixed(1)}B`

export function RecapScreen() {
  const { recap, approval, debt, cash, nextYear } = useGame()

  if (!recap) return null

  return (
    <div className="flex flex-1 justify-center bg-gray-100 p-6">
      <div className="w-full max-w-3xl">
        <h2 className="text-center text-2xl font-bold text-ink">Year {recap.year} in Review</h2>
        <p className={`mt-1 text-center text-lg font-bold ${recap.balance >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
          {recap.balance >= 0 ? 'A balanced year' : 'Year closed in deficit'} · {fmt(recap.balance)}
        </p>

        <div className="mt-6 rounded-xl border border-line bg-card p-5">
          <h3 className="mb-3 text-sm font-bold uppercase tracking-wider text-gray-500">What changed</h3>
          <ul className="space-y-2 text-sm text-gray-700">
            {recap.lines.map((l, i) => (
              <li key={i} className="flex gap-2">
                <span className="text-dept">▸</span>
                <span>{l}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-4 rounded-xl border border-line bg-card p-5">
          <h3 className="mb-3 text-sm font-bold uppercase tracking-wider text-gray-500">Citizens say</h3>
          <MarqueeRow duration={Math.max(18, recap.feedback.length * 6)}>
            {recap.feedback.map((f, i) => (
              <figure key={i} className="w-72 shrink-0 rounded-lg bg-paper p-3">
                <blockquote className="text-sm italic text-gray-700">“{f.quote}”</blockquote>
                <figcaption className="mt-2 text-xs font-semibold text-gray-500">— {f.speaker}</figcaption>
              </figure>
            ))}
          </MarqueeRow>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-3 text-center">
          <MiniStat label="Approval" value={`${approval}%`} />
          <MiniStat label="Debt" value={`$${debt.toFixed(1)}B`} />
          <MiniStat label="Cash" value={`$${cash.toFixed(1)}B`} />
        </div>

        <p className="mt-4 rounded-xl border border-dashed border-line bg-card p-4 text-center text-sm text-gray-600">
          {recap.nextPreview}
        </p>

        <div className="mt-6 flex justify-center">
          <button
            onClick={nextYear}
            className="rounded-xl bg-dept px-8 py-3 font-bold text-white shadow hover:bg-teal-800"
          >
            {recap.year >= 2025 ? 'See how you did vs. real NYC' : `Start ${recap.year + 1}`}
          </button>
        </div>
      </div>
    </div>
  )
}

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-line bg-card p-3">
      <p className="text-[10px] font-medium uppercase tracking-wider text-gray-400">{label}</p>
      <p className="font-mono text-lg font-bold text-ink">{value}</p>
    </div>
  )
}
