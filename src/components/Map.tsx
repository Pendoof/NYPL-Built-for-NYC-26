import { useMemo, useState } from 'react'
import { BOROUGHS, ISSUE_POS, OUTSIDE_PATH, PROJECT_POS } from '../mapData'
import { useGame } from '../store/game'
import type { BoroughId, ProjectInstance } from '../types'

// Fraction of the boroughs' bounding box left as context margin on each side after zooming in.
const ZOOM_MARGIN = 0.18

// Tighten the viewBox around the boroughs but keep enough surrounding context land visible,
// and frame it to the map area's aspect ratio so the map fills the whole container — the
// vertical space above and below the boroughs is real geography (land / coastline), not blank.
function zoomedViewBox(aspect: number) {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity
  for (const b of BOROUGHS) {
    const nums = b.path.match(/-?\d+(?:\.\d+)?/g)
    if (!nums) continue
    for (let i = 0; i + 1 < nums.length; i += 2) {
      const x = Number(nums[i])
      const y = Number(nums[i + 1])
      if (x < minX) minX = x
      if (x > maxX) maxX = x
      if (y < minY) minY = y
      if (y > maxY) maxY = y
    }
  }
  const bw = maxX - minX
  const bh = maxY - minY
  const cw = bw * (1 + ZOOM_MARGIN * 2)
  const ch = bh * (1 + ZOOM_MARGIN * 2)
  const cx = (minX + maxX) / 2
  const cy = (minY + maxY) / 2
  const w = Math.max(cw, ch * aspect)
  const h = w / aspect
  return { x: cx - w / 2, y: cy - h / 2, w, h, box: `${cx - w / 2} ${cy - h / 2} ${w} ${h}` }
}

type Rect = { x0: number; y0: number; x1: number; y1: number }

const overlapArea = (a: Rect, b: Rect): number => {
  const ox = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0)
  const oy = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0)
  return ox > 0 && oy > 0 ? ox * oy : 0
}

// Candidate label boxes around an anchor (dot / marker / centroid) for a w x h label.
function labelCandidates(x: number, y: number, w: number, h: number): Rect[] {
  return [
    { x0: x - w / 2, y0: y - 14 - h, x1: x + w / 2, y1: y - 14 }, // above
    { x0: x + 12, y0: y - h / 2 - 2, x1: x + 12 + w, y1: y - h / 2 - 2 + h }, // right
    { x0: x - 12 - w, y0: y - h / 2 - 2, x1: x - 12, y1: y - h / 2 - 2 + h }, // left
    { x0: x - w / 2, y0: y + 14, x1: x + w / 2, y1: y + 14 + h }, // below
    { x0: x - w / 2, y0: y - 26 - h, x1: x + w / 2, y1: y - 26 }, // higher above
    { x0: x + 12, y0: y - 14 - h, x1: x + 12 + w, y1: y - 14 }, // upper right
    { x0: x - 12 - w, y0: y - 14 - h, x1: x - 12, y1: y - 14 }, // upper left
    { x0: x + 12, y0: y + 14, x1: x + 12 + w, y1: y + 14 + h }, // lower right
    { x0: x - 12 - w, y0: y + 14, x1: x - 12, y1: y + 14 + h }, // lower left
    { x0: x - w / 2, y0: y - 8 - h, x1: x + w / 2, y1: y - 8 }, // tight above
    { x0: x - w / 2, y0: y - 38 - h, x1: x + w / 2, y1: y - 38 }, // further above
    { x0: x + 24, y0: y - h / 2 - 2, x1: x + 24 + w, y1: y - h / 2 - 2 + h }, // further right
    { x0: x - 24 - w, y0: y - h / 2 - 2, x1: x - 24, y1: y - h / 2 - 2 + h }, // further left
    { x0: x - w / 2, y0: y + 26, x1: x + w / 2, y1: y + 26 + h }, // further below
  ]
}

interface LabelItem {
  key: string
  x: number
  y: number
  text: string
  charW: number
}

