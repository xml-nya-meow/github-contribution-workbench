import test from 'node:test'
import assert from 'node:assert/strict'
import {blindPacket,distribute} from '../evaluation/incremental/grading.mjs'

test('method-blind support cards are deduplicated and bound to the exact claims',()=>{
  const a={method:'hidden-alpha'},b={method:'hidden-beta'},c={},claim={key:'coding',detail:'Read it.'}
  const list=[{claim,target:a},{claim,target:b},{claim:{key:'tests'},target:c}]
  const packet=blindPacket({files:[],rows:[]},{},[],list)
  assert.equal(packet.ordered.length,2)
  assert.doesNotMatch(packet.prompt,/hidden-alpha|hidden-beta/)
  assert.equal(blindPacket({files:[],rows:[]},{},[],list.reverse()).hash,packet.hash)
  const good={id:1,grade:'supported',gap:'none'},partial={id:2,grade:'partial',gap:'scope'}
  const give=(reviews,hash=packet.hash)=>distribute(packet,{hash,result:{reviews}})
  assert.throws(()=>give([good]))
  assert.throws(()=>give([good,good]))
  assert.throws(()=>give([good,partial],'other'))
  assert.throws(()=>give([good,{...partial,gap:'none'}]))
  assert.equal(a.grade,undefined)
  give([partial,good])
  assert.equal(a.grade,b.grade)
  assert.notEqual(a.grade,c.grade)
})
