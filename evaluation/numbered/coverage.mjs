import sample from './sample.json' with {type:'json'}
import {makeReading} from '../../extension/core/demand.mjs'
import {readFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'

// The scored trial uses the last input. Reconstruct first-pass coverage
// independently, including trials that subsequently requested full text.
const [folder]=process.argv.slice(2)
if (!folder) throw Error('Supply the pinned corpus directory')
const totals={}
const add=(kind,selected)=>{
  const counter=totals[kind]??={seen:0,total:0}
  counter.total++
  if (selected) counter.seen++
}
for (const {repo,rev,checks,files,digests} of sample) {
  const docs=await Promise.all(files.map(async path=>{
    const raw=await readFile(resolve(folder,repo,path))
    assert.equal(createHash('sha256').update(raw).digest('hex'),digests[path])
    return {repo,rev,path,text:new TextDecoder().decode(raw),
      type:/contributing/i.test(path)?'guide':/agents\.md$/i.test(path)?'agents':'policy'}
  }))
  const packets=await Promise.all(['full','demand'].map(mode=>makeReading(docs,mode)))
  const has=({path,line},i=1)=>packets[i].files.find(f=>f.path===path).chunks
    .some(c=>c.start<=line && line<c.start+c.lines.length)
  const lost=[]
  for (const c of checks) {
    add('primary',has(c))
    for (const p of c.required) {
      assert.ok(has(p,0),repo+' '+p.path+' L'+p.line+' outside visible text')
      add(p.kind,has(p))
      if (!has(p)) lost.push(c.key+' '+p.kind+' '+p.path+' L'+p.line)
    }
    add('complete',c.required.every(p=>has(p)))
  }
  console.log(repo,packets.map(p=>p.prompt.length),lost)
}
console.log(totals)
