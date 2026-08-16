import { useEffect, useState } from 'react'
import { Map } from './Map'
import { useGame } from '../store/game'
import type { BoroughId } from '../types'

const fmt = (v: number) => `$${v.toFixed(1)}B`

const sevColor = (s: number) => (s < 40 ? 'bg-emerald-500' : s < 65 ? 'bg-amber-500' : 'bg-red-500')

export function BriefingScreen() {
  const { runConfig, continueFromBriefing } = useGame()
  const [aspect, setAspect] = useState(() => window.innerWidth / window.innerHeight)

  useEffect(() => {
    const onResize = () => setAspect(window.innerWidth / window.innerHeight)
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  if (!runConfig) return null
  const first = runConfig.crises.find((e) => e.year === 2020)
  const cash = runConfig.startingCash

  const topConcerns = (Object.entries(runConfig.issues) as [BoroughId, { label: string; severity: number }[]][])
    .flatMap(([borough, list]) => list.map((i) => ({ borough, label: i.label, severity: i.severity })))
    .sort((a, b) => b.severity - a.severity)
    .slice(0, 4)

  return (
    <div className="relative flex h-screen items-center justify-center overflow-hidden bg-[#cfe5f0]">
      <div className="absolute inset-0">
        <Map readOnly mapAspect={aspect} />
      </div>
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(244,244,240,0.82)_0%,rgba(244,244,240,0.4)_50%,transparent_80%)]" />

      <div className="relative z-10 max-h-full w-full max-w-2xl overflow-y-auto px-6 py-6">
        <div className="w-full rounded-3xl border border-white/60 bg-white/75 p-7 text-center shadow-2xl backdrop-blur-xl">
          <p className="title-reveal text-xs font-bold uppercase tracking-[0.3em] text-mta" style={{ animationDelay: '0.15s' }}>
            City Briefing · Fiscal Year 2020
          </p>
          <h2 className="title-reveal mt-2 text-3xl font-black tracking-tight text-ink sm:text-4xl" style={{ animationDelay: '0.25s' }}>
            Where the city stands
          </h2>
          <p className="title-reveal mt-1 text-xs text-gray-400" style={{ animationDelay: '0.3s' }}>
            Run seed #{runConfig.seed} — every run starts differently.
          </p>

          {first && (
            <div className="title-reveal mt-6 rounded-2xl border border-red-200 bg-red-50/70 p-4 text-left" style={{ animationDelay: '0.4s' }}>
              <p className="text-xs font-bold uppercase tracking-wider text-red-600">First-year crisis</p>
              <p className="mt-1 text-lg font-bold text-ink">{first.title}</p>
              <p className="mt-1 text-sm text-gray-700">{first.blurb}</p>
            </div>
          )}

          <div className="title-reveal mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4" style={{ animationDelay: '0.5s' }}>
            <MiniStat label="Approval" value={`${runConfig.startingApproval}%`} tone={runConfig.startingApproval >= 50 ? 'good' : 'bad'} />
            <MiniStat label="Debt" value={fmt(runConfig.startingDebt)} tone={runConfig.startingDebt > 60 ? 'bad' : 'warn'} />
            <MiniStat label="Cash on hand" value={fmt(cash)} />
            <MiniStat label="Projects" value={`${runConfig.projects.length}`} />
          </div>

          <div className="title-reveal mt-5 text-left" style={{ animationDelay: '0.6s' }}>
            <p className="mb-2 text-xs font-bold uppercase tracking-wider text-gray-500">Top concerns</p>
            <div className="space-y-1.5">
              {topConcerns.map((c, i) => (
                <div key={`${c.borough}-${c.label}`} className="flex items-center gap-2">
                  <span className="w-36 shrink-0 truncate text-[11px] font-semibold text-gray-600 capitalize">
                    {c.label}
                  </span>
                  <div className="h-1.5 flex-1 overflow-hidden rounded bg-gray-200">
                    <div
                      className={`bar-grow h-full rounded ${sevColor(c.severity)}`}
                      style={{ width: `${c.severity}%`, animationDelay: `${0.75 + i * 0.1}s` }}
                    />
                  </div>
                  <span className="w-8 shrink-0 text-right font-mono text-[10px] text-gray-500">{c.severity}</span>
                </div>
              ))}
            </div>
            <p className="mt-2 text-[11px] text-gray-400">
              All issues are pinned on the map — each borough has three to manage.
            </p>
          </div>

          <button
            onClick={continueFromBriefing}
            className="begin-pulse title-reveal mt-6 w-full rounded-2xl bg-dept px-6 py-3.5 text-lg font-bold text-white shadow-xl shadow-dept/30 transition-transform hover:scale-[1.02] hover:bg-teal-800"
            style={{ animationDelay: '0.8s' }}
          >
            Begin Fiscal Year 2020 →
          </button>
        </div>
      </div>
    </div>
  )
}

function MiniStat({ label, value, tone }: { label: string; value: string; tone?: 'good' | 'bad' | 'warn' }) {
  const color =
    tone === 'good' ? 'text-emerald-600' : tone === 'bad' ? 'text-red-600' : tone === 'warn' ? 'text-amber-600' : 'text-ink'
  return (
    <div className="rounded-xl border border-line bg-white/80 p-3">
      <p className="text-[9px] font-medium uppercase tracking-wider text-gray-400">{label}</p>
      <p className={`font-mono text-lg font-bold ${color}`}>{value}</p>
    </div>
  )
}
