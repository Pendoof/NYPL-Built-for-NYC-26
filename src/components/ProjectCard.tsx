import { DEPARTMENTS } from '../data'
import { rankAll } from '../preferences'
import { useGame } from '../store/game'
import type { ProjectInstance } from '../types'

const PROJECT_COLORS: Record<ProjectInstance['state'], string> = {
  pending: '#94a3b8',
  approved: '#2563eb',
  underConstruction: '#d97706',
  completed: '#16a34a',
  rejected: '#64748b',
}

const STATE_LABEL: Record<ProjectInstance['state'], string> = {
  pending: 'proposed',
  approved: 'planned',
  underConstruction: 'under construction',
  completed: 'completed',
  rejected: 'rejected',
}

export function ProjectCard({ project, onClose }: { project: ProjectInstance; onClose: () => void }) {
  const {
    approveProject,
    rejectProject,
    scaleProject,
    pauseProject,
    resumeProject,
    expandScope,
    cutScope,
    fastTrack,
    projects,
    programs,
    issues,
    boroughApproval,
    deptSatisfaction,
  } = useGame()
  const recTop = new Set(
    rankAll(projects, programs, { issues, boroughApproval, deptSatisfaction })
      .slice(0, 3)
      .filter((r) => r.kind === 'project')
      .map((r) => r.id),
  )
  const isActive = project.state === 'approved' || project.state === 'underConstruction'
  const active = isActive

  return (
    <div>
      <p className="text-[10px] font-semibold uppercase tracking-widest" style={{ color: PROJECT_COLORS[project.state] }}>
        {STATE_LABEL[project.state]}
      </p>
      <h3 className="mt-1 font-bold text-ink">
        {project.name} {recTop.has(project.id) && <span className="text-amber-500">★</span>}
      </h3>
      <p className="mt-1 text-xs text-gray-500">{project.description}</p>
      {project.state === 'completed' ? (
        <p className="mt-2 rounded-lg bg-emerald-50 p-2 text-xs text-emerald-800">
          Built at quality {project.quality}/100. After: {project.benefit}
        </p>
      ) : (
        <p className="mt-2 rounded-lg bg-gray-50 p-2 text-xs text-gray-600">{project.benefit}</p>
      )}
      <div className="mt-2 flex justify-between text-xs text-gray-500">
        <span>
          ${project.cost.toFixed(1)}B · {project.buildTurns} yrs · ~${(project.cost / project.buildTurns).toFixed(1)}B/yr
        </span>
        <span>{DEPARTMENTS.find((d) => d.id === project.dept)?.short}</span>
      </div>

      {project.subwayMetrics && (
        <div className="mt-2 grid grid-cols-3 gap-1.5 text-center">
          <SubwayStat label="Daily ridership" value={`${project.subwayMetrics.ridership}K`} />
          <SubwayStat label="Reliability goal" value={`${project.subwayMetrics.reliabilityTarget}%`} />
          <SubwayStat label="Stations" value={`${project.subwayMetrics.stations}`} />
        </div>
      )}

      {project.state === 'pending' && (
        <div className="mt-2 flex gap-1.5">
          <button
            onClick={() => approveProject(project.id)}
            className="flex-1 rounded-md bg-dept px-2 py-1.5 text-xs font-semibold text-white hover:bg-teal-800"
          >
            Approve — ~${(project.cost / project.buildTurns).toFixed(1)}B/yr
          </button>
          <button
            onClick={() => rejectProject(project.id)}
            className="flex-1 rounded-md border border-red-200 px-2 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50"
          >
            Reject
          </button>
        </div>
      )}

      {active && (
        <div className="mt-2">
          <div className="flex items-center gap-2">
            <div className="h-1.5 w-full overflow-hidden rounded bg-gray-200">
              <div
                className={`h-full rounded ${project.quality >= 75 ? 'bg-emerald-500' : project.quality >= 50 ? 'bg-dept' : 'bg-red-400'}`}
                style={{ width: `${(project.turnsWorked / project.buildTurns) * 100}%` }}
              />
            </div>
            <span className="shrink-0 text-[10px] font-mono text-gray-500">
              {project.turnsWorked}/{project.buildTurns}y
            </span>
          </div>
          <p className="mt-1 text-[10px] text-gray-500">
            {project.paused ? <span className="font-bold text-red-600">Paused</span> : 'On schedule'} · {project.scaleLevel === 1 ? 'scaled down' : project.scaleLevel === 3 ? 'scaled up' : 'standard scale'}
          </p>
          <div className="mt-1 flex flex-wrap gap-1">
            {project.controls.includes('scale') && <Ctrl onClick={() => scaleProject(project.id, 1)} label="Scale down" />}
            {project.controls.includes('scale') && <Ctrl onClick={() => scaleProject(project.id, 3)} label="Scale up" />}
            {project.controls.includes('expand') && <Ctrl onClick={() => expandScope(project.id)} label="Expand" />}
            {project.controls.includes('cut') && <Ctrl onClick={() => cutScope(project.id)} label="Cut scope" />}
            {project.controls.includes('fastTrack') && <Ctrl onClick={() => fastTrack(project.id)} label="Fast-track" />}
            {project.controls.includes('pause') &&
              (project.paused ? (
                <Ctrl onClick={() => resumeProject(project.id)} label="Resume" />
              ) : (
                <Ctrl onClick={() => pauseProject(project.id)} label="Pause" />
              ))}
          </div>
        </div>
      )}

      <button
        onClick={onClose}
        className="mt-3 w-full rounded-lg border border-line py-1.5 text-xs font-semibold text-gray-600 hover:bg-gray-50"
      >
        Close
      </button>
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

function SubwayStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-paper px-1 py-1.5">
      <p className="text-[9px] font-medium uppercase tracking-wider text-gray-400">{label}</p>
      <p className="font-mono text-xs font-bold text-ink">{value}</p>
    </div>
  )
}