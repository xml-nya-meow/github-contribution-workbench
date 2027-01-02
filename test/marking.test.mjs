import assert from 'node:assert/strict'
import test from 'node:test'
import {checks,issueScores,topicCounts} from '../evaluation/incremental/marking.mjs'
import {topics} from '../extension/core/applicability.mjs'
import {pipeline} from '../evaluation/incremental/summary.mjs'

test('a reference can carry a condition and an exception in the same paragraph',()=>{
  const ref={checks:[{key:'tests',status:'require',primary:1,rules:[1],conditions:[1],exceptions:[1]}]}
  const index={files:[{path:'guide'}],rows:[{file:1,id:1,line:9}]}
  const [c]=checks(index,ref)
  assert.deepEqual(c.required.map(r=>r.kind),['rule','condition','exception'])
  ref.checks[0].exceptions=[2]
  assert.throws(()=>checks(index,ref))
})
test('distinguish a missing rule from a dropped issue passage and an incomplete supported-status answer',()=>{
  const present={initial:true,atPolicy:true,selected:true,cited:true}
  const base={want:'applies',fit:'applies',anchored:true,grade:'partial'}
  const sample=[
    {...base,required:[{initial:false,atPolicy:false,selected:false,cited:false}]},
    {...base,required:[{...present,selected:false,cited:false}]},
    {...base,required:[present]},
    {...base,grade:'supported',required:[{...present,initial:false}]}
  ]
  const {losses,strict,recovered,droppedForIssue,correctButIncomplete}=pipeline(sample)
  assert.equal(losses.neverDelivered,1)
  assert.equal(losses.droppedForIssue,1)
  assert.equal(losses.partial,1)
  assert.deepEqual([strict,recovered,droppedForIssue,correctButIncomplete],[1,1,1,3])
  assert.throws(()=>pipeline([{...base,required:[present],grade:undefined}]))
})

test('issue support requires a located anchor and accurate fit. Unknown and partial stay separate',()=>{
  const packet={snapshot:'s',byId:new Map([[3,{id:3,file:1,line:10,end:10,text:'Tests expected'}]]),
    files:[{repo:'a/b',rev:'a'.repeat(40),path:'guide'}]}
  const q={packet,facts:{number:3}}
  const ref={number:3,tests:{fit:'applies',ids:[3]},discussion:{fit:'depends',ids:[2]},coding:{fit:'unknown',ids:[]}}
  const issue={number:3,snapshot:'s',available:[3],rows:topics.map(topic=>topic==='tests'?
    {topic,fit:'applies',detail:'检查',ids:[3]}:{topic,fit:'unknown',detail:'',ids:[]})}
  const rows=issueScores(q,ref,issue)
  rows[2].grade='partial'
  const counts=topicCounts(rows)
  assert.equal(counts.strict,0)
  assert.equal(counts.partial,1)
  assert.equal(counts.exact,1)
  assert.equal(counts.silent,1)
  assert.equal(counts.errors.missingEvidence,1)
  rows[2].grade='supported'
  assert.equal(topicCounts(rows).strict,1)
  assert.throws(()=>issueScores(q,ref,{...issue,number:4}))
  assert.throws(()=>issueScores(q,ref,{...issue,available:[2,3]}))
})
