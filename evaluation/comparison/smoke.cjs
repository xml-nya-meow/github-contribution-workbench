// Optional local browser check. No GitHub requests or model calls.
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright')

async function smoke(file,picture) {
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH})
  try {
    const page=await browser.newPage({viewport:{width:1050,height:930},offline:true})
    const errors=[],remote=[]
    page.on('pageerror',err=>errors.push(err.message))
    page.on('request',request=>{ if (!request.url().startsWith('file:')) remote.push(request.url()) })
    await page.goto(pathToFileURL(file).href)
    if (picture) await page.screenshot({path:picture})
    const groups=page.locator('#studies button')
    const counts=[]
    for (const button of await groups.all()) {
      await button.click()
      const repos=page.locator('#repo')
      const n=await repos.locator('option').count()
      assert.ok([12,6,3].includes(n))
      counts.push(n)
      for (const [phase,size] of Object.entries({cold:13,first:16,later:6,total:22})) {
        await page.locator('#phases [value="'+phase+'"]').click()
        for (let i=0;i<n;i++) {
          await repos.selectOption(String(i))
          assert.equal(await page.locator('#detail details').count(),size)
          assert.equal(await page.locator('#detail h3 + p').count(),phase==='cold'?1:phase==='total'?4:2)
          assert.doesNotMatch(await page.locator('main').textContent(),/undefined|NaN|Infinity/)
          const hrefs=await page.locator('#detail .links a').evaluateAll(xs=>xs.map(x=>x.href))
          assert.ok(hrefs.every(url=>/^https:\/\/github\.com\/[^/]+\/[^/]+\/blob\/[a-f0-9]{40}\/.+#L\d+/.test(url)))
        }
      }
      await repos.selectOption('0')
      await page.locator('#detail summary').first().click()
      assert.equal(await page.locator('#detail details[open]').count(),1)
      await page.locator('#costs').evaluate(node=>{node.parentElement.open=true})
      for (const width of [320,390,736,1050]) {
        await page.setViewportSize({width,height:820})
        const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>window.innerWidth)
        assert.equal(overflow,false,'Page overflow at '+width)
      }
      await page.emulateMedia({colorScheme:'dark'})
    }
    assert.ok(counts.length)
    assert.deepEqual(counts,[12,6,3].slice(0,counts.length))
    assert.deepEqual(errors,[])
    assert.deepEqual(remote,[])
    console.log('Offline comparison verified for',counts.join(' and '),'repositories in all four windows')
  } finally {
    await browser.close()
  }
}
smoke(...process.argv.slice(2)).catch(err=>{console.error(err);process.exitCode=1})
