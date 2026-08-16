import zlib from 'node:zlib'
import fs from 'node:fs'
import puppeteer from 'puppeteer-core'

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'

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

function sample(png: ReturnType<typeof decodePNG>, x: number, y: number) {
  x = Math.max(0, Math.min(png.width - 1, x))
  y = Math.max(0, Math.min(png.height - 1, y))
  const off = (y * png.width + x) * png.bpp
  return [png.data[off], png.data[off + 1], png.data[off + 2]]
}
const hex = (rgb: number[]) => '#' + rgb.map((v) => v.toString(16).padStart(2, '0')).join('')

const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ['--no-sandbox'] })
const page = await browser.newPage()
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
await page.waitForFunction(() => document.body.textContent?.includes('COVID revenue collapse'))
await click('button', 'Deep budget cuts')
await page.waitForFunction(() => document.body.textContent?.includes('City Map'))
await new Promise((r) => setTimeout(r, 400))

const el = await page.$('svg')
const clip = await el!.boundingBox()
await page.screenshot({ path: '/tmp/map-shot.png', clip: { x: clip.x, y: clip.y, width: clip.width, height: clip.height } })

const png = decodePNG(fs.readFileSync('/tmp/map-shot.png'))
console.log('shot size:', png.width, 'x', png.height)

const samples: Record<string, [number, number]> = {
  'top-left (outside land?)': [0.02, 0.06],
  'left-center (NJ?)': [0.08, 0.55],
  'water near SI (west)': [0.22, 0.85],
  'manhattan center': [0.55, 0.57],
  'ocean east': [0.93, 0.55],
  'south water': [0.55, 0.95],
}
for (const [label, [fx, fy]] of Object.entries(samples)) {
  const x = Math.floor(fx * png.width)
  const y = Math.floor(fy * png.height)
  console.log(label, '->', hex(sample(png, x, y)))
}

const hist: Record<string, number> = {}
const step = Math.max(1, Math.floor(Math.min(png.width, png.height) / 120))
for (let y = 0; y < png.height; y += step) {
  for (let x = 0; x < png.width; x += step) {
    const [r, g, b] = sample(png, x, y)
    if (r > 235 && g > 235 && b > 235) continue
    hist[`${r >> 4},${g >> 4},${b >> 4}`] = (hist[`${r >> 4},${g >> 4},${b >> 4}`] ?? 0) + 1
  }
}
console.log('color histogram (r,g,b nibble):')
for (const [k, v] of Object.entries(hist).sort((a, b) => b[1] - a[1]).slice(0, 14)) console.log('  color', k, '->', v)
await browser.close()