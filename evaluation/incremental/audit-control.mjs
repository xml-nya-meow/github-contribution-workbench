// Historical regression only. Requires the original private raw trials,
// their pinned public corpus and a trusted export of revision 445b6e1.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {inspect,makeReading} from '../../extension/core/demand.mjs'
import {reviewRequest,reviewSchema,reviewResults} from '../../extension/core/support.mjs'
import {withCodex} from '../../scripts/session.mjs'
import {model} from './trial.mjs'
import {sources} from './source.mjs'
import previous from '../numbered/sample.json' with {type:'json'}
import stored from '../numbered/results.json' with {type:'json'}

const [root,original,exported,flag]=process.argv.slice(2)
if (!root || !original || !exported || flag && flag!=='--codex') {
  throw Error('Pass older corpus, historical raw trials, trusted exported source directory and optionally --codex')
}
const old=await import(pathToFileURL(resolve(exported,'extension/core/support.mjs')))
const compact=(docs,report)=>reviewRequest(docs,report,{deduplicate:true})
const data=[]
for (const [i,row] of previous.entries()) {
  const docs=await sources(root,row)
  const trial=JSON.parse(await readFile(resolve(original,i+'-full.json')))
  assert.equal(row.repo,trial.repo)
  const actual=inspect(await makeReading(docs,'full'),trial.result)
  for (const finding of trial.report.accepted) {
    assert.deepEqual(actual.accepted.find(f=>f.action===finding.action),finding)
  }
  const lengths=[old.reviewRequest,compact].map(fn=>fn(docs,trial.report).length)
  data.push({i,docs,lengths,report:trial.report})
}
data.sort((a,b)=>a.lengths[0]-b.lengths[0])
const ranks=[0,3,6,9]
if (!flag) {
  console.log(JSON.stringify(data.map(({i,lengths},rank)=>({repo:previous[i].repo,lengths,control:ranks.includes(rank)}))))
} else {
  for (const [j,rank] of ranks.entries()) {
    const {i,docs,report}=data[rank]
    const baseline=stored[i].full.rows
    for (const method of j%2?['compact','original']:['original','compact']) {
      const start=performance.now()
      const prompt=(method==='original'?old.reviewRequest:compact)(docs,report)
      const {result,tokens}=await withCodex(async server=>(await server.start()).ask(prompt,reviewSchema),{model})
      const rows=reviewResults(report,result).map(({action,outcome})=>{
        const earlier=baseline.find(r=>r.action===action)?.grade
        assert.ok(earlier)
        return {action,earlier,outcome}
      })
      console.log(JSON.stringify({repo:previous[i].repo,method,chars:prompt.length,tokens,ms:performance.now()-start,rows}))
    }
  }
}
