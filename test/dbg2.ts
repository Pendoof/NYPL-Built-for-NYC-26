import puppeteer from 'puppeteer-core'
const CHROME='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const b=await puppeteer.launch({executablePath:CHROME,headless:true,args:['--no-sandbox']})
const p=await b.newPage()
await p.goto('http://localhost:4173/',{waitUntil:'networkidle0'})
const click=async(sel:string,text:string)=>{const ok=await p.evaluate((s,t)=>{const el=[...document.querySelectorAll<HTMLElement>(s)].find(e=>e.textContent?.includes(t));if(el){el.click();return true}return false},sel,text);if(!ok)throw new Error('nf '+text)}
await click('button','Begin')
await p.waitForFunction(()=>document.body.textContent?.includes('COVID revenue collapse'))
await click('button','Deep budget cuts')
await p.waitForFunction(()=>document.body.textContent?.includes('City Map'))
await new Promise(r=>setTimeout(r,400))
const info=await p.evaluate(()=>{
  const svg=document.querySelector('svg')!
  const firstPath=svg.querySelector('path')!
  const rect=svg.querySelector('rect')!
  const cs1=getComputedStyle(firstPath)
  const cs2=getComputedStyle(rect)
  return {
    rectFill: rect.getAttribute('fill'),
    pathFill: firstPath.getAttribute('fill'),
    pathOpacity: firstPath.getAttribute('fill-opacity'),
    compRectFill: cs2.fill,
    compPathFill: cs1.fill,
    bodyBg: getComputedStyle(document.body).backgroundColor,
    rootBg: getComputedStyle(document.documentElement).backgroundColor,
    svgW: svg.getAttribute('viewBox'),
  }
})
console.log(JSON.stringify(info,null,1))
await b.close()
