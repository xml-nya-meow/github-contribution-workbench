import test from 'node:test'
import assert from 'node:assert/strict'
import {sectionReader} from '../extension/core/sections.mjs'
import {policyMemo} from '../extension/core/memo.mjs'
import {acceptReply,receipt} from '../extension/core/transcript.mjs'
const repo='a/b',rev='b'.repeat(40),other='c'.repeat(40)
const issue=number=>({target:{repo,kind:'issue',number},scope:'src',
  project:{branch:'main'},profile:{complete:true,verified:true,rev,ownerRev:other},
  work:{kind:'issue',number,title:'Sensitive task text',labels:['bug'],assignees:['name'],state:'open'}})
const reader=(tail='',mode='demand')=>sectionReader([{repo,rev,path:'guide.md',
  text:'# Gate\n\nContact members.\n\n# History\n\n'+'Yesterday.\n\n'.repeat(600)+tail}],mode)
async function sample() {
  const r=await reader()
  assert.ok(!r.start.byId.has(2))
  r.read({sections:[1],paragraphs:[]})
  const {report}=await acceptReply(r,{snapshot:r.start.snapshot,findings:[{
    action:'discussion',rule:'先联系',when:'改动前',status:'require',ids:[2],exceptions:[]
  }]})
  return receipt(r,report)
}

test('policy receipts cross issues but no mutable task state, not even after replay',async()=>{
  const m=policyMemo(),record=await sample(),next=issue(22)
  assert.ok(m.remember(issue(7),record))
  record.saved.findings[0].ids=[501]
  next.work.state='closed'
  next.work.labels=['docs']
  next.work.assignees=[]
  next.gaps=['missing timeline']
  assert.equal(m.preferred(next),'demand')
  const hit=await m.reuse(next,await reader())
  assert.equal(hit.from,7)
  assert.equal(hit.report.accepted[0].evidence[0].quote,'Contact members.')
  assert.doesNotMatch(JSON.stringify(hit),/Sensitive task|assignees|bug/)
  assert.equal(next.work.state,'closed')
  hit.report.accepted[0].ids[0]=9
  assert.deepEqual((await m.reuse(next,await reader())).report.accepted[0].ids,[2])
})
test('read mode, omitted bytes, owner pin, scope, source failure, target and branch control reuse',async()=>{
  const m=policyMemo(),record=await sample(),s=issue(9)
  const changed=await reader('A final note.')
  assert.equal(changed.start.byId.size,(await reader()).start.byId.size)
  m.remember(s,record)
  assert.equal(await m.reuse(s,changed),undefined)
  assert.equal(await m.reuse(s,await reader('','full')),undefined)
  for (const diff of [{scope:'lib'},{work:null},{project:{branch:'stable'}},
    {target:{...s.target,repo:'d/e'}},{target:{...s.target,kind:'repo'}},
    ...[{ownerRev:rev},{rev:other},{verified:false},{complete:false}].map(d=>({profile:{...s.profile,...d}}))]) {
    assert.equal(m.match({...s,...diff},await reader()),undefined)
  }
  assert.equal(m.remember({...s,profile:{...s.profile,verified:false}},record),false)
  m.remember(s,{...record,rejected:1})
  assert.equal(m.match(issue(10),await reader()),undefined)
  assert.equal(m.match(s,await reader()).record.rejected,1)
})
test('PR reuse requires an identical PR number, base ref and pin. History has a bound',async()=>{
  const m=policyMemo(),r=await sample(),s=issue(9)
  const pr=(number,ref='main',sha=rev)=>({...s,target:{repo,kind:'pull',number},work:{base:{ref,sha}}})
  m.remember(pr(1),r)
  assert.ok(m.match(pr(1),await reader()))
  for (const invalid of [pr(2),pr(1,'release'),pr(1,'main',other),s]) assert.equal(m.preferred(invalid),undefined)
  for(let i=2;i<=9;i++) m.remember(pr(i),r)
  assert.equal(m.preferred(pr(1)),undefined)
  assert.equal(m.preferred(pr(2)),'demand')
})
