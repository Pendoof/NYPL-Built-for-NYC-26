import { useGame } from '../store/game'

export function CrisisResultScreen() {
  const { lastDecision, continueToPlan } = useGame()

  if (!lastDecision) return null

  return (
    <div className="flex flex-1 items-center justify-center bg-gray-100 p-6">
      <div className="w-full max-w-2xl rounded-2xl border border-line bg-card p-6 shadow-sm">
        <p className="text-xs font-bold uppercase tracking-widest text-red-600">
          Decision recorded · {lastDecision.year}
        </p>
        <h2 className="mt-2 text-2xl font-bold text-ink">{lastDecision.title}</h2>
        <div className="mt-4 rounded-xl border border-dept bg-teal-50 p-4">
          <p className="text-sm font-bold uppercase tracking-wider text-teal-900">You chose</p>
          <p className="mt-1 text-lg font-bold text-ink">{lastDecision.choiceLabel}</p>
          <p className="mt-1 text-sm text-gray-600">{lastDecision.choiceDescription}</p>
        </div>
        <div className="mt-4 rounded-xl border border-line bg-paper p-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500">
            Immediate consequences
          </h3>
          <ul className="mt-2 space-y-1.5 text-sm text-gray-700">
            {lastDecision.lines.map((l, i) => (
              <li key={i} className="flex gap-2">
                <span className="text-dept">▸</span>
                <span>{l}</span>
              </li>
            ))}
          </ul>
        </div>
        <p className="mt-4 text-xs text-gray-400">
          Effects hit now. How you allocate the budget, greenlight projects, and set taxes will
          shape the rest of the year.
        </p>
        <button
          onClick={continueToPlan}
          className="mt-5 w-full rounded-xl bg-dept px-6 py-3 font-bold text-white shadow hover:bg-teal-800"
        >
          Continue to planning
        </button>
      </div>
    </div>
  )
}