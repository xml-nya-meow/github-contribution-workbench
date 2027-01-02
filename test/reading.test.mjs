import test from 'node:test'
import assert from 'node:assert/strict'
import {reading,analyze} from '../extension/core/reading.mjs'
const file={repo:'a/b',rev:'7'.repeat(40),path:'CONTRIBUTING.md',type:'guide',text:'Only invited contributors may open a PR.'}

test('short guides incur no loss and use identical prompts',async()=>{
  assert.equal((await reading([file])).prompt,(await reading([file],'full')).prompt)
  await assert.rejects(reading([file],'invalid'))
})
test('measure the complete request, including extraction and source verification',async()=>{
  const doc={...file,text:file.text+'\n\n'+('This is background about the application.\n\n').repeat(500)}
  const p=await reading([doc])
  const {report,cost}=await analyze([doc],'compact',async prompt=>{
    assert.equal(prompt,p.prompt)
    return {tokens:{input_tokens:3000},result:{snapshot:p.snapshot,findings:[
      {action:'access',status:'conditional',condition:'需要邀请',evidence:[{file:1,quote:file.text}]}]}}
  })
  assert.ok(p.included<p.total)
  assert.ok(cost.totalMs>=cost.modelMs)
  assert.equal(report.accepted[0].evidence[0].line,1)
})
