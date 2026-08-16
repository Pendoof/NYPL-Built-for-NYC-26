import puppeteer from 'puppeteer-core'
import fs from 'node:fs'
import zlib from 'node:zlib'

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ['--no-sandbox'] })
const page = await browser.newPage()
const errors: string[] = []
page.on('pageerror', (e) => errors.push(String(e)))

await page.goto('http://localhost:4173/', { waitUntil: 'networkidle0' })
const click = async (sel: string, text: string) => {
  const ok = await page.evaluate((s, t) => {
    const el = [...document.querySelectorAll<HTMLElement>(s)].find((e) => e.textContent?.includes(t))
    if (el) { el.click(); return true }
    return false
  }, sel, text)
  if (!ok) throw new Error('not found: ' + text)
}

await click('button', 'Begin')
await page.waitForFunction(() => document.body.textContent?.includes('City Briefing'))
await click('button', 'Begin Fiscal Year 2020')
await page.waitForFunction(() => document.body.textContent?.includes('COVID revenue collapse'))
await page.evaluate(() => {
  const btns = [...document.querySelectorAll('button')]
  const choice = btns.find((b) => b.textContent?.trim().length > 0 && !b.textContent?.includes('End the year'))
  if (choice) choice.click()
})
await page.waitForFunction(() => document.body.textContent?.includes('Continue to planning'), { timeout: 30000 }).catch(() => {})
await click('button', 'Continue to planning')
await page.waitForFunction(() => document.body.textContent?.includes('Citywide') || document.body.textContent?.includes('Overall'))
await page.waitForFunction(() => document.querySelector('svg path'))

const geo = await page.evaluate(async () => {
  // wait for the map svg to render
  for (let i = 0; i < 50 && !document.querySelector('svg path'); i++) await new Promise((r) => setTimeout(r, 200))
  const svg = document.querySelector('svg')!
  const bboxes = [...svg.querySelectorAll('path')].map((p) => {
    const r = (p as SVGPathElement).getBBox()
    return { id: p.getAttribute('key') ?? p.getAttribute('d')!.slice(0, 10), x: r.x, y: r.y, w: r.width, h: r.height }
  })
  const circles = svg.querySelectorAll('circle').length
  const rects = svg.querySelectorAll('rect').length
  const texts = svg.querySelectorAll('text').length
  return { bboxes, circles, rects, texts }
})

const el = await page.$('svg')
const clip = await el!.boundingBox()
await page.screenshot({ path: '/tmp/nycfs-detailed-map.png', clip: { x: clip.x, y: clip.y, width: clip.width, height: clip.height } })

function decodePNG(buf: Buffer) {
  let pos = 8
  let width = 0, height = 0, colorType = 0
  while (pos < buf.length) {
    const len = buf.readUInt32BE(pos)
    const type = buf.toString('ascii', pos + 4, pos + 8)
    if (type === 'IHDR') {
      width = buf.readUInt32BE(pos + 8)
      height = buf.readUInt32BE(pos + 12)
      colorType = buf[pos + 17]
    } else if (type === 'IDAT') break
    pos += 12 + len
  }
  const chunks: Buffer[] = []
  while (pos < buf.length) {
    const len = buf.readUInt32BE(pos)
    const type = buf.toString('ascii', pos + 4, pos + 8)
    if (type === 'IDAT') chunks.push(buf.subarray(pos + 8, pos + 8 + len))
    if (type === 'IEND') break
    pos += 12 + len
  }
  const raw = zlib.inflateSync(Buffer.concat(chunks))
  const bpp = colorType === 6 ? 4 : 3
  const stride = width * bpp
  const out = Buffer.alloc(height * stride)
  let inOff = 0
  for (let y = 0; y < height; y++) {
    const filter = raw[inOff++]
    const lineStart = y * stride
    for (let x = 0; x < stride; x++) {
      const cur = raw[inOff + x]
      const left = x >= bpp ? out[lineStart + x - bpp] : 0
      const up = y > 0 ? out[lineStart - stride + x] : 0
      const upleft = x >= bpp && y > 0 ? out[lineStart - stride + x - bpp] : 0
      let v = cur
      if (filter === 1) v = (cur + left) & 0xff
      else if (filter === 2) v = (cur + up) & 0xff
      else if (filter === 3) v = (cur + ((left + up) >> 1)) & 0xff
      else if (filter === 4) {
        const p = left + up - upleft
        const pa = Math.abs(p - left), pb = Math.abs(p - up), pc = Math.abs(p - upleft)
        const pred = pa <= pb && pa <= pc ? left : pb <= pc ? up : upleft
        v = (cur + pred) & 0xff
      }
      out[lineStart + x] = v
    }
    inOff += stride
  }
  return { width, height, data: out, bpp }
}

const png = decodePNG(fs.readFileSync('/tmp/nycfs-detailed-map.png'))
const sample = (x: number, y: number) => {
  x = Math.max(0, Math.min(png.width - 1, x))
  y = Math.max(0, Math.min(png.height - 1, y))
  const off = (y * png.width + x) * png.bpp
  return [png.data[off], png.data[off + 1], png.data[off + 2]]
}
const hist: Record<string, number> = {}
const step = Math.max(1, Math.floor(Math.min(png.width, png.height) / 120))
for (let y = 0; y < png.height; y += step) {
  for (let x = 0; x < png.width; x += step) {
    const [r, g, b] = sample(x, y)
    if (r > 235 && g > 235 && b > 235) continue
    const key = `${r >> 4},${g >> 4},${b >> 4}`
    hist[key] = (hist[key] ?? 0) + 1
  }
}

const byCount = Object.entries(hist).sort((a, b) => b[1] - a[1]).slice(0, 14)
console.log('top colors (r,g,b bucket -> count):')
for (const [k, v] of byCount) console.log('  ', k, v)

// sanity: water + surrounding grey context land + streets should all render
// #cfe5f0 -> 12,14,15  ;  #bcd9ee -> 11,13,14  ;  #e2ddd2 (grey land) -> 14,13,13
const waterish = (hist['12,14,15'] ?? 0) + (hist['11,13,14'] ?? 0)
const greyLand = hist['14,13,13'] ?? 0
console.log('water buckets total:', waterish)
console.log('grey context buckets:', greyLand)
console.log('circles (issue pins):', geo.circles - 1, '| marker rects:', geo.rects - 1, '| texts:', geo.texts)

const names = geo.bboxes.map((b) => b.id)
console.log('path count:', geo.bboxes.length, 'first ids:', names.slice(0, 5).join(','))

await browser.close()
console.log('pageerrors:', errors.length ? errors : 'none')
