export interface Rng {
  next: () => number
  int: (min: number, max: number) => number
  range: (r: [number, number]) => number
  gauss: (lo: number, hi: number) => number
  pick: <T>(arr: T[]) => T
  pickN: <T>(arr: T[], n: number) => T[]
  chance: (p: number) => boolean
}

function mulberry32(seed: number) {
  let a = seed >>> 0
  return function () {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function createRng(seed: number): Rng {
  const next = mulberry32(seed)
  return {
    next,
    int: (min, max) => Math.floor(next() * (max - min + 1)) + min,
    range: ([lo, hi]) => lo + next() * (hi - lo),
    gauss: (lo, hi) => {
      const u1 = Math.max(next(), 1e-12)
      const u2 = next()
      const mean = (lo + hi) / 2
      const sd = (hi - lo) / 6
      return mean + sd * Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2)
    },
    pick: <T>(arr: T[]) => arr[Math.floor(next() * arr.length)],
    pickN: <T>(arr: T[], n: number): T[] => {
      const copy = [...arr]
      const out: T[] = []
      for (let i = 0; i < n && copy.length > 0; i++) {
        out.push(copy.splice(Math.floor(next() * copy.length), 1)[0])
      }
      return out
    },
    chance: (p) => next() < p,
  }
}

export function randomSeed(): number {
  return Math.floor(Math.random() * 0x100000000) >>> 0
}
