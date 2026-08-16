import { useState } from 'react'
import { REAL_NYC } from '../data'
import { useGame } from '../store/game'
import { EndGameCharts } from './EndGameCharts'

export function EndGameScreen() {
  const { approval, debt, cash, restart, issues, history, projects, seed } = useGame()
  const [note, setNote] = useState('')

  const allIssues = Object.values(issues).flat()
  const avgIssue = Math.round(allIssues.reduce((a, i) => a + i.severity, 0) / allIssues.length)
  const lastYear = history[history.length - 1]
  const completed = projects.filter((p) => p.state === 'completed')
  const active = projects.filter((p) => p.state === 'approved' || p.state === 'underConstruction')

  return (
    <div className="flex flex-1 justify-center bg-gray-100 p-6">
      <div className="w-full max-w-4xl">
        <h2 className="text-center text-3xl font-bold text-ink">2020–2025: Your NYC vs. the real one</h2>
        <p className="mt-2 text-center text-sm text-gray-500">
          Final approval {approval}% · average issue severity {avgIssue}/100 · debt ${debt.toFixed(1)}B (real: $
          {REAL_NYC.debt2025}B) · {lastYear ? `last year ${lastYear.balance >= 0 ? 'surplus' : 'deficit'} of $${Math.abs(lastYear.balance).toFixed(1)}B` : ''}
        </p>

        <div className="mt-4 rounded-xl border border-line bg-card p-5">
          <h3 className="mb-2 text-sm font-bold uppercase tracking-wider text-gray-500">
            Capital program — run seed #{seed}
          </h3>
          {completed.length === 0 && active.length === 0 && <p className="text-xs text-gray-400">No projects were built.</p>}
          {completed.length > 0 && (
            <>
              <p className="mb-1 text-xs font-semibold text-gray-500">Completed ({completed.length})</p>
              <ul className="mb-3 space-y-1 text-sm text-gray-700">
                {completed.map((p) => (
                  <li key={p.id} className="flex justify-between gap-2 rounded-lg bg-paper px-3 py-1.5">
                    <span className="font-medium text-ink">{p.name}</span>
                    <span className="text-xs text-gray-500">
                      quality {p.quality}/100 · ${p.cost.toFixed(1)}B
                    </span>
                  </li>
                ))}
              </ul>
            </>
          )}
          {active.length > 0 && (
            <>
              <p className="mb-1 text-xs font-semibold text-gray-500">Incomplete ({active.length})</p>
              <ul className="space-y-1 text-sm text-gray-700">
                {active.map((p) => (
                  <li key={p.id} className="flex justify-between gap-2 rounded-lg bg-amber-50 px-3 py-1.5">
                    <span className="font-medium text-ink">{p.name}</span>
                    <span className="text-xs text-amber-700">
                      {p.turnsWorked}/{p.buildTurns} yrs · quality {p.quality}/100
                    </span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>

        <EndGameCharts />

        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <div className="rounded-xl border border-line bg-card p-5">
            <h3 className="mb-2 text-sm font-bold uppercase tracking-wider text-gray-500">How your revenue stacked up</h3>
            <p className="text-xs text-gray-600">
              {REAL_NYC.propertyNote} {REAL_NYC.debtNote}
            </p>
            <p className="mt-2 text-xs text-gray-600">
              Your administration ended with ${cash.toFixed(1)}B in cash and ${debt.toFixed(1)}B in debt —{' '}
              {debt > REAL_NYC.debt2025 ? 'worse than' : debt > 90 ? 'about like' : 'leaner than'} the real city’s ~$
              {REAL_NYC.debt2025}B.
            </p>
          </div>
          <div className="rounded-xl border border-line bg-card p-5">
            <h3 className="mb-2 text-sm font-bold uppercase tracking-wider text-gray-500">What would you do differently?</h3>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={3}
              placeholder="Six years is short. Which choice would you revisit?"
              className="w-full rounded-lg border border-line p-2 text-sm text-ink outline-none focus:border-dept"
            />
            <p className="mt-2 text-[11px] text-gray-400">No right answers — different real mayors made very different calls.</p>
          </div>
        </div>

        <div className="mt-4 rounded-xl border border-line bg-card p-5">
          <h3 className="mb-2 text-sm font-bold uppercase tracking-wider text-gray-500">Sources</h3>
          <ul className="space-y-1 text-sm">
            {REAL_NYC.sources.map((s) => (
              <li key={s.url}>
                <a href={s.url} target="_blank" rel="noreferrer" className="text-dept underline hover:text-teal-800">
                  {s.label}
                </a>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-6 flex justify-center gap-3">
          <button onClick={restart} className="rounded-xl border border-line bg-card px-6 py-3 font-bold text-ink hover:bg-gray-50">
            Play again
          </button>
        </div>
      </div>
    </div>
  )
}