// Greedy collision-free placement for all map labels: borough names, issue pins and project
// markers. Every label tries a set of spots around its anchor and keeps the first that clears
// the pins/markers and every previously placed label, so text never overlaps text. charW is
// padded for the white halo, and the fallback picks the spot with the least overlap.
function computeLabelPositions(
  boroughs: LabelItem[],
  issues: LabelItem[],
  projects: LabelItem[],
): Record<string, { x: number; y: number }> {
  const blocks: Rect[] = [
    ...Object.values(ISSUE_POS).map((p) => ({ x0: p.x - 11, y0: p.y - 11, x1: p.x + 11, y1: p.y + 11 })),
    ...Object.values(PROJECT_POS).map((p) => ({ x0: p.x - 10, y0: p.y - 12, x1: p.x + 10, y1: p.y + 12 })),
  ]
  const placed: Rect[] = []
  const out: Record<string, { x: number; y: number }> = {}

  const place = (item: LabelItem) => {
    const w = Math.max(20, item.text.length * item.charW)
    const h = item.charW > 7 ? 16 : 12
    let chosen: Rect | null = null
    let bestScore = Infinity
    let best: Rect | null = null
    for (const rect of labelCandidates(item.x, item.y, w, h)) {
      const score =
        blocks.reduce((a, b) => a + overlapArea(rect, b), 0) +
        placed.reduce((a, b) => a + overlapArea(rect, b), 0)
      if (score === 0) {
        chosen = rect
        break
      }
      if (score < bestScore) {
        bestScore = score
        best = rect
      }
    }
    if (!chosen) chosen = best ?? labelCandidates(item.x, item.y, w, h)[0]
    placed.push(chosen)
    out[item.key] = { x: (chosen.x0 + chosen.x1) / 2, y: chosen.y1 - 1 }
  }

  for (const b of boroughs) place(b)
  for (const i of issues) place(i)
  for (const p of projects) place(p)
  return out
}

function healthColor(issues: { severity: number }[]) {
  const avg = issues.reduce((a, i) => a + i.severity, 0) / issues.length
  if (avg < 40) return '#16a34a'
  if (avg < 65) return '#ca8a04'
  return '#dc2626'
}

function severityColor(s: number) {
  if (s < 40) return '#16a34a'
  if (s < 65) return '#ca8a04'
  return '#dc2626'
}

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

