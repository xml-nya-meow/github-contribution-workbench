// Diagnostic only. Revalidate saved answers locally. Never rewrite scores.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {createHash} from 'node:crypto'
import {makeReading,inspect} from '../../extension/core/demand.mjs'
import {savedJudgment,checkJudgment} from '../../extension/core/judgment.mjs'
import sample from './sample.json' with {type:'json'}

const [folder,trials]=process.argv.slice(2)
if (!trials) throw Error('Supply the pinned corpus and unredacted run directories')
for (const mode of ['full','demand']) {
  let retained=0,additional=0,rejected=0,failed=0
  for (const [i,{repo,rev,files,digests}] of sample.entries()) {
    const run=JSON.parse(await readFile(resolve(trials,i+'-'+mode+'.json'),'utf8'))
    assert.equal(run.repo,repo)
    if (run.failed) {failed++;continue}
    const docs=await Promise.all(files.map(async path=>{
      const raw=await readFile(resolve(folder,repo,path))
      assert.equal(createHash('sha256').update(raw).digest('hex'),digests[path])
      return {repo,rev,path,text:new TextDecoder().decode(raw),
        type:/contributing/i.test(path)?'guide':/agents\.md$/i.test(path)?'agents':'policy'}
    }))
    const current=run.cost.expanded?'full':mode
    const packet=await makeReading(docs,current)
    const next=inspect(packet,run.result)
    for (const prior of run.report.accepted) {
      assert.deepEqual(next.accepted.find(r=>r.action===prior.action),prior)
      retained++
    }
    additional+=next.accepted.length-run.report.accepted.length
    rejected+=next.rejected.length
    const saved=savedJudgment(next)
    if (saved) {
      assert.deepEqual(checkJudgment(packet,saved).accepted,next.accepted)
      const changed=await makeReading(docs.map((d,j)=>j?d:{...d,text:d.text+'\nUpdated.'}),current)
      assert.throws(()=>checkJudgment(changed,saved),/Snapshot mismatch/)
    }
  }
  console.log({mode,retained,additional,rejected,failed})
}
