import puppeteer from 'puppeteer-core'

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: true,
  args: ['--no-sandbox'],
})
const page = await browser.newPage()
const errors: string[] = []
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
page.on('pageerror', (e) => errors.push(String(e)))

await page.goto('http://localhost:4173/', { waitUntil: 'networkidle0' })

async function clickText(sel: string, text: string) {
  const ok = await page.evaluate(
    (s, t) => {
      const el = [...document.querySelectorAll<HTMLElement>(s)].find((e) => e.textContent?.includes(t))
      if (el) {
        el.click()
        return true
      }
      return false
    },
    sel,
    text,
  )
  if (!ok) throw new Error('not found: ' + text)
}

const title = await page.$eval('h1', (e) => e.textContent)
console.log('title:', title)

await clickText('button', 'Begin')
await page.waitForFunction(() => document.body.textContent?.includes('City Briefing'))
await clickText('button', 'Begin Fiscal Year 2020')
await page.waitForFunction(() => document.body.textContent?.includes('COVID revenue collapse'))
console.log('event:', await page.$eval('h2', (e) => e.textContent))
await page.evaluate(() => {
  const btns = [...document.querySelectorAll('button')]
  const choice = btns.find((b) => b.textContent?.trim().length > 0 && !b.textContent?.includes('End the year'))
  if (choice) choice.click()
})

await page.waitForFunction(() => document.body.textContent?.includes('You chose'))
console.log('crisis result shown')
await clickText('button', 'Continue to planning')

await page.waitForFunction(() => document.body.textContent?.includes('Citywide'))
console.log('single-page plan:', (await page.$$('input[type=range]')).length, 'sliders,', (await page.$$('svg')).length, 'svg')

await clickText('button', 'Projects')
const approveBtn = await page.evaluate(() => {
  const b = [...document.querySelectorAll('button')].find((x) => x.textContent?.includes('Approve'))
  if (b) {
    b.click()
    return true
  }
  return false
})
console.log(approveBtn ? 'project approved' : 'no affordable project — skipped')

await clickText('button', 'Programs')
await page.waitForFunction(() => document.body.textContent?.includes('Water & flood systems'))
await clickText('button', '+')
await page.waitForFunction(() => document.body.textContent?.includes('·'))
console.log('program built, preview shows deltas')

await clickText('button', 'Tax & Policy')
await page.$eval('input[aria-label="Property tax rate"]', (el: HTMLInputElement) => {
  const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')!.set!
  setter.call(el, '1.5')
  el.dispatchEvent(new Event('input', { bubbles: true }))
  el.dispatchEvent(new Event('change', { bubbles: true }))
})
console.log('lever set')

await clickText('button', 'End the year')
await page.waitForFunction(() => document.body.textContent?.includes('Year 2020 in Review'))
console.log('recap:', await page.$eval('h2', (e) => e.textContent))

await clickText('button', 'Start 2021')
for (let i = 0; i < 6; i++) {
  const hasPlan = await page.evaluate(() =>
    [...document.querySelectorAll('button')].some((b) => b.textContent?.includes('Continue to planning')),
  )
  if (hasPlan) break
  await page.evaluate(() => {
    const btns = [...document.querySelectorAll('button')]
    const choice = btns.find((b) => b.textContent !== 'End the year' && b.textContent !== 'Start 2021')
    if (choice) choice.click()
  })
  await new Promise((r) => setTimeout(r, 300))
}
await clickText('button', 'Continue to planning')

await clickText('button', 'Reports')
await page.waitForSelector('.recharts-responsive-container')
console.log('charts render')
await page.screenshot({ path: '/tmp/nycfs-map.png' })

await clickText('button', 'Brooklyn')
await page.waitForFunction(() => document.body.textContent?.includes('Health'))
console.log('borough panel ok')
await page.screenshot({ path: '/tmp/nycfs-map2.png' })

await browser.close()
console.log('console errors:', errors.length ? errors : 'none')