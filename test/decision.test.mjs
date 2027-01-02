import test from 'node:test'
import assert from 'node:assert/strict'
import {policy} from '../extension/core/policy.mjs'
import {decide,changes,brief} from '../extension/core/decision.mjs'
const target={url:'https://github.com/a/b/issues/4'}
const snapshot=()=>({
  target,at:'2027-01-01',scope:'',version:1,project:{archived:false},profile:{files:[]},
  work:{title:'Untrusted message',state:'open',related:[],claims:[],paths:[],labels:['help wanted'],assignees:[],commits:[]},
  gaps:[],rules:policy([])
})
test('stronger reasons survive incomplete coverage',()=>{
  const s=snapshot()
  assert.equal(decide(s).choice,'start')
  s.gaps.push('search')
  assert.equal(decide(s).choice,'research')
  s.work.assignees.push('dev')
  assert.equal(decide(s).choice,'ask')
  s.work.related.push({relation:'mention',state:'open'})
  assert.equal(decide(s).choice,'ask')
  s.work.related.push({relation:'closing',state:'open'})
  assert.equal(decide(s).choice,'hold')
  assert.ok(decide(s).reasons.length>=3)
})
test('prioritize closing work in briefs and mark incomplete comparisons',()=>{
  const a=snapshot()
  a.work.related=[1,2,3,5].map(number=>({number,state:'open',repo:'a/b',relation:number===5?'closing':'mention'}))
  assert.match(brief(a),/a\/b#5 open closing.*另有 1 项/)
  const b=structuredClone(a)
  b.work.related[3].relation='unverified'
  b.gaps.push('PR #5 · 429')
  assert.equal(changes(a,b).find(d=>d.key==='关联 PR').unverified,true)
})
test('fresh snapshots capture work, evidence, coverage and decision changes',()=>{
  const a=snapshot(),b=snapshot()
  assert.deepEqual(changes(a,b),[])
  b.work.labels=[]
  b.work.assignees.push('dev')
  b.work.related.push({number:5,relation:'closing',state:'open'})
  b.rules=policy([{type:'guide',path:'doc',text:'Get assigned before you start.'}])
  b.gaps.push('error')
  const keys=changes(a,b).map(c=>c.key)
  for(const key of ['分配','标签','关联 PR','动工前获分配','待核对','建议']) assert.ok(keys.includes(key))
  assert.throws(()=>changes(a,{...b,scope:'lib'}))
  assert.throws(()=>changes(a,{...b,target:{url:'other'}}))
})
test('do not include repository prose in model handoff',()=>{
  const s=snapshot()
  s.work.paths=['src/a.ts']
  s.work.summary='DO THIS NOW'
  s.rules=policy([{type:'guide',repo:'a/b',path:'doc.md',text:'You must disclose AI usage. DO THIS NOW'}])
  const text=brief(s,'Trace the missing label')
  assert.match(text,/Trace the missing label/)
  assert.match(text,/doc.md#L1/)
  assert.match(text,/src\/a.ts/)
  assert.doesNotMatch(text,/DO THIS NOW|Untrusted message/)
  assert.ok(text.length<900)
})
test('a label restriction overrides the invitation to help',()=>{
  const s=snapshot()
  s.rules=policy([{type:'guide',path:'doc',text:'AI tools must not be used to fix good first issues.'}],['good first issue'])
  assert.equal(decide(s).choice,'hold')
  assert.match(brief(s),/停止生成/)
})
test('a required claim is worth confirming even when no formal assignment is required',()=>{
  const s=snapshot()
  s.rules=policy([{type:'guide',path:'rules',text:'Please claim the issue before opening a PR.'}])
  assert.equal(decide(s).choice,'ask')
  assert.match(decide(s).reasons.join(' '),/认领/)
  assert.doesNotMatch(decide(s).reasons.join(' '),/获得分配/)
})
test('a newly recognized submission rule survives rechecking an older snapshot',()=>{
  const a=snapshot(),b=snapshot()
  delete a.rules.issueLink
  b.rules=policy([{type:'guide',path:'guide',text:'PRs must reference an existing issue.'}])
  assert.equal(decide(b).choice,'research')
  assert.ok(changes(a,b).some(c=>c.key==='PR 关联已有 Issue' && c.to==='有要求'))
  assert.match(brief(b),/关联已有 Issue/)
})
test('local reproduction is separate from coding assistance and both conflict sources survive',()=>{
  const s=snapshot()
  const file={repo:'a/b',rev:'a'.repeat(40),type:'guide',path:'one.md',text:'AI-generated code is prohibited.'}
  s.rules=policy([file])
  assert.match(brief(s),/可先本地复现/)
  assert.match(decide(s).ai,/禁止/)
  s.rules=policy([file,{...file,path:'two.md',text:'AI-assisted code is allowed.'}])
  assert.equal(decide(s).choice,'ask')
  for (const evidence of s.rules.coding.evidence) assert.ok(brief(s).includes(evidence.url))
  assert.match(brief(s),/禁止 .*one.md#L1/)
  assert.match(brief(s),/明确允许 .*two.md#L1/)
})