export function Map({
  selBorough = null,
  onSelectBorough = () => {},
  onSelectProject = () => {},
  mapAspect,
  readOnly,
}: {
  selBorough?: BoroughId | null
  onSelectBorough?: (b: BoroughId | null) => void
  onSelectProject?: (id: string | null) => void
  mapAspect: number
  readOnly?: boolean
}) {
  const { issues, projects } = useGame()
  const [hoverProject, setHoverProject] = useState<string | null>(null)

  const activeProject = hoverProject ? projects.find((p) => p.id === hoverProject) : null
  const vb = useMemo(() => zoomedViewBox(mapAspect), [mapAspect])

  const labels = useMemo(() => {
    const boroughs: LabelItem[] = BOROUGHS.map((b) => ({
      key: `b:${b.id}`,
      x: b.labelX,
      y: b.labelY,
      text: b.name,
      charW: 9.5,
    }))
    const issueItems: LabelItem[] = []
    for (const list of Object.values(issues)) {
      for (const issue of list) {
        const pos = ISSUE_POS[issue.id]
        if (pos) issueItems.push({ key: issue.id, x: pos.x, y: pos.y, text: issue.label, charW: 6.5 })
      }
    }
    const projectItems: LabelItem[] = projects
      .filter((p) => p.state !== 'rejected' && p.state !== 'pending' && PROJECT_POS[p.id])
      .map((p) => ({
        key: p.id,
        x: PROJECT_POS[p.id].x,
        y: PROJECT_POS[p.id].y,
        text: p.name.split(' ').slice(0, 2).join(' '),
        charW: 6.5,
      }))
    return computeLabelPositions(boroughs, issueItems, projectItems)
  }, [issues, projects])

  return (
    <div className={`map-in relative h-full w-full overflow-hidden bg-[#cfe5f0] ${readOnly ? 'pointer-events-none' : ''}`}>
      <svg
        viewBox={vb.box}
        preserveAspectRatio={readOnly ? 'xMidYMid slice' : 'xMidYMid meet'}
        className="h-full w-full"
      >
        <rect x={vb.x} y={vb.y} width={vb.w} height={vb.h} fill="#cfe5f0" />
        <rect
          x={vb.x}
          y={vb.y}
          width={vb.w}
          height={vb.h}
          fill="none"
          pointerEvents="all"
          onClick={() => {
            onSelectBorough(null)
            onSelectProject(null)
          }}
        />
        <path d={OUTSIDE_PATH} fill="#e2ddd2" stroke="#c9c3b6" strokeWidth="1.5" fillRule="evenodd" />
        {BOROUGHS.map((b) => {
          const list = issues[b.id]
          const color = healthColor(list)
          return (
            <path
              key={b.id}
              d={b.path}
              fill={color}
              fillOpacity={selBorough === b.id ? 0.85 : 0.5}
              stroke={selBorough === b.id ? '#1c1917' : '#fff'}
              strokeWidth={selBorough === b.id ? 2.5 : 2}
              className="cursor-pointer transition-all hover:fill-opacity-80"
              onClick={() => {
                onSelectBorough(b.id)
                onSelectProject(null)
              }}
            />
          )
        })}
        {BOROUGHS.map((b) => {
          const p = labels[`b:${b.id}`]
          return (
            <text
              key={`${b.id}-label`}
              x={p.x}
              y={p.y}
              textAnchor="middle"
              className="pointer-events-none"
              fontSize="15"
              fontWeight="800"
              fill="#1c1917"
              paintOrder="stroke"
              stroke="#fff"
              strokeWidth={4}
            >
              {b.name}
            </text>
          )
        })}
        {issues &&
          Object.entries(issues).map(([bid, list]) =>
            list.map((issue) => {
              const pos = ISSUE_POS[issue.id]
              if (!pos) return null
              return (
                <g
                  key={issue.id}
                  className="cursor-pointer"
                  onClick={() => {
                    onSelectBorough(bid as BoroughId)
                    onSelectProject(null)
                  }}
                >
                  <circle
                    cx={pos.x}
                    cy={pos.y}
                    r="7"
                    fill={severityColor(issue.severity)}
                    stroke="#fff"
                    strokeWidth="1.5"
                  />
                  <circle
                    cx={pos.x}
                    cy={pos.y}
                    r="7"
                    fill="none"
                    stroke={severityColor(issue.severity)}
                    strokeWidth="1.5"
                    className="pin-pulse pointer-events-none"
                  />
                  <text
                    x={labels[issue.id].x}
                    y={labels[issue.id].y}
                    textAnchor="middle"
                    fontSize="10"
                    fill="#1c1917"
                    fontWeight="600"
                    paintOrder="stroke"
                    stroke="#fff"
                    strokeWidth={3}
                  >
                    {issue.label}
                  </text>
                </g>
              )
            }),
          )}

        {projects.map((p) => {
          if (p.state === 'rejected' || p.state === 'pending') return null
          const pos = PROJECT_POS[p.id]
          if (!pos) return null
          const color = PROJECT_COLORS[p.state]
          return (
            <g
              key={p.id}
              className="cursor-pointer"
              onClick={() => {
                onSelectProject(p.id)
                onSelectBorough(null)
              }}
              onMouseEnter={() => setHoverProject(p.id)}
              onMouseLeave={() => setHoverProject(null)}
            >
              <rect x={pos.x - 6} y={pos.y - 8} width="12" height="14" fill={color} stroke="#fff" strokeWidth="1.5" />
              {p.state === 'completed' && (
                <text x={pos.x} y={pos.y + 3} textAnchor="middle" fontSize="10" fill="#fff" fontWeight="800">✓</text>
              )}
              {p.state === 'approved' && (
                <text x={pos.x} y={pos.y + 3} textAnchor="middle" fontSize="8" fill="#fff" fontWeight="800">P</text>
              )}
              <text
                x={labels[p.id].x}
                y={labels[p.id].y}
                textAnchor="middle"
                fontSize="10"
                fill="#1c1917"
                fontWeight="600"
                paintOrder="stroke"
                stroke="#fff"
                strokeWidth={3}
              >
                {p.name.split(' ').slice(0, 2).join(' ')}
              </text>
            </g>
          )
        })}
      </svg>

      {!readOnly && activeProject && (
        <div className="pointer-events-none absolute right-2 top-2 z-10 rounded-lg border border-line bg-paper px-3 py-2 text-xs shadow">
          <p className="font-bold text-ink">{activeProject.name}</p>
          <p className="text-gray-600">
            {STATE_LABEL[activeProject.state]} · {activeProject.turnsWorked}/{activeProject.buildTurns} years in
          </p>
        </div>
      )}

      {!readOnly && (
        <div className="legend-in absolute inset-x-2 bottom-2 z-10 flex flex-nowrap items-center justify-center gap-3 whitespace-nowrap rounded-full border border-line bg-white/85 px-4 py-1.5 text-[11px] text-gray-600 shadow backdrop-blur">
          <LegendDot color="#16a34a" label="healthy" />
          <LegendDot color="#ca8a04" label="stressed" />
          <LegendDot color="#dc2626" label="critical" />
          <span className="ml-1">▮ project markers:</span>
          <LegendDot color="#2563eb" label="planned" />
          <LegendDot color="#d97706" label="building" />
          <LegendDot color="#16a34a" label="done" />
        </div>
      )}
    </div>
  )
}

function LegendDot({ color, label }: { color: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className="h-2.5 w-2.5 rounded-full" style={{ background: color }} />
      {label}
    </span>
  )
}