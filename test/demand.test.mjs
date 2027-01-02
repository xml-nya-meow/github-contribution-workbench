import assert from 'node:assert/strict'
import test from 'node:test'
import {readGuides,makeReading,inspect} from '../extension/core/demand.mjs'

const docs=[{repo:'demo/guide',path:'guide.md',rev:'b'.repeat(40),
  text:'# Background\n\nHistory.\n\n'+('An unrelated paragraph with no special role.\n\n').repeat(180)+
       '# AI assistance\n\nDo not submit output.\n\nUnless translated.'}]
const tokens={input_tokens:9,cached_input_tokens:2,output_tokens:3,reasoning_output_tokens:1}
const request=prompt=>({snapshot:prompt.match(/Snapshot (\w+)\./)[1],expand:true,findings:[]})
test('the reader may open all omitted material once and pays for both calls',async()=>{
  let calls=0
  const trial=await readGuides(docs,'demand',async prompt=>{
    const result=request(prompt)
    assert.match(prompt,/Unless translated/)
    if (calls++===0) assert.doesNotMatch(prompt,/\[5,"An unrelated/)
    else {
      assert.match(prompt,/\[5,"An unrelated/)
      result.expand=false
    }
    return {result,tokens}
  })
  assert.equal(calls,2)
  assert.equal(trial.cost.tokens.input_tokens,18)
  assert.equal(trial.cost.tokens.cached_input_tokens,4)
  assert.equal(trial.cost.turns,2)
  assert.ok(trial.cost.expanded)
  assert.equal(trial.packet.included,trial.packet.total)
  await assert.rejects(readGuides(docs,'demand',async prompt=>({result:request(prompt),tokens})),
    e=>e.cost.turns===2 && e.cost.tokens.input_tokens===18)
})
test('no unrequested expansion, stale permission or invented reference',async()=>{
  const packet=await makeReading(docs,'demand')
  const answer={...request(packet.prompt),expand:false,findings:[
    {action:'access',status:'allow',rule:'欢迎提交',when:'',ids:[5],exceptions:[]}]}
  assert.equal(inspect(packet,answer).rejected[0].reason,'unmatched')
  assert.throws(()=>inspect(packet,{...answer,expand:true}))
  assert.throws(()=>inspect(packet,{...answer,snapshot:'other'}))
  const full=await makeReading(docs)
  assert.throws(()=>inspect(full,answer))
  const small=[{...docs[0],text:'Short guide.'}]
  assert.equal((await makeReading(small,'demand')).prompt,(await makeReading(small)).prompt)
})
