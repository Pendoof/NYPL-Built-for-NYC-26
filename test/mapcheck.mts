import fs from 'node:fs'

const m = JSON.parse(fs.readFileSync('/tmp/nyc-map.json', 'utf8'))

function rings(path: string) {
  const polys: number[][][] = []
  let cur: number[][] = []
  const re = /([ML])([\d.]+),([\d.]+)/g
  let mch
  while ((mch = re.exec(path))) {
    if (mch[1] === 'M' && cur.length) {
      polys.push(cur)
      cur = []
    }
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
  rings(m.boroughs.find((b) => b.id === bid).path).some((r) => inRing(x, y, r))

let bad = 0
for (const b of m.boroughs) {
  if (!inBorough(b.id, b.labelX, b.labelY)) {
    console.log('BAD label:', b.id, 'at', b.labelX, b.labelY)
    bad++
  }
}
for (const [id, pos] of Object.entries(m.issuePos)) {
  const prefix = id.split('-')[0]
  const bid = { mh: 'manhattan', bk: 'brooklyn', qn: 'queens', bx: 'bronx', si: 'statenisland' }[prefix]
  const ok = inBorough(bid, pos.x, pos.y)
  if (!ok) {
    console.log('BAD issue:', id, '->', bid, pos)
    bad++
  }
}
for (const [id, pos] of Object.entries(m.projectPos)) {
  const bid = id.split('-')[1]
  if (bid === 'subway') {
    if (!inBorough('bronx', pos.x, pos.y)) { console.log('BAD proj: p-subway not in bronx', pos); bad++ }
    continue
  }
  if (bid === 'hospital') {
    if (!inBorough('bronx', pos.x, pos.y)) { console.log('BAD proj: p-hospital not in bronx', pos); bad++ }
    continue
  }
  if (bid === 'precinct') {
    if (!inBorough('manhattan', pos.x, pos.y)) { console.log('BAD proj: p-precinct not in manhattan', pos); bad++ }
    continue
  }
  if (bid === 'housing') {
    if (!inBorough('brooklyn', pos.x, pos.y)) { console.log('BAD proj: p-housing not in brooklyn', pos); bad++ }
    continue
  }
  if (bid === 'flood') {
    if (!inBorough('statenisland', pos.x, pos.y)) { console.log('BAD proj: p-flood not in si', pos); bad++ }
    continue
  }
  if (bid === 'schools') {
    if (!inBorough('queens', pos.x, pos.y)) { console.log('BAD proj: p-schools not in queens', pos); bad++ }
    continue
  }
}
console.log(bad === 0 ? 'ALL LABELS + PINS INSIDE CORRECT BOROUGHS' : `${bad} problems`)
