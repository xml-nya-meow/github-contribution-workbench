import assert from 'node:assert/strict'
import test from 'node:test'
import {prepare,verify} from '../extension/core/semantic.mjs'
import {remember,recall} from '../extension/core/reuse.mjs'

const doc={repo:'project/demo',rev:'a'.repeat(40),scope:'src',path:'guide.md',
  text:'Talk to a maintainer first.\nOther guidance.'}
const packet=await prepare([doc],[[1]])
const finding={action:'discussion',status:'require',condition:'先讨论',
  evidence:[{file:1,quote:'Talk to a maintainer first.'}]}
const report=verify(packet,{snapshot:packet.snapshot,findings:[finding,{action:'claim',private:'discard'}]})
const saved=remember(report)
test('retain located claims only and reconstruct source links from fresh documents',async()=>{
  assert.deepEqual(saved,{snapshot:packet.snapshot,findings:[finding]})
  const result=recall(await prepare([doc],[[1]]),saved)
  assert.deepEqual(result.accepted,report.accepted)
  assert.ok(result.unknown.includes('claim'))
  assert.equal(remember({accepted:[]}),undefined)
  const bad=structuredClone(saved)
  bad.findings[0].evidence[0].quote='A different opinion.'
  assert.equal(recall(packet,bad),undefined)
})
test('a new revision, scope, selection or change outside the excerpt invalidates reuse',async()=>{
  for (const change of [{rev:'b'.repeat(40)},{scope:'lib'},{text:doc.text+'\nNew condition.'}]) {
    assert.equal(recall(await prepare([{...doc,...change}],[[1]]),saved),undefined)
  }
  assert.equal(recall(await prepare([doc]),saved),undefined)
})
