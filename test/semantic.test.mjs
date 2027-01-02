import test from 'node:test'
import assert from 'node:assert/strict'
import {prepare,verify} from '../extension/core/semantic.mjs'

const doc={repo:'org/sample',path:'docs/Guide 1.md',rev:'a'.repeat(40),
  text:'Introduction\r\nAI tools require\r\nhuman review.\r\nHidden context.\r\nRedundant.\r\nRedundant.'}
const packet=await prepare([doc],[[1,2,3,5,6]])
const check=(quote,overrides={})=>({action:'review',status:'require',condition:'需要人工审查',
  evidence:[{file:1,quote}],...overrides})
const submit=(...findings)=>verify(packet,{snapshot:packet.snapshot,findings})
test('link visible multi-line evidence to the original pinned location',()=>{
  assert.doesNotMatch(packet.prompt,/Hidden context/)
  const result=submit(check('tools require human review.'))
  assert.equal(result.accepted[0].evidence[0].url,'https://github.com/org/sample/blob/'+doc.rev+'/docs/Guide%201.md#L2-L3')
  assert.ok(result.unknown.includes('posting'))
  assert.equal(result.unknown.includes('review'),false)
})
test('do not accept invented, ambiguous, omitted, commented or spliced quotations',async()=>{
  for (const quote of ['Human review.','Redundant.','review. Redundant.','Hidden context.','AI']) {
    assert.equal(submit(check(quote)).rejected[0].reason,'unmatched')
  }
  assert.equal(submit(check('AI tools',{evidence:[{file:2,quote:'AI tools'}]})).accepted.length,0)
  const p=await prepare([{...doc,text:'<!--\nAI tools required\n-->\n> We require review.'}],[[2,4]])
  assert.equal(verify(p,{snapshot:p.snapshot,findings:[check('AI tools required')]}).accepted.length,0)
  assert.equal(verify(p,{snapshot:p.snapshot,findings:[check('We require review')]}).accepted.length,1)
})
test('reject stale snapshots, source swaps and invalid line sequences',async()=>{
  for (const change of [{rev:'b'.repeat(40)},{text:doc.text.replace('Hidden','Changed')},{scope:'lib'}]) {
    const next=await prepare([{...doc,...change}],[[1,2,3,5,6]])
    assert.throws(()=>verify(next,{snapshot:packet.snapshot,findings:[]}),/mismatch/)
  }
  assert.notEqual((await prepare([doc])).snapshot,packet.snapshot)
  await assert.rejects(prepare([doc],[[4,1]]))
  await assert.rejects(prepare([{...doc,path:'../escape'}]))
})
test('quarantine malformed, conflicting and duplicate findings',()=>{
  const row=check('human review')
  assert.equal(submit(row,row).rejected.length,2)
  for (const change of [{url:'https://invalid.example'},{status:'approve'},{action:'__proto__'},
      {condition:'\u202ehidden'},{evidence:[]},{status:'conflict',evidence:[...row.evidence,...row.evidence]}]) {
    assert.equal(submit({...row,...change}).accepted.length,0)
  }
  assert.equal(submit({...row,status:'conflict',evidence:[...row.evidence,{file:1,quote:'AI tools'}]}).accepted.length,1)
})
