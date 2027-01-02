import assert from 'node:assert/strict'
import test from 'node:test'
import {readFile} from 'node:fs/promises'
import long from '../evaluation/continued/roster.json' with {type:'json'}
import final from '../evaluation/followup/roster.json' with {type:'json'}
import previous from '../evaluation/incremental/roster.json' with {type:'json'}
import older from '../evaluation/numbered/sample.json' with {type:'json'}
import semantic from '../evaluation/semantic/sample.json' with {type:'json'}

for (const [study,sample,n] of [['continued',long,6],['followup',final,3]]) {
test(study+' uses a disjoint pinned sample in the declared order',async()=>{
  const plan=await readFile(new URL('../evaluation/'+study+'/protocol.md',import.meta.url),'utf8')
  const known=[...previous,...older,...semantic]
  if (study==='followup') known.push(...long)
  for (const group of ['A','B','C','D','E']) {
    for (const type of ['policies',...('ABC'.includes(group)?['pairs']:[])]) {
      const dir='../evaluation/blind/'+group+'/'+type+'.json'
      known.push(...JSON.parse(await readFile(new URL(dir,import.meta.url),'utf8')))
    }
  }
  const owner=row=>row.repo.split('/')[0].toLowerCase()
  const owners=new Set(known.map(owner)),digests=new Set()
  let pos=-1
  assert.equal(sample.length,n)
  for(const r of sample) {
    assert.ok(plan.indexOf('. '+r.repo+'\n')>pos)
    pos=plan.indexOf('. '+r.repo+'\n')
    assert.equal(owners.has(owner(r)),false)
    owners.add(owner(r))
    assert.match(r.rev,/^[a-f0-9]{40}$/)
    for (const file of r.files) {
      assert.match(r.digests[file],/^[a-f0-9]{64}$/)
      assert.ok(!digests.has(r.digests[file]))
      digests.add(r.digests[file])
    }
    assert.equal(r.issues.length,3)
    assert.equal(new Set(r.issues.map(t=>t.number)).size,3)
    assert.deepEqual(new Set(r.issues.map(t=>t.state)),new Set(['closed','open']))
    for (const t of r.issues) {
      assert.match(t.facts,/^[a-f0-9]{64}$/)
      assert.deepEqual(Object.keys(t).sort(),['assigned','facts','labels','number','state','updatedAt'])
    }
  }
})
}
