import test from 'node:test'
import assert from 'node:assert/strict'
import {policyBatch} from '../scripts/batch.mjs'
import {advise} from '../scripts/advice.mjs'

const rev='f'.repeat(40)
const docs=[{repo:'org/guide',path:'CONTRIBUTING.md',rev,text:[
  '# Ownership','Contact the team first.','# Editions','Credit the original author.',
  '# Manuals','Preview visually.','# Housekeeping','Retain the header.','# History',
  'A long time ago.\n\n'.repeat(620)
].join('\n\n')}]
const task=number=>({scope:'',target:{kind:'issue',repo:'org/guide',number},project:{branch:'main',archived:false},
  profile:{verified:true,complete:true,rev},gaps:[],work:{kind:'issue',number,title:'Case '+number,
    state:'open',assignees:[],labels:[],claims:[],related:[]}})
function model() {
  const calls=[],ports=[]
  const server={start:async read=>{
    assert.equal(typeof read,'function')
    ports.push(read)
    return {ask:async prompt=>{
      calls.push(prompt)
      const match=prompt.match(/Current issue {"number":(\d+)/)
      if (!match) {
        assert.doesNotMatch(prompt,/Contact the team|Credit the original/)
        assert.match(read({sections:[1],paragraphs:[]}),/Contact the team first/)
        return {lookups:1,result:{snapshot:prompt.match(/Snapshot (\w+)\./)[1],findings:[{
          action:'discussion',status:'require',rule:'先联系',when:'',ids:[2],exceptions:[]
        }]}}
      }
      const number=Number(match[1]),empty={fit:'unknown',detail:'',ids:[]}
      assert.doesNotMatch(prompt,/A long time ago|Contact the team first|Credit the original|Preview visually/)
      let ids=[2],lookups=0
      if (number===2) {
        assert.match(prompt,/Remaining calls 2/)
        const extra=read({sections:[3],paragraphs:[2]})
        assert.match(extra,/Credit the original author/)
        assert.doesNotMatch(extra,/Contact the team first/)
        ids=[4]
        lookups=1
      }
      if (number===3) {
        assert.match(prompt,/Remaining calls 1/)
        const extra=read({sections:[],paragraphs:[4,6]})
        assert.match(extra,/Preview visually/)
        assert.doesNotMatch(extra,/Credit the original/)
        ids=[4,6]
        lookups=1
      }
      if (number===4) {
        assert.match(prompt,/No more lookups/)
        ids=[8]
      }
      if (number===5) read({sections:[7],paragraphs:[]})
      if (number===6) lookups=1
      return {lookups,result:{number,tests:{fit:'applies',detail:'Task judgment',ids},coding:empty,discussion:empty}}
    }}
  }}
  return {server,calls,ports}
}

test('continue from a sealed policy through different issues and retain only actually delivered IDs',async()=>{
  const {server,calls,ports}=model()
  const acquire=policyBatch(server,'demand',{shareHistory:true})
  const first=await acquire(task(1),docs)
  const digest=first.packet.snapshot
  const runs=[]
  for (const n of [1,2,3,4]) {
    const reading=n===1?first:await acquire(task(n),docs)
    assert.equal(reading.packet.snapshot,digest)
    assert.equal(reading.steps.length,1)
    assert.equal(reading.from,n===1?undefined:1)
    assert.equal(reading.thread,first.thread)
    const q=await advise(server,task(n),reading,reading.thread)
    assert.equal(q.delivery.before,runs.at(-1)?.delivery.after??digest)
    runs.push(q)
    assert.throws(()=>ports[0]({sections:[7],paragraphs:[]}),/No active/)
  }
  assert.deepEqual(runs.map(r=>r.cost.lookups),[0,1,1,0])
  assert.deepEqual(runs.map(r=>r.delivery.remaining),[2,1,0,0])
  assert.deepEqual(runs[1].delivery.steps[0].added,[4])
  assert.deepEqual(runs[2].delivery.steps[0].added,[6])
  assert.deepEqual(runs[2].report.rows[2].evidence.map(e=>e.id),[4,6])
  assert.equal(runs[3].report.rows[2].reason,'unavailable_id')
  assert.equal(first.packet.byId.has(4),false)
  assert.equal(calls.length,5)
  assert.equal(ports.length,1)
  const fifth=await acquire(task(5),docs)
  await assert.rejects(advise(server,task(5),fifth,fifth.thread),/not available/)
})
test('after detaching, open a clean conversation with the policy and remaining outline only',async()=>{
  const {server,calls,ports}=model()
  const acquire=policyBatch(server,'demand',{shareHistory:true})
  const reading=await acquire(task(1),docs)
  const earlier=await advise(server,task(2),reading,reading.thread)
  assert.ok(earlier.available.includes(4))
  acquire.discardQuestions()
  server.start=async read=>{
    ports.push(read)
    return {ask:async prompt=>{
      calls.push(prompt)
      assert.match(prompt,/Case 9/)
      assert.match(prompt,/Contact the team first/)
      assert.match(prompt,/Missing IDs by heading/)
      assert.match(prompt,/Remaining calls 2/)
      assert.doesNotMatch(prompt,/Case 2|Credit the original|A long time ago|先联系|Task judgment/)
      assert.match(read({sections:[5],paragraphs:[]}),/Preview visually/)
      const unknown={fit:'unknown',detail:'',ids:[]}
      return {lookups:1,result:{number:9,discussion:unknown,coding:unknown,
        tests:{fit:'applies',detail:'Check visually',ids:[6]}}}
    }}
  }
  const next=await acquire(task(9),docs)
  assert.notEqual(next.thread,reading.thread)
  assert.equal(next.cost,null)
  assert.equal(next.from,1)
  const answer=await advise(server,task(9),next,next.thread)
  assert.ok(answer.available.includes(6))
  assert.ok(!answer.available.includes(4))
  assert.equal(answer.delivery.before,reading.packet.snapshot)
  assert.equal(answer.delivery.remaining,1)
  assert.equal(answer.cost.promptChars,calls.at(-1).length)
  assert.equal(calls.length,3)
  assert.equal(ports.length,2)
})
test('a missing paragraph, changed pin or incomplete policy prevents a detached restart',async()=>{
  for (const scenario of ['omitted','pin','partial']) {
    const {server,calls,ports}=model()
    if (scenario==='partial') {
      const start=server.start
      server.start=async read=>{
        const original=await start(read)
        return {ask:async prompt=>{
          const out=await original.ask(prompt)
          out.result.findings.push({action:'coding',status:'allow',rule:'invalid',when:'',ids:[9999],exceptions:[]})
          return out
        }}
      }
    }
    const acquire=policyBatch(server,'demand',{shareHistory:true})
    const first=await acquire(task(1),docs)
    assert.equal(first.saved,scenario!=='partial')
    acquire.discardQuestions()
    const other=task(2)
    const inputs=structuredClone(docs)
    if (scenario==='pin') inputs[0].rev=other.profile.rev='a'.repeat(40)
    if (scenario==='omitted') inputs[0].text+='\n\nAnother line.'
    const next=await acquire(other,inputs)
    assert.equal(next.reused,false)
    assert.equal(next.restart,undefined)
    assert.equal(ports.length,2)
    assert.equal(calls.length,2)
  }
})
test('cannot attach an old task stream to changed material or trust a missing lookup',async()=>{
  const {server,ports}=model()
  const acquire=policyBatch(server,'demand',{shareHistory:true})
  const before=await acquire(task(1),docs)
  await assert.rejects(before.prepareQuestion(before,{}),/Unrelated/)
  const others=[{...docs[0],text:docs[0].text+'Another line.'}]
  const after=await acquire(task(2),others)
  assert.equal(ports.length,2)
  assert.equal(after.reused,false)
  await assert.rejects(after.prepareQuestion(before,after.thread),/Unrelated/)
  others[0].text+='A further change.'
  await assert.rejects(after.prepareQuestion(after,after.thread),/Changed source/)
  const invalid=await acquire(task(6),docs)
  await assert.rejects(advise(server,task(6),invalid,invalid.thread),/Incomplete question receipt/)
  await assert.rejects(advise(server,task(6),invalid,invalid.thread),/inactive/)
})
