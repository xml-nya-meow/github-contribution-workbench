import test from 'node:test'
import assert from 'node:assert/strict'
import {indexGuides,numberedPacket,resolveIds} from '../extension/core/paragraphs.mjs'

const doc={repo:'org/project',rev:'b'.repeat(40),path:'a b.rst',text:[
  'Rules','=====', '', 'Same paragraph.', '', 'Same paragraph.','More text.','<!-- hidden -->',
  '- Suppose','  a limitation.','- Unless invited.','~~~','An example.','~~~'
].join('\r\n')}
const catalog=await indexGuides([doc,{...doc,path:'sub/guide.md',text:'Same paragraph.'}])
const packet=await numberedPacket(catalog,[1,3,4,5,6,7,8,9],'read')
test('global paragraph numbers preserve ranges, duplicates and file identity',()=>{
  const [a,b,c]=resolveIds(packet,[3,5,9])
  assert.equal(a.quote,'Same paragraph.\nMore text.')
  assert.equal(a.url,'https://github.com/org/project/blob/'+doc.rev+'/a%20b.rst#L6-L7')
  assert.equal(b.line,11)
  assert.equal(c.file,2)
  assert.equal(c.line,1)
  assert.doesNotMatch(packet.prompt,/hidden/)
  for (const ids of [[0],[2],[7],[3,3],['3'],[3,99],[],[1.3]]) assert.equal(resolveIds(packet,ids),undefined)
})
test('bind the full original even when a change is outside selection',async()=>{
  const base=await numberedPacket(catalog,[1],'read')
  const changed=await indexGuides([{...doc,text:doc.text+'changed'},{...doc,path:'sub/guide.md',text:'Same paragraph.'}])
  assert.notEqual(base.snapshot,(await numberedPacket(changed,[1],'read')).snapshot)
  await assert.rejects(numberedPacket(catalog,[1000],'read'))
  await assert.rejects(indexGuides([{...doc,text:'<!-- hidden -->'}]))
})
