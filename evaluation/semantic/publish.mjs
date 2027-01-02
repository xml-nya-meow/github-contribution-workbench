// Join an independent, arm-blind review. Only publish allowlisted fields.
// Inspect the reviewer notes before sharing the resulting file.
import assert from 'node:assert/strict'
import {readFile,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {arms} from './score.mjs'
import sample from './sample.json' with {type:'json'}

const [folder,dest]=process.argv.slice(2)
if (!folder || !dest) throw Error('Specify the local results directory and a new output file')
const read=async path=>JSON.parse(await readFile(resolve(folder,path),'utf8'))
const seen=new Map()
for (let g=1;g<=3;g++) {
  const mapping=await read('map-'+g+'.json')
  const grades=await read('../review-'+g+'/grades.json')
  assert.deepEqual(grades.map(v=>v.id).sort(),Object.keys(mapping).sort())
  for (const {id,grade,note} of grades) {
    const key=JSON.stringify(mapping[id])
    assert.ok(!seen.has(key))
    assert.ok(['supported','partial','unclear','contradicted'].includes(grade))
    assert.ok(typeof note==='string' && note.trim().length>0 && note.length<=600)
    seen.set(key,{grade,note})
  }
}
const pairs=[]
for (const [i,{repo,checks}] of sample.entries()) {
  const pair={repo}
  for (const arm of arms) {
    const trial=await read(i+'-'+arm+'.json')
    assert.equal(trial.repo,repo)
    assert.equal(trial.mode,arm)
    assert.equal(trial.model,'gpt-6.3-astra')
    const {cost,failed,coverage}=trial
    const rows=trial.rows.map(({action,want,raw,status,selected,citations,rejected,anchored})=>{
      assert.equal(want,checks.find(c=>c.key===action)?.status??'unknown')
      const key=JSON.stringify([i,arm,action])
      assert.equal(seen.has(key),status!=='unknown')
      const review=seen.get(key)
      seen.delete(key)
      return {action,want,selected,raw,status,citations,rejected,anchored,...review}
    })
    pair[arm]={failed,coverage,cost,rows}
  }
  pairs.push(pair)
}
assert.equal(seen.size,0)
const json=JSON.stringify(pairs,null,2).replace(/"rows": \[\n(?:.|\n)*?\n      \]/g,text=>{
  const rows=JSON.parse('{'+text+'}').rows
  return '"rows": [\n'+rows.map(r=>'        '+JSON.stringify(r)).join(',\n')+'\n      ]'
})
assert.deepEqual(JSON.parse(json),JSON.parse(JSON.stringify(pairs)))
await writeFile(dest,json+'\n',{flag:'wx'})
