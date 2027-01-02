import test from 'node:test'
import assert from 'node:assert/strict'
import {fullGuide,checkJudgment,savedJudgment} from '../extension/core/judgment.mjs'
const file={repo:'org/demo',path:'CONTRIBUTING',rev:'b'.repeat(40)}
const guide=await fullGuide([{...file,text:'Questions welcome.\n\nDiscuss changes before coding.\n\nExcept spelling fixes.'}])
const row={action:'discussion',status:'conditional',rule:'贡献者先讨论改动',when:'编码前',ids:[2],
  exceptions:[{text:'拼写修正除外',ids:[3]}]}
const check=(...findings)=>checkJudgment(guide,{snapshot:guide.snapshot,findings})
test('a long checklist can cite every actual paragraph but no invented or repeated one',async()=>{
  const steps=Array.from({length:48},(_,i)=>'Step '+(i+1)+' requires a check.')
  const packet=await fullGuide([{...file,text:steps.join('\n\n')}])
  const ids=steps.map((_,i)=>i+1)
  const validate=ids=>checkJudgment(packet,{snapshot:packet.snapshot,findings:[
    {action:'tests',status:'require',rule:'全部检查',when:'提交前',exceptions:[],ids}
  ]})
  assert.deepEqual(validate(ids).accepted[0]?.evidence.map(e=>e.quote),steps)
  assert.equal(validate([1,1]).rejected.length,1)
  assert.equal(validate([...ids.slice(1),49]).rejected.length,1)
})
test('resolve the gate and exception separately, restore only located rows',()=>{
  const report=check(row)
  assert.deepEqual(report.accepted[0].evidence.map(s=>s.line),[3,5])
  assert.deepEqual(checkJudgment(guide,savedJudgment(report)),report)
  assert.match(report.accepted[0].condition,/编码前.*拼写/)
  assert.equal(check({...row,exceptions:[{text:'局部例外',ids:[2]}]}).accepted[0].evidence.length,1)
})
test('reject invalid conditions, source swaps, unauditable exceptions and duplicate answers',async()=>{
  for (const change of [{when:''},{rule:''},{ids:[0]},{ids:[1,1]},{status:'conflict'},
    {exceptions:[{text:'伪造',ids:[4]}]},{exceptions:[{text:'伪造',ids:[]}]},{url:'injected'}]) {
    assert.equal(check({...row,...change}).accepted.length,0)
  }
  assert.equal(check(row,row).rejected.length,2)
  const next=await fullGuide([{...file,text:'Different.'}])
  assert.throws(()=>checkJudgment(next,savedJudgment(check(row))))
})
