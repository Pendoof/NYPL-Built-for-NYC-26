import fs from 'node:fs'

const geo = JSON.parse(fs.readFileSync('/tmp/nyc-boroughs-simp.geojson', 'utf8'))
const land = JSON.parse(fs.readFileSync('/tmp/landpoly/nyc_land.geojson', 'utf8'))

const ID: Record<string, string> = {
  'Staten Island': 'statenisland',
  Brooklyn: 'brooklyn',
  Queens: 'queens',
  Manhattan: 'manhattan',
  Bronx: 'bronx',
}

const lat0 = 40.7
const lon0 = -74.0
const K = 111320
const proj = (lat: number, lng: number) => ({
  x: Math.cos((lat0 * Math.PI) / 180) * (lng - lon0) * K,
  y: -(lat - lat0) * K,
})

type Pt = { x: number; y: number }

function ringPts(ring: number[][][]): Pt[] {
  return ring.map(([x, y]) => proj(y, x))
}

const polys: { id: string; rings: Pt[][] }[] = []
for (const f of geo.features) {
  const id = ID[f.properties.BoroName]
  if (!id) continue
  const g = f.geometry
  let polygons: number[][][][] = []
  if (g.type === 'Polygon') polygons = [g.coordinates]
  else if (g.type === 'MultiPolygon') polygons = g.coordinates
  for (const poly of polygons) polys.push({ id, rings: [ringPts(poly[0])] })
}

// ---- frame: fit the boroughs (Staten Island west to Queens east) with buffers that keep
// full surrounding grey context visible: New Jersey west of Staten Island and Long Island
// east of Queens. Vertical buffer stays a bit tighter for north (Bronx/Westchester) and south (SI shore).
// West buffer reaches NJ's urban core (~-25km: Bayonne/Newark/Jersey City); east reaches Nassau County.
let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity
for (const p of polys)
  for (const r of p.rings)
    for (const pt of r) {
      minX = Math.min(minX, pt.x); maxX = Math.max(maxX, pt.x)
      minY = Math.min(minY, pt.y); maxY = Math.max(maxY, pt.y)
    }
const BUFF_X_WEST = 21000
const BUFF_X_EAST = 27000
const BUFF_Y = 16000
minX -= BUFF_X_WEST
maxX += BUFF_X_EAST
minY -= BUFF_Y
maxY += BUFF_Y
const FRAME = { minX, maxX, minY, maxY }
const W = 1000
const PAD = 14
const scale = (W - PAD * 2) / (FRAME.maxX - FRAME.minX)
const map = (pt: Pt) => ({ x: PAD + (pt.x - FRAME.minX) * scale, y: PAD + (pt.y - FRAME.minY) * scale })
const H = PAD * 2 + (FRAME.maxY - FRAME.minY) * scale

function centroid(ring: Pt[]): Pt {
  let a = 0, cx = 0, cy = 0
  for (let i = 0; i < ring.length; i++) {
    const p = ring[i], q = ring[(i + 1) % ring.length]
    const cross = p.x * q.y - q.x * p.y
    a += cross
    cx += (p.x + q.x) * cross
    cy += (p.y + q.y) * cross
  }
  a /= 2
  return { x: cx / (6 * a), y: cy / (6 * a) }
}

function areaOf(ring: Pt[]) {
  let a = 0
  for (let i = 0; i < ring.length; i++) {
    const p = ring[i], q = ring[(i + 1) % ring.length]
    a += p.x * q.y - q.x * p.y
  }
  return Math.abs(a) / 2
}

const boroughs = (['statenisland', 'brooklyn', 'queens', 'manhattan', 'bronx'] as const).map((id) => {
  const parts = polys.filter((p) => p.id === id)
  const path = parts
    .map((p) =>
      p.rings
        .map((r) => {
          const pts = r.map(map)
          const d = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ') + ' Z'
          return d
        })
        .join(' '),
    )
    .join(' ')
  const biggest = parts.reduce((a, b) => (areaOf(b.rings[0]) > areaOf(a.rings[0]) ? b : a))
  const c = map(centroid(biggest.rings[0]))
  return { id, path, labelX: c.x, labelY: c.y }
})

// ---------- helpers ----------

function bbox(pts: Pt[]) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity
  for (const p of pts) {
    if (p.x < x0) x0 = p.x
    if (p.y < y0) y0 = p.y
    if (p.x > x1) x1 = p.x
    if (p.y > y1) y1 = p.y
  }
  return [x0, y0, x1, y1]
}

function dp(pts: Pt[], tol: number): Pt[] {
  if (pts.length < 3) return pts
  const x0 = pts[0].x, y0 = pts[0].y
  const x1 = pts[pts.length - 1].x, y1 = pts[pts.length - 1].y
  const norm = Math.hypot(x1 - x0, y1 - y0) || 1
  let mx = 0, mi = 0
  for (let i = 1; i < pts.length - 1; i++) {
    const d = Math.abs((y1 - y0) * pts[i].x - (x1 - x0) * pts[i].y + x1 * y0 - y1 * x0) / norm
    if (d > mx) { mx = d; mi = i }
  }
  if (mx <= tol) return [pts[0], pts[pts.length - 1]]
  const left = dp(pts.slice(0, mi + 1), tol)
  const right = dp(pts.slice(mi), tol)
  return left.slice(0, -1).concat(right)
}

