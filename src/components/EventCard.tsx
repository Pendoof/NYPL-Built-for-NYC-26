import { useGame } from '../store/game'
import type { EventDef } from '../types'

export function EventCard() {
  const { currentEventId, currentEventKind, runConfig, chooseEvent } = useGame()
  const pool = runConfig
    ? currentEventKind === 'midyear'
      ? runConfig.midYearPool
      : runConfig.crises
    : []
  const ev: EventDef | undefined = pool.find((e: EventDef) => e.id === currentEventId)

  if (!ev) {
    return (
      <div className="flex flex-1 items-center justify-center p-10">
        <button
          onClick={() => useGame.getState().chooseEvent(0)}
          className="rounded-lg bg-dept px-6 py-3 font-semibold text-white"
        >
          Continue
        </button>
      </div>
    )
  }

  return (
    <div className="flex flex-1 items-center justify-center bg-gray-100 p-6">
      <div className="w-full max-w-2xl rounded-2xl border border-line bg-card p-6 shadow-sm">
        <p className="text-xs font-bold uppercase tracking-widest text-red-600">
          {currentEventKind === 'midyear' ? 'Mid-year development' : `Crisis briefing · ${ev.year}`}
        </p>
        <h2 className="mt-2 text-2xl font-bold text-ink">{ev.title}</h2>
        <p className="mt-2 text-sm text-gray-600">{ev.blurb}</p>
        {currentEventKind !== 'midyear' && ev.realContext && (
          <div className="mt-3 rounded-lg border-l-4 border-mta bg-amber-50 p-3 text-xs text-amber-900">
            <span className="font-bold">What really happened: </span>
            {ev.realContext}
          </div>
        )}
        <div className="mt-5 space-y-3">
          {ev.choices.map((c, i) => (
            <button
              key={c.label}
              onClick={() => chooseEvent(i)}
              className="w-full rounded-xl border border-line p-4 text-left transition-colors hover:border-dept hover:bg-teal-50"
            >
              <p className="font-bold text-ink">{c.label}</p>
              <p className="mt-0.5 text-sm text-gray-600">{c.description}</p>
            </button>
          ))}
        </div>
        <p className="mt-4 text-center text-xs text-gray-400">
          {currentEventKind === 'midyear'
            ? 'A sudden development — your call lands before the next annual crisis.'
            : `Your call sets the tone for ${ev.year}. Other levers come next.`}
        </p>
      </div>
    </div>
  )
}
