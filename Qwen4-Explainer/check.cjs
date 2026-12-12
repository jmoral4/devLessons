// Optional offline integration check. Run with Playwright and Chromium installed.
const {chromium}=require('playwright'),fs=require('fs'),assert=require('node:assert')
;(async()=>{
 const browser=await chromium.launch(),page=await browser.newPage()
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.setDefaultTimeout(3500)
 for(const width of [1440,390]){
  await page.setViewportSize({width,height:960})
  for(const f of fs.readdirSync('.').filter(f=>f.endsWith('.html'))){
   await page.goto(require('url').pathToFileURL(require('path').resolve(f)).href)
   const {links,warnings,figures}=await page.evaluate(()=>{
    const warnings=[]
    if(document.documentElement.scrollWidth>innerWidth)warnings.push('page overflow')
    for(const section of document.querySelectorAll('details')) section.open=true
    if(document.documentElement.scrollWidth>innerWidth)warnings.push('expanded page overflow')
    for(const el of document.querySelectorAll('main input[type=range],main input[type=number]')){
     el.value=el.max
     el.dispatchEvent(new Event('input',{bubbles:true}))
    }
    for(const svg of document.querySelectorAll('main svg')){
     const boxes=[]
     for(const t of svg.querySelectorAll('text')){
      const r=t.getBoundingClientRect(),s=svg.getBoundingClientRect()
      if(r.left<s.left-2||r.right>s.right+2||r.bottom>s.bottom+2||r.top<s.top-2)warnings.push('clipped '+t.textContent)
      for(const [b,name] of boxes)if(Math.min(r.bottom,b.bottom)-Math.max(r.top,b.top)>3&&Math.min(r.right,b.right)-Math.max(r.left,b.left)>2)warnings.push('overlap '+name+' / '+t.textContent)
      boxes.push([r,t.textContent])
     }
    }
    return {links:[...document.links].filter(a=>a.href.startsWith('file:')).map(a=>a.getAttribute('href')),warnings,figures:document.querySelectorAll('figure').length}
   })
   for(const url of links){
    const [path,id]=url.split('#'),target=path||f
    if(!fs.existsSync(target)||id&&!fs.readFileSync(target,'utf8').includes('id="'+id+'"'))warnings.push(url)
   }
   if(warnings.length)errors.push([f,warnings])
   if(f==='inference.html'){
    assert.match(await page.innerText('#storage'),/20.684/)
    assert.match(await page.innerText('#storage-quant'),/5.996/)
   }
   if(f==='primer.html'){
    assert.equal(await page.innerText('#rprob'),'88.1%')
    await page.selectOption('#clue','-3')
    assert.equal(await page.innerText('#rprob'),'11.9%')
    await page.check('#blind')
    assert.equal(await page.innerText('#rprob'),'50.0%')
    await page.selectOption('#clue','3')
    assert.equal(await page.innerText('#rprob'),'50.0%')
    await page.click('#search')
    await page.fill('#query','spectral stability')
    await page.click('#results a[href="delta.html#delta-stability"]')
    await page.waitForSelector('details[open] #delta-stability')
   }
   if(f==='output.html'){
    await page.locator('#k').focus();await page.keyboard.press('Home');await page.click('#draw')
    assert.match(await page.innerText('#choice'),/Jun/)
   }
   if(f==='index.html'){
    if(process.env.CAPTURE)await page.screenshot({path:'check'+width+'.png'})
    if(width<500){await page.click('#menu');await page.waitForSelector('nav.open');await page.keyboard.press('Escape')}
    await page.click('#advance');await page.waitForSelector('#trace a[href="ple.html"]')
    await page.keyboard.press('/');await page.fill('#query','DeltaNet')
    await page.click('#results a[href="delta.html"]');await page.waitForURL('**/delta.html')
   }
   console.log(width,f,figures)
  }
 }
 await browser.close()
 assert.deepEqual(errors,[])
})().catch(e=>{console.error(e);process.exit(1)})