// DP for closed rings (holding first-to-last closure in mind) so polygons keep area instead of
// collapsing to a line. Splits at the farthest pair, simplifies the two arcs, re-joins.
function dpRing(pts: Pt[], tol: number): Pt[] {
  if (pts.length < 6) return pts
  let a = 0, b = 1, bd = -1
  const n = pts.length
  for (let i = 0; i < n; i++)
    for (let j = i + 1; j < n; j++) {
      const d = (pts[i].x - pts[j].x) ** 2 + (pts[i].y - pts[j].y) ** 2
      if (d > bd) { bd = d; a = i; b = j }
    }
  if (bd < tol * tol) return [pts[0], pts[Math.floor(n / 2)]]
  // arc1 = a..b forward; arc2 = b..a forward wrapping
  const arc1: Pt[] = a <= b ? pts.slice(a, b + 1) : pts.slice(a).concat(pts.slice(0, b + 1))
  const arc2: Pt[] = a <= b ? pts.slice(b).concat(pts.slice(0, a + 1)) : pts.slice(b, a + 1)
  const s1 = dp(arc1, tol)
  const s2 = dp(arc2, tol)
  const out = s1.slice(0, -1).concat(s2.slice(0, -1))
  out.push(out[0])
  return out
}

function pathOf(pts: Pt[]): string {
  return pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ') + (pts.length > 2 ? ' Z' : '')
}

function sutherlandHodgman(ring: Pt[], rect: Pt[]): Pt[] {
  const x0 = rect[0].x, y0 = rect[0].y, x1 = rect[1].x, y1 = rect[1].y
  const clip = [(p: Pt) => p.x >= x0, (p: Pt) => p.x <= x1, (p: Pt) => p.y >= y0, (p: Pt) => p.y <= y1]
  const inter = (a: Pt, b: Pt, k: number): Pt => {
    const dx = b.x - a.x, dy = b.y - a.y
    let t = 0
    if (k === 0) t = (x0 - a.x) / dx
    else if (k === 1) t = (x1 - a.x) / dx
    else if (k === 2) t = (y0 - a.y) / dy
    else t = (y1 - a.y) / dy
    return { x: a.x + t * dx, y: a.y + t * dy }
  }
  let out = ring
  for (let k = 0; k < 4; k++) {
    const np: Pt[] = []
    for (let i = 0; i < out.length; i++) {
      const a = out[i], b = out[(i + 1) % out.length]
      const ain = clip[k](a), bin = clip[k](b)
      if (ain) np.push(a)
      if (ain !== bin) np.push(inter(a, b, k))
    }
    out = np
  }
  return out
}

// ---------- OUTSIDE grey land (detailed OSM land polygons, clipped to a slightly-larger-than-frame rect) ----------

const ER: Pt[] = [
  { x: FRAME.minX - 25000, y: FRAME.minY - 25000 },
  { x: FRAME.maxX + 25000, y: FRAME.maxY + 25000 },
]
// Crop the grey context land to the full frame plus a generous margin on every side, so NJ
// west of Staten Island and Long Island east of Queens stay fully visible.
const CTX_MARGIN = 6000
const ctxMinX = minX - CTX_MARGIN
const ctxMaxX = maxX + CTX_MARGIN
const outsideParts: string[] = []
let outsideDp = 0
for (const f of land.features) {
  const g = f.geometry
  let polygons: number[][][][] = []
  if (g.type === 'Polygon') polygons = [g.coordinates]
  else if (g.type === 'MultiPolygon') polygons = g.coordinates
  for (const poly of polygons) {
    for (const ring of poly) {
      const projected = ring.map(([x, y]) => proj(y, x))
      const [rx0, ry0, rx1, ry1] = bbox(projected)
      if (rx1 < ctxMinX || rx0 > ctxMaxX || ry1 < ER[0].y || ry0 > ER[1].y) continue
      const clipRect: Pt[] = [
        { x: ctxMinX, y: ER[0].y },
        { x: ctxMaxX, y: ER[1].y },
      ]
      const clipped = sutherlandHodgman(projected, clipRect)
      if (clipped.length < 4) continue
      // tolerance is in projected meters (~13 px per 10k m); keep coastlines crisp like the boroughs
      const tol = 16
      const reduced = dpRing(clipped, tol)
      if (reduced.length < 4) continue
      const [cx0, cy0, cx1, cy1] = bbox(reduced)
      if (cx1 - cx0 < 200 || cy1 - cy0 < 200) continue
      outsideDp += reduced.length
      outsideParts.push(pathOf(reduced.map(map)))
    }
  }
}
console.log('OUTSIDE parts:', outsideParts.length, 'reduced pts total:', outsideDp)

// ---------- emit ----------

