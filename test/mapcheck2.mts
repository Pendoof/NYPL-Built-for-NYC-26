import fs from 'node:fs'

// eslint-disable-next-line no-eval -- eval parses the generated mapData.ts literal arrays
const E = (s: string) => eval(s)

const src = fs.readFileSync('src/mapData.ts', 'utf8')

function grabArr(name: string): string {
  const start = src.indexOf(`export const ${name}:`)
  if (start < 0) throw new Error('no ' + name)
  const pos = src.indexOf('= [', start)
  let depth = 0
  for (let k = pos + 1; k < src.length; k++) {
    if (src[k] === '[') depth++
    else if (src[k] === ']') { depth--; if (depth === 0) return src.slice(pos + 1, k + 1) }
  }
  throw new Error('unclosed ' + name)
}

const BOROUGHS: { id: string; path: string }[] = E('(' + grabArr('BOROUGHS') + ')')

function rings(path: string) {
  const polys: number[][][] = []
  let cur: number[][] = []
  const re = /([ML])([\d.]+),([\d.]+)/g
  let mch
  while ((mch = re.exec(path))) {
    if (mch[1] === 'M' && cur.length) { polys.push(cur); cur = [] }
    cur.push([parseFloat(mch[2]), parseFloat(mch[3])])
  }
  if (cur.length) polys.push(cur)
  return polys
}

function inRing(x: number, y: number, ring: number[][]) {
  let inside = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0], yi = ring[i][1], xj = ring[j][0], yj = ring[j][1]
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside
  }
  return inside
}

const inBorough = (bid: string, x: number, y: number) =>
  rings(BOROUGHS.find((b) => b.id === bid)!.path).some((r) => inRing(x, y, r))

const pos = (name: string) => {
  const mm = src.match(new RegExp(`export const ${name}: Record<string, { x: number; y: number }> = \\{([\\s\\S]*?)\\n\\}`))
  return mm ? mm[1] : ''
}

function parseRecord(block: string) {
  const out: Record<string, { x: number; y: number }> = {}
  const re = /'([^']+)': \{ x: ([\d.]+), y: ([\d.]+) \}/g
  let mch
  while ((mch = re.exec(block))) out[mch[1]] = { x: +mch[2], y: +mch[3] }
  return out
}

let bad = 0
for (const b of BOROUGHS) {
  if (!inBorough(b.id, (b as any).labelX, (b as any).labelY)) { console.log('BAD label:', b.id); bad++ }
}

const ISSUE_POS = parseRecord(pos('ISSUE_POS'))
const PREFIX: Record<string, string> = { mh: 'manhattan', bk: 'brooklyn', qn: 'queens', bx: 'bronx', si: 'statenisland' }
for (const [id, p] of Object.entries(ISSUE_POS)) {
  const bid = PREFIX[id.split('-')[0]]
  if (!inBorough(bid, p.x, p.y)) { console.log('BAD issue:', id, '->', bid, p); bad++ }
}

const PROJECT_POS = parseRecord(pos('PROJECT_POS'))
for (const [id, p] of Object.entries(PROJECT_POS)) {
  const bid = id.split('-')[1]
  if (bid === 'subway' || bid === 'hospital') { if (!inBorough('bronx', p.x, p.y)) { console.log('BAD proj:', id, '-> bronx', p); bad++ } continue }
  if (bid === 'precinct') { if (!inBorough('manhattan', p.x, p.y)) { console.log('BAD proj:', id, '-> manhattan', p); bad++ } continue }
  if (!inBorough(bid, p.x, p.y)) { console.log('BAD proj:', id, '->', bid, p); bad++ }
}

const NEH: { name: string; x: number; y: number }[] = E('(' + grabArr('NEIGHBORHOODS') + ')')
let ninside = 0
for (const n of NEH) {
  if (BOROUGHS.some((b) => inBorough(b.id, n.x, n.y))) ninside++
}
console.log('neighborhood labels within some borough:', ninside, '/', NEH.length)

console.log(bad === 0 ? 'ALL LABELS + PINS INSIDE CORRECT BOROUGHS' : bad + ' FAILURES')