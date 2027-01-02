import test from 'node:test'
import assert from 'node:assert/strict'
import {sectionReader} from '../extension/core/sections.mjs'
import {acceptReply,receipt,restore} from '../extension/core/transcript.mjs'
const docs=[{repo:'org/project',path:'CONTRIBUTING.md',rev:'b'.repeat(40),
  text:'# Ownership\n\nContact the team.\n\n# Context\n\n'+'Historical text.\n\n'.repeat(400)}]
const create=()=>sectionReader(docs,'demand',{interactive:true})
test('manual transcripts restore the exact delta and reject unread citations',async()=>{
  const reader=await create()
  const snapshot=reader.start.snapshot
  assert.equal(reader.tool,null)
  const answer={snapshot,findings:[{action:'discussion',rule:'先联系',when:'',status:'require',ids:[2],exceptions:[]}]}
  assert.equal((await acceptReply(reader,answer)).report.accepted.length,0)
  const next=await acceptReply(reader,{snapshot,sections:[1],paragraphs:[]})
  assert.match(next.nextPrompt,/Contact the team/)
  assert.doesNotMatch(next.nextPrompt,/Historical text/)
  const {report}=await acceptReply(reader,answer)
  const saved=receipt(reader,report)
  assert.equal(saved.requests.length,1)
  assert.doesNotMatch(JSON.stringify(saved),/Contact the team/)
  assert.deepEqual((await restore(await create(),saved)).report,report)
  await assert.rejects(restore(await create(),{...saved,requests:[]}),/Snapshot/)
  await assert.rejects(acceptReply(reader,{snapshot:'foreign',sections:[1],paragraphs:[]}))
})