const NEIGHBORHOODS: { name: string; lat: number; lng: number }[] = [
  { name: 'Midtown', lat: 40.7549, lng: -73.9840 },
  { name: 'Lower Manhattan', lat: 40.7127, lng: -74.0059 },
  { name: 'Upper East Side', lat: 40.7736, lng: -73.9566 },
  { name: 'Harlem', lat: 40.8116, lng: -73.9465 },
  { name: 'Astoria', lat: 40.7644, lng: -73.9235 },
  { name: 'Long Island City', lat: 40.7447, lng: -73.9485 },
  { name: 'Flushing', lat: 40.7675, lng: -73.8331 },
  { name: 'Jamaica', lat: 40.7027, lng: -73.8082 },
  { name: 'Downtown Brooklyn', lat: 40.6938, lng: -73.9900 },
  { name: 'Williamsburg', lat: 40.7081, lng: -73.9571 },
  { name: 'Park Slope', lat: 40.6710, lng: -73.9814 },
  { name: 'Coney Island', lat: 40.5764, lng: -73.9704 },
  { name: 'Mott Haven', lat: 40.8087, lng: -73.9226 },
  { name: 'Riverdale', lat: 40.9009, lng: -73.9099 },
  { name: 'St. George', lat: 40.6439, lng: -74.0739 },
  { name: 'Tottenville', lat: 40.5112, lng: -74.2479 },
]

const ISSUE_LOC: Record<string, [number, number]> = {
  'mh-transit': [40.7549, -73.9840],
  'mh-hosp': [40.7955, -73.9440],
  'mh-homeless': [40.7150, -73.9840],
  'bk-flood': [40.6750, -74.0140],
  'bk-schools': [40.6660, -73.9500],
  'bk-transit': [40.6840, -73.9770],
  'qn-flood': [40.6550, -73.7950],
  'qn-housing': [40.7550, -73.8830],
  'qn-transit': [40.6410, -73.7780],
  'bx-schools': [40.8500, -73.8800],
  'bx-housing': [40.8180, -73.9000],
  'bx-hosp': [40.8420, -73.8650],
  'si-flood': [40.5220, -74.2120],
  'si-safety': [40.6350, -74.1250],
  'si-transit': [40.6439, -74.0740],
}

const PROJECT_LOC: Record<string, [number, number]> = {
  'p-subway': [40.8480, -73.8300],
  'p-housing': [40.6870, -73.9750],
  'p-flood': [40.5300, -74.2050],
  'p-schools': [40.7440, -73.8620],
  'p-precinct': [40.8080, -73.9450],
  'p-hospital': [40.8420, -73.8800],
}

const point = (lat: number, lng: number) => {
  const c = map(proj(lat, lng))
  return { x: +c.x.toFixed(1), y: +c.y.toFixed(1) }
}

const NAMES: Record<string, string> = {
  statenisland: 'Staten Island',
  brooklyn: 'Brooklyn',
  queens: 'Queens',
  manhattan: 'Manhattan',
  bronx: 'The Bronx',
}

const q = (s: string) => `"${s}"`

const ts = `// Generated from real geography: NYC borough boundaries (NYC Open Data / dwillis-nyc-maps) plus
// surrounding state outlines (Natural Earth: NJ, Long Island NY, CT, PA) as grey context land.
// Projection: local equirectangular, viewBox ${W} ${H.toFixed(0)}.
import type { BorMapDef } from './types'

export const MAP_VIEWBOX = '0 0 ${W} ${H.toFixed(0)}'
export const MAP_W = ${W}
export const MAP_H = ${H.toFixed(0)}

export const BOROUGHS: BorMapDef[] = [
${boroughs
  .map(
    (b) => `  { id: '${b.id}', name: ${q(NAMES[b.id])}, path: ${q(b.path)}, labelX: ${b.labelX}, labelY: ${b.labelY} },`,
  )
  .join('\n')}
]

// Grey land surrounding NYC (New Jersey / Long Island NY / Connecticut / Pennsylvania, clipped to the viewport).
export const OUTSIDE_PATH = ${q(outsideParts.join(' '))}

export interface MapLabel { name: string; x: number; y: number }
export const NEIGHBORHOODS: MapLabel[] = [
${NEIGHBORHOODS.map((n) => { const p = point(n.lat, n.lng); return `  { name: ${q(n.name)}, x: ${p.x}, y: ${p.y} },` }).join('\n')}
]

export const ISSUE_POS: Record<string, { x: number; y: number }> = {
${Object.entries(ISSUE_LOC)
  .map(([k, v]) => `  ${q(k)}: { x: ${point(v[0], v[1]).x}, y: ${point(v[0], v[1]).y} },`)
  .join('\n')}
}

export const PROJECT_POS: Record<string, { x: number; y: number }> = {
${Object.entries(PROJECT_LOC)
  .map(([k, v]) => `  ${q(k)}: { x: ${point(v[0], v[1]).x}, y: ${point(v[0], v[1]).y} },`)
  .join('\n')}
}
`
fs.writeFileSync('src/mapData.ts', ts)
const sizes = {
  outside: outsideParts.join(' ').length,
}
console.log('layer char sizes (outside):', sizes.outside)
console.log('total mapData bytes:', ts.length)
console.log('viewBox:', `0 0 ${W} ${H.toFixed(0)}`)
console.log('wrote src/mapData.ts')