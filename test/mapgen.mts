import fs from 'node:fs'

const geo = JSON.parse(fs.readFileSync('/tmp/nyc-boroughs-simp.geojson', 'utf8'))

const ID: Record<string, string> = {
  'Staten Island': 'statenisland',
  'Brooklyn': 'brooklyn',
  'Queens': 'queens',
  'Manhattan': 'manhattan',
  'Bronx': 'bronx',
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
  const name = f.properties.BoroName
  const id = ID[name]
  if (!id) continue
  const g = f.geometry
  let polygons: number[][][][] = []
  if (g.type === 'Polygon') polygons = [g.coordinates]
  else if (g.type === 'MultiPolygon') polygons = g.coordinates
  for (const poly of polygons) {
    const outer = ringPts(poly[0])
    polys.push({ id, rings: [outer] })
  }
}

let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity
for (const p of polys)
  for (const r of p.rings)
    for (const pt of r) {
      minX = Math.min(minX, pt.x); maxX = Math.max(maxX, pt.x)
      minY = Math.min(minY, pt.y); maxY = Math.max(maxY, pt.y)
    }

const W = 1000
const PAD = 14
const scale = (W - PAD * 2) / (maxX - minX)
const map = (pt: Pt) => ({ x: PAD + (pt.x - minX) * scale, y: PAD + (pt.y - minY) * scale })
const H = PAD * 2 + (maxY - minY) * scale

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

function area(ring: Pt[]) {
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
  const biggest = parts.reduce((a, b) => (area(b.rings[0]) > area(a.rings[0]) ? b : a))
  const c = map(centroid(biggest.rings[0]))
  return { id, path, labelX: c.x, labelY: c.y }
})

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

const out = {
  viewBox: `0 0 ${W.toFixed(0)} ${H.toFixed(0)}`,
  W: +W.toFixed(0),
  H: +H.toFixed(0),
  boroughs,
  neighborhoods: NEIGHBORHOODS.map((n) => ({ name: n.name, ...point(n.lat, n.lng) })),
  issuePos: Object.fromEntries(Object.entries(ISSUE_LOC).map(([k, [la, ln]]) => [k, point(la, ln)])),
  projectPos: Object.fromEntries(Object.entries(PROJECT_LOC).map(([k, [la, ln]]) => [k, point(la, ln)])),
  names: NAMES,
}

fs.writeFileSync('/tmp/nyc-map.json', JSON.stringify(out, null, 1))
console.log('viewBox:', out.viewBox)
for (const b of out.boroughs) console.log(b.id, 'path chars:', b.path.length)
console.log('total path chars:', out.boroughs.reduce((a, b) => a + b.path.length, 0))

const q = (s: string) => `"${s}"`
const ts = `// Generated from NYC Borough Boundaries (public data via NYC Open Data / dwillis-nyc-maps).
// Projection: local equirectangular, viewBox ${out.viewBox}.
import type { BorMapDef } from './types'

export const MAP_VIEWBOX = '0 0 ${out.W} ${out.H}'
export const MAP_W = ${out.W}
export const MAP_H = ${out.H}

export const BOROUGHS: BorMapDef[] = [
${out.boroughs
  .map(
    (b) => `  { id: '${b.id}', name: ${q(out.names[b.id])}, path: ${q(b.path)}, labelX: ${b.labelX}, labelY: ${b.labelY} },`,
  )
  .join('\n')}
]

export interface MapLabel { name: string; x: number; y: number }
export const NEIGHBORHOODS: MapLabel[] = [
${out.neighborhoods.map((n) => `  { name: ${q(n.name)}, x: ${n.x}, y: ${n.y} },`).join('\n')}
]

export const ISSUE_POS: Record<string, { x: number; y: number }> = {
${Object.entries(out.issuePos)
  .map(([k, v]) => `  ${q(k)}: { x: ${v.x}, y: ${v.y} },`)
  .join('\n')}
}

export const PROJECT_POS: Record<string, { x: number; y: number }> = {
${Object.entries(out.projectPos)
  .map(([k, v]) => `  ${q(k)}: { x: ${v.x}, y: ${v.y} },`)
  .join('\n')}
}
`
fs.writeFileSync('src/mapData.ts', ts)
console.log('wrote src/mapData.ts', ts.length, 'bytes')
