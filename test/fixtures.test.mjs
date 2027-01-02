import assert from 'node:assert/strict'
import test from 'node:test'
import {readFile,mkdtemp,mkdir,rm,writeFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fixture,inputs} from '../evaluation/incremental/fixtures.mjs'
import {publicFacts} from '../extension/core/applicability.mjs'
import {sha} from '../evaluation/incremental/source.mjs'
import roster from '../evaluation/incremental/roster.json' with {type:'json'}

test('new owner holdout excludes all previous paired readings and A to E sets',async()=>{
  const owners=new Set()
  const previous=['semantic/sample','numbered/sample',...Array.from('ABCDE',n=>'blind/'+n+'/policies'),
    ...Array.from('ABC',n=>'blind/'+n+'/pairs')]
  for (const file of previous) {
    const url=new URL('../evaluation/'+file+'.json',import.meta.url)
    for(const s of JSON.parse(await readFile(url))) owners.add(s.repo.split('/')[0].toLowerCase())
  }
  assert.equal(roster.length,12)
  const hashes=new Set()
  for (const row of roster) {
    const owner=row.repo.split('/')[0].toLowerCase()
    assert.ok(!owners.has(owner))
    owners.add(owner)
    assert.equal(row.issues.length,3)
    assert.equal(new Set(row.issues.map(i=>i.number)).size,3)
    assert.equal(new Set(row.issues.map(i=>i.state)).size,2)
    for(const i of row.issues) {
      assert.deepEqual(Object.keys(i).sort(),['assigned','facts','labels','number','state','updatedAt'])
      assert.match(i.facts,/^[a-f0-9]{64}$/)
    }
    for (const file of row.files) {
      const hash=row.digests[file]
      assert.match(hash,/^[a-f0-9]{64}$/)
      assert.ok(!hashes.has(hash))
      hashes.add(hash)
    }
  }
})
test('paired replay rejects modified issue facts and changed public source bytes',async t=>{
  const root=await mkdtemp(join(tmpdir(),'source-test-'))
  t.after(()=>rm(root,{recursive:true,force:true}))
  const issue={number:2,labels:null,state:'open',assigned:null}
  const row={repo:'a/b',rev:'3'.repeat(40),branch:'main',files:['doc'],digests:{doc:sha('Hello')},issues:[issue]}
  const facts=publicFacts(fixture(row,issue,'Title'))
  assert.deepEqual([facts.locked,facts.claimed,facts.overlap,facts.assigned,facts.labels],[null,null,null,null,null])
  issue.facts=sha(JSON.stringify(facts))
  await mkdir(join(root,row.repo),{recursive:true})
  const write=(file,text)=>writeFile(join(root,row.repo,file),text)
  await write('doc','Hello')
  await write('titles.json',JSON.stringify({2:'Title'}))
  assert.equal((await inputs(root,row,0)).docs[0].text,'Hello')
  issue.state='closed'
  await assert.rejects(inputs(root,row,0),/Changed issue/)
  issue.state='open'
  await write('doc','Hello\r\n')
  await assert.rejects(inputs(root,row,0),/Changed source/)
})
