// Opt-in study. Store local raw answers outside the checkout for blind review.
// The public report contains timings and source pointers, never the raw response.
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
import {analyze,reading} from '../../extension/core/reading.mjs'
import {dimensions} from '../../extension/core/semantic.mjs'
import {askCodex} from '../../scripts/codex.mjs'
import {order,score} from './score.mjs'

const [manifest,corpus,out,flag]=process.argv.slice(2)
if (!manifest || !corpus || !out || flag!=='--run') throw Error('Provide manifest, corpus, new output directory and --run')
const cases=JSON.parse(await readFile(manifest,'utf8'))
const model='gpt-6.3-astra'
const inputs=[]
const seen=new Set()
for (const spec of cases) {
  const {repo,rev,files,digests,checks}=spec
  assert.match(repo,/^[\w-]+\/[\w.-]+$/)
  assert.match(rev,/^[a-f0-9]{40}$/)
  const owner=repo.split('/')[0].toLowerCase()
  assert.ok(!seen.has(owner))
  seen.add(owner)
  const docs=[]
  for (const path of files) {
    assert.ok(!path.split('/').some(p=>!p || p==='.' || p==='..') && !/[\\:]/.test(path))
    const bytes=await readFile(resolve(corpus,repo,path))
    assert.equal(createHash('sha256').update(bytes).digest('hex'),digests[path])
    docs.push({repo,rev,path,text:new TextDecoder('utf-8',{fatal:true}).decode(bytes),
      type:/contributing/i.test(path)?'guide':/agents\.md$/i.test(path)?'agents':'policy'})
  }
  assert.equal(new Set(checks.map(c=>c.key)).size,checks.length)
  for (const c of checks) {
    const file=docs.find(d=>d.path===c.path)
    assert.ok(dimensions.includes(c.key) && c.line>0 && file && c.line<=file.text.split('\n').length)
  }
  assert.ok(docs.reduce((n,d)=>n+d.text.length,0)<=90000)
  inputs.push(docs)
}
await mkdir(out)
for (const [i,docs] of inputs.entries()) {
  const {repo,checks}=cases[i]
  for (const mode of order(i)) {
    const path=resolve(out,i+'-'+mode+'.json')
    const start=performance.now()
    let trial,failed=false
    try {
      trial=await analyze(docs,mode,prompt=>askCodex(prompt,{model}))
    } catch {
      failed=true
      const packet=await reading(docs,mode)
      trial={packet,result:{findings:[]},report:{accepted:[],rejected:[],coverage:[packet.included,packet.total]},
        cost:{tokens:null,totalMs:performance.now()-start,promptChars:packet.prompt.length}}
    }
    const measured=score(checks,trial)
    await writeFile(path,JSON.stringify({repo,mode,model,failed,...measured,report:trial.report,result:trial.result}),{flag:'wx'})
    console.log(i+1,mode,failed?'FAILED':'ok',Math.round(measured.cost.totalMs))
  }
}
