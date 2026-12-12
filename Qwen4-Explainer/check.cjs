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
   if(f==='math.html'){
    for(const [id,v] of [['sm-a','2'],['sm-b','1'],['sm-c','0'],['sm-t','1']])await page.locator('#'+id).fill(v)
    assert.match(await page.innerText('#sm-bars'),/66\.5%/)
    for(const [query,row,column] of [
     ['1,0','[5, 7]','[5, 2]'],
     ['0,1','[2, -1]','[7, -1]'],
     ['0.6,0.8','[4.6, 3.4]','[8.6, 0.4]']
    ]){
     await page.selectOption('#memory-query',query)
     assert.ok((await page.innerText('#memory-row')).includes(row))
     assert.ok((await page.innerText('#memory-column')).includes(column))
    }
    await page.fill('#dot-aa','0')
    await page.fill('#dot-ab','80')
    assert.match(await page.innerText('#dot-res'),/positive alignment/)
    await page.fill('#sh-n','2048')
    await page.fill('#sh-p','256')
    await page.fill('#sh-k','100')
    assert.match(await page.innerText('#shape-out'),/undefined/)
    assert.doesNotMatch(await page.innerText('#shape-cost'),/transpose/)
    await page.fill('#sh-p','2048')
    assert.match(await page.innerText('#shape-cost'),/transpose B for 100/)
   }
   if(f==='networks.html'){
    await page.locator('#gd-lr').fill('0.5');await page.click('#gd-step')
    assert.match(await page.innerText('#gd-state'),/w = 3\.000/)
    await page.fill('#gd-lr','0.9')
    await page.click('#gd-step')
    assert.match(await page.innerText('#gd-state'),/w = 6\.200/)
    assert.match(await page.innerText('#gd-factor'),/−0\.80 and the distance .* = 0\.80/)
    await page.fill('#dp-n','40')
    await page.fill('#dp-g','1.2')
    assert.match(await page.innerText('#dp-plain'),/1469\.7716/)
    for(const [slope,expected] of [['0','unchanged'],['0.2','1469.7716'],['-0.2','nearly vanishes'],['-1','cancels']]){
     await page.fill('#dp-r',slope)
     assert.ok((await page.innerText('#dp-res')).includes(expected))
    }
   }
   if(f==='sequences.html'){
    await page.selectOption('#ng-prev','bank')
    assert.match(await page.innerText('#ng-bars'),/2\/3/)
    await page.locator('#cost-l').fill('20')
    assert.equal(await page.innerText('#cost-kv'),'160.0 GiB')
   }
   if(f==='systems.html'){
    await page.fill('#mem-params','35')
    assert.match(await page.innerText('#mem-out'),/65\.2 GiB/)
    await page.locator('#rf-b').fill('0')
    assert.match(await page.innerText('#rf-time'),/558 tokens\/s/)
    await page.fill('#rf-b','8')
    for(const [mode,intensity,ridge,bound,rate] of [
     ['2',256,295,'memory','142,933'],
     ['1',512,591,'memory','285,867'],
     ['w8',512,295,'compute','164,833'],
     ['0.5',1024,295,'compute','164,833'],
     ['0.5625',910.22,295,'compute','164,833']
    ]){
     await page.selectOption('#rf-fmt',mode)
     const label=await page.innerText('#rf-int')
     assert.ok(label.includes(`Intensity ${intensity} FLOP/byte vs ridge ${ridge}`),label)
     assert.ok(label.includes(bound+'-bound'),label)
     assert.ok((await page.innerText('#rf-time')).includes(rate+' tokens/s'))
    }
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
