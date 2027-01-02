import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mkdtemp,writeFile,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {pendingReviews} from '../evaluation/incremental/pending.mjs'

test('resume only missing reviews without discarding a malformed or changed review',async t=>{
  const folder=await mkdtemp(join(tmpdir(),'workbench-pending-'))
  t.after(()=>rm(folder,{force:true,recursive:true}))
  const target={}
  const items=[0,1,2].map(i=>({i,packet:{hash:String(i),ordered:[{targets:[target]}]}}))
  const pending=()=>pendingReviews(folder,items)
  assert.deepEqual(await pending(),[0,1,2])
  const saved=JSON.stringify({hash:'1',result:{reviews:[{id:1,grade:'partial',gap:'steps'}]}})
  await writeFile(join(folder,'1.json'),saved)
  assert.deepEqual(await pending(),[0,2])
  assert.equal(target.grade,'partial')
  await writeFile(join(folder,'2.json'),saved)
  await assert.rejects(pending(),/mismatch/)
  await writeFile(join(folder,'2.json'),'{')
  await assert.rejects(pending(),SyntaxError)
})
