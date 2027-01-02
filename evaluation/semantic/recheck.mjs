// Offline replay of the original, unredacted local runs. No additional inference.
import {readFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
import sample from './sample.json' with {type:'json'}
import {arms} from './score.mjs'
import {reading} from '../../extension/core/reading.mjs'
import {remember,recall} from '../../extension/core/reuse.mjs'

const [corpus,folder]=process.argv.slice(2)
if (!folder) throw Error('Provide the local corpus and raw results directories')
for (const arm of arms) {
  let replayed=0,claims=0,rejectedChange=0,ms=0
  for (const [i,{repo,rev,files}] of sample.entries()) {
    const docs=await Promise.all(files.map(async path=>({
      repo,rev,path,text:new TextDecoder().decode(await readFile(resolve(corpus,repo,path))),
      type:/contributing/i.test(path)?'guide':/agents\.md$/i.test(path)?'agents':'policy'
    })))
    const trial=JSON.parse(await readFile(resolve(folder,i+'-'+arm+'.json'),'utf8'))
    assert.equal(trial.repo,repo)
    const saved=remember(trial.report)
    if (!saved) continue
    const start=performance.now()
    const packet=await reading(docs,arm)
    const rebuilt=recall(packet,saved)
    ms+=performance.now()-start
    assert.deepEqual(rebuilt.accepted,trial.report.accepted)
    assert.deepEqual(rebuilt.unknown,trial.report.unknown)
    assert.deepEqual(rebuilt.coverage,trial.report.coverage)
    claims+=rebuilt.accepted.length
    replayed++
    const changed=docs.map((d,index)=>index?d:{...d,text:d.text+'\nUpdated.'})
    assert.equal(recall(await reading(changed,arm),saved),undefined)
    rejectedChange++
  }
  console.log({arm,replayed,claims,rejectedChange,ms})
}
