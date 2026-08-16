import { useEffect, useState } from 'react'
import { Map } from './Map'
import { BASE_REVENUE } from '../data'
import { useGame } from '../store/game'

const fmt = (v: number) => `$${v.toFixed(1)}B`

export function TitleScreen() {
  const { approval, debt, cash } = useGame()
  const start = useGame((s) => s.start)
  const [seed, setSeed] = useState('')
  const [showHelp, setShowHelp] = useState(false)
  const [showOptions, setShowOptions] = useState(false)
  const [aspect, setAspect] = useState(() => window.innerWidth / window.innerHeight)
  const seedValue = seed.trim() === '' ? undefined : Number(seed)
  const revenue = BASE_REVENUE[2020] ?? 0

  useEffect(() => {
    const onResize = () => setAspect(window.innerWidth / window.innerHeight)
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  return (
    <div className="relative h-screen overflow-hidden bg-[#cfe5f0]">
      <div className="kenburns absolute inset-0">
        <Map readOnly mapAspect={aspect} />
      </div>

      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_40%,rgba(28,25,23,0.28)_100%)]" />

      <FloatChip className="left-[5%] top-[14%]" label="Approval" value={`${approval}%`} tone="good" delay="0s" />
      <FloatChip className="right-[5%] top-[14%]" label="Revenue" value={fmt(revenue)} delay="0.8s" />
      <FloatChip className="left-[5%] bottom-[14%]" label="Debt" value={fmt(debt)} tone="warn" delay="1.6s" />
      <FloatChip className="right-[5%] bottom-[14%]" label="Cash" value={fmt(cash)} delay="2.4s" />

      <div className="relative z-10 flex h-full items-center justify-center p-6">
        <div className="w-full max-w-xl rounded-3xl border border-white/60 bg-white/70 p-8 text-center shadow-2xl backdrop-blur-xl">
          <p className="title-reveal text-xs font-bold uppercase tracking-[0.3em] text-mta" style={{ animationDelay: '0.15s' }}>
            A six-year city budget simulation
          </p>
          <h1 className="title-reveal mt-3 text-5xl font-black tracking-tight text-ink sm:text-6xl" style={{ animationDelay: '0.25s' }}>
            <span className="text-dept">NYC</span> Fiscal Simulator
          </h1>
          <p className="title-reveal mx-auto mt-3 max-w-md text-sm text-gray-700" style={{ animationDelay: '0.35s' }}>
            2020–2025. Balance the budget through a pandemic, a stimulus, and a housing crisis.
          </p>

          <button
            onClick={() => start(seedValue)}
            className="begin-pulse title-reveal mt-7 rounded-2xl bg-dept px-12 py-4 text-xl font-bold text-white shadow-xl shadow-dept/30 transition-transform hover:scale-[1.03] hover:bg-teal-800"
            style={{ animationDelay: '0.5s' }}
          >
            Begin Fiscal Year 2020 →
          </button>

          <div className="title-reveal mt-6 flex items-center justify-center gap-3 text-xs" style={{ animationDelay: '0.6s' }}>
            <button
              onClick={() => setShowHelp((v) => !v)}
              className="rounded-lg border border-line bg-white/80 px-3 py-1.5 font-semibold text-gray-600 transition-colors hover:bg-white"
            >
              {showHelp ? 'Hide instructions' : 'Instructions'}
            </button>
            <button
              onClick={() => setShowOptions((v) => !v)}
              className="rounded-lg border border-line bg-white/80 px-3 py-1.5 font-semibold text-gray-600 transition-colors hover:bg-white"
            >
              {showOptions ? 'Hide options' : 'Options'}
            </button>
          </div>

          {showHelp && (
            <div className="title-reveal mt-4 space-y-2 rounded-xl border border-line bg-white/90 p-4 text-left text-sm text-gray-700 shadow">
              <p>
                <span className="font-bold text-ink">Each year</span> you handle a crisis, approve or reject capital
                projects, allocate six department budgets, and set tax & policy levers.
              </p>
              <p>
                <span className="font-bold text-ink">Blowback is real</span> — approval, debt, and cash shift every turn,
                the map degrades where you underfund, and completed projects change the city.
              </p>
              <p>
                <span className="font-bold text-ink">Compare</span> your 2025 against real NYC budget data at the end.
              </p>
            </div>
          )}

          {showOptions && (
            <div className="title-reveal mt-4 flex items-center justify-center gap-2" style={{ animationDelay: '0.1s' }}>
              <label htmlFor="seed" className="text-xs font-semibold text-gray-500">
                Seed
              </label>
              <input
                id="seed"
                value={seed}
                onChange={(e) => setSeed(e.target.value.replace(/\D/g, '').slice(0, 10))}
                placeholder="random"
                className="w-32 rounded-lg border border-line px-3 py-2 text-sm font-mono text-ink outline-none focus:border-dept"
              />
              {seed !== '' && (
                <button
                  onClick={() => setSeed('')}
                  className="rounded-lg border border-line px-3 py-2 text-xs font-semibold text-gray-500 hover:bg-gray-50"
                >
                  Random
                </button>
              )}
            </div>
          )}

          <p className="title-reveal mt-6 text-[11px] text-gray-500" style={{ animationDelay: '0.7s' }}>
            Grounded in NYC public budget data.
          </p>
        </div>
      </div>
    </div>
  )
}

function FloatChip({
  className,
  label,
  value,
  tone,
  delay,
}: {
  className: string
  label: string
  value: string
  tone?: 'good' | 'warn'
  delay: string
}) {
  const color = tone === 'good' ? 'text-emerald-600' : tone === 'warn' ? 'text-amber-600' : 'text-ink'
  return (
    <div
      className={`float-bob absolute z-10 hidden rounded-xl border border-white/60 bg-white/70 px-3 py-2 text-xs shadow-lg backdrop-blur-md sm:block ${className}`}
      style={{ animationDelay: delay }}
    >
      <p className="text-[9px] font-medium uppercase tracking-wider text-gray-500">{label}</p>
      <p className={`font-mono font-bold ${color}`}>{value}</p>
    </div>
  )
}
