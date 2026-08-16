import { CATEGORIES, DEPARTMENTS } from '../data'
import { rankAll } from '../preferences'
import { commitmentCeiling, pendingSpend, useGame } from '../store/game'
import { InfoTip } from './InfoTip'
import type { ProjectInstance } from '../types'

const STATE_BADGE: Record<ProjectInstance['state'], { label: string; cls: string }> = {
  pending: { label: 'proposed', cls: 'bg-gray-100 text-gray-600' },
  approved: { label: 'approved', cls: 'bg-blue-50 text-blue-700' },
  underConstruction: { label: 'building', cls: 'bg-amber-50 text-amber-700' },
  completed: { label: 'completed', cls: 'bg-emerald-50 text-emerald-700' },
  rejected: { label: 'rejected', cls: 'bg-red-50 text-red-500' },
}

export function ProjectsPanel() {
  const {
    projects,
    cash,
    programs,
    approveProject,
    rejectProject,
    scaleProject,
    pauseProject,
    resumeProject,
    expandScope,
    cutScope,
    fastTrack,
    issues,
    boroughApproval,
    deptSatisfaction,
    currentYear,
    levers,
  } = useGame()
  const recTop = new Set(
    rankAll(projects, programs, { issues, boroughApproval, deptSatisfaction })
      .slice(0, 3)
      .filter((r) => r.kind === 'project')
      .map((r) => r.id),
  )
  const pending = projects.filter((p) => p.state === 'pending')
  const decided = projects.filter((p) => p.state !== 'pending')
  const active = decided.filter((p) => p.state === 'approved' || p.state === 'underConstruction')
  const activeSpend = pendingSpend(projects, programs)
  const ceiling = commitmentCeiling(currentYear, levers)
  const headroom = ceiling - activeSpend

  return (
    <div>
      <div className="mb-2 grid grid-cols-2 gap-1.5 text-sm">
        <Stat label="Cash on hand" value={`$${cash.toFixed(1)}B`} />
        <Stat label="Active spend / yr" value={`$${activeSpend.toFixed(1)}B`} />
      </div>
      <div className="mb-2 rounded-lg border border-line bg-card p-2">
        <div className="flex items-center justify-between">
          <p className="text-[9px] font-medium uppercase tracking-wider text-gray-400">
            Recurring commitments
          </p>
          <p className="font-mono text-[11px] font-bold text-ink">
            ${activeSpend.toFixed(1)}B / ${ceiling.toFixed(1)}B
          </p>
        </div>
        <div className="mt-1 h-1.5 w-full overflow-hidden rounded bg-gray-200">
          <div
            className={`h-full rounded ${activeSpend > ceiling * 0.8 ? 'bg-red-500' : 'bg-dept'}`}
            style={{ width: `${Math.min(100, (activeSpend / ceiling) * 100)}%` }}
          />
        </div>
        <p className="mt-1 text-[9px] text-gray-500">
          The city can't take on more than 10% of revenue in recurring programs and capital. Raise
          taxes to lift the ceiling.
        </p>
      </div>

      {pending.length > 0 && (
        <div className="space-y-1.5">
          <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500">Pending proposals</h3>
          {pending.map((p) => {
            const cat = CATEGORIES.find((c) => c.id === p.category)
            return (
              <div key={p.id} className="rounded-xl border border-line bg-card p-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="truncate text-sm font-bold text-ink">
                      {p.name} {recTop.has(p.id) && <span className="text-amber-500">★</span>}
                    </h3>
                    <p className="text-[11px] text-gray-500">
                      {cat?.name} · {p.borough}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <InfoTip title={p.name}>
                      {p.description} <span className="font-semibold text-ink">If built:</span> {p.benefit}
                    </InfoTip>
                    <span className="font-mono text-sm font-bold text-ink">${p.cost.toFixed(1)}B</span>
                  </div>
                </div>
                <div className="mt-0.5 flex flex-wrap gap-1 text-[10px] text-gray-500">
                  <Meta label={p.borough} />
                  <Meta label={DEPARTMENTS.find((d) => d.id === p.dept)?.short ?? ''} />
                  <Meta label={`${p.buildTurns}-yr`} />
                  <Meta label={`~$${(p.cost / p.buildTurns).toFixed(1)}B/yr`} />
                </div>
                <div className="mt-1.5 flex gap-1.5">
                  <button
                    onClick={() => approveProject(p.id)}
                    disabled={p.cost / p.buildTurns > headroom}
                    className="flex-1 rounded-md bg-dept px-2 py-1 text-xs font-semibold text-white hover:bg-teal-800 disabled:cursor-not-allowed disabled:bg-gray-300 disabled:text-gray-500"
                  >
                    {p.cost / p.buildTurns > headroom ? 'At commitment limit' : `Approve — ~$${(p.cost / p.buildTurns).toFixed(1)}B/yr`}
                  </button>
                  <button
                    onClick={() => rejectProject(p.id)}
                    className="flex-1 rounded-md border border-red-200 px-2 py-1 text-xs font-semibold text-red-600 hover:bg-red-50"
                  >
                    Reject
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}

      <div className="mt-3 space-y-1.5">
        <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500">
          Portfolio ({active.length} active)
        </h3>
        {decided.length === 0 && <p className="text-xs text-gray-400">No decisions yet.</p>}
        {decided.map((p) => {
          const badge = STATE_BADGE[p.state]
          const isActive = p.state === 'approved' || p.state === 'underConstruction'
          return (
            <div
              key={p.id}
              className={`rounded-xl border p-2 ${
                p.state === 'rejected' ? 'border-line bg-gray-50 opacity-70' : 'border-line bg-card'
              }`}
            >
              <div className="flex items-center gap-2">
                <span className={`rounded px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide ${badge.cls}`}>
                  {badge.label}
                </span>
                <h3 className={`truncate text-xs font-bold ${p.state === 'rejected' ? 'text-gray-400 line-through' : 'text-ink'}`}>
                  {p.name} {recTop.has(p.id) && <span className="text-amber-500">★</span>}
                </h3>
                <span className="ml-auto flex shrink-0 items-center gap-2">
                  {p.state !== 'rejected' && (
                    <InfoTip title={p.name}>
                      {p.description}{' '}
                      {p.state === 'completed' ? (
                        <span className="text-emerald-700">Done. {p.benefit}</span>
                      ) : (
                        <>
                          <span className="font-semibold text-ink">If built:</span> {p.benefit}
                        </>
                      )}
                    </InfoTip>
                  )}
                  <span className="font-mono text-xs text-gray-500">${p.cost.toFixed(1)}B</span>
                </span>
              </div>

              {isActive && (
                <div className="mt-1.5">
                  <div className="flex items-center gap-2">
                    <div className="h-1.5 w-full overflow-hidden rounded bg-gray-200">
                      <div
                        className={`h-full rounded ${p.quality >= 75 ? 'bg-emerald-500' : p.quality >= 50 ? 'bg-dept' : 'bg-red-400'}`}
                        style={{ width: `${(p.turnsWorked / p.buildTurns) * 100}%` }}
                      />
                    </div>
                    <span className="shrink-0 text-[10px] font-mono text-gray-500">
                      {p.turnsWorked}/{p.buildTurns}y
                    </span>
                  </div>
                  <p className="mt-0.5 text-[10px] text-gray-500">
                    Quality {p.quality}/100 · {p.paused ? <span className="font-bold text-red-600">paused</span> : 'on schedule'}
                  </p>
                </div>
              )}

              {p.state === 'completed' && (
                <p className="mt-1 text-[10px] text-emerald-700">
                  Completed at quality {p.quality}/100 — {p.benefit}
                </p>
              )}
              {p.state === 'rejected' && (
                <p className="mt-1 text-[10px] text-gray-500">Rejected — the underlying issue may fester.</p>
              )}

              {isActive && (
                <div className="mt-1.5 flex flex-wrap gap-1">
                  {p.controls.includes('scale') && (
                    <Ctrl onClick={() => scaleProject(p.id, 1)} label="Scale down" />
                  )}
                  {p.controls.includes('scale') && (
                    <Ctrl onClick={() => scaleProject(p.id, 3)} label="Scale up" />
                  )}
                  {p.controls.includes('expand') && (
                    <Ctrl onClick={() => expandScope(p.id)} label="Expand scope" />
                  )}
                  {p.controls.includes('cut') && <Ctrl onClick={() => cutScope(p.id)} label="Cut scope" />}
                  {p.controls.includes('fastTrack') && (
                    <Ctrl onClick={() => fastTrack(p.id)} label="Fast-track" />
                  )}
                  {p.controls.includes('pause') &&
                    (p.paused ? (
                      <Ctrl onClick={() => resumeProject(p.id)} label="Resume" />
                    ) : (
                      <Ctrl onClick={() => pauseProject(p.id)} label="Pause" />
                    ))}
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

function Ctrl({ onClick, label }: { onClick: () => void; label: string }) {
  return (
    <button
      onClick={onClick}
      className="rounded-md border border-line bg-white px-1.5 py-0.5 text-[10px] font-semibold text-gray-600 hover:border-dept hover:bg-teal-50"
    >
      {label}
    </button>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-line bg-card px-2 py-1.5">
      <p className="text-[9px] font-medium uppercase tracking-wider text-gray-400">{label}</p>
      <p className="font-mono text-sm font-bold text-ink">{value}</p>
    </div>
  )
}

function Meta({ label }: { label: string }) {
  return <span className="rounded bg-gray-100 px-1.5 py-0.5">{label}</span>
}