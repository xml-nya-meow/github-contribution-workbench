import test from 'node:test'
import assert from 'node:assert/strict'
import {judgmentSchema,checkJudgment} from '../extension/core/judgment.mjs'
import {issueSchema,checkIssue} from '../extension/core/applicability.mjs'
import {sectionReader} from '../extension/core/sections.mjs'

const doc={repo:'a/b',path:'guide',rev:'a'.repeat(40),text:'Test first.\n\n~~~sh\nrun\n~~~'}
const packet=(await sectionReader([doc])).start

test('manual and structured readers advertise the local limits and cite the introducing prose',async()=>{
  for (const mode of ['full','demand']) {
    const reader=await sectionReader([doc],mode,{interactive:true})
    assert.ok(reader.start.prompt.includes(judgmentSchema.description))
  }
  for (const schema of [judgmentSchema,issueSchema]) {
    assert.match(schema.description,/fence markers/)
    assert.match(schema.description,/paragraph introducing/)
  }
  assert.match(judgmentSchema.description,/600 UTF-16/)
  assert.match(issueSchema.description,/900 UTF-16/)
})

test('the generation hints do not truncate, auto-accept or repair missing evidence',()=>{
  const rule=(n,ids=[1,3])=>checkJudgment(packet,{snapshot:packet.snapshot,findings:[{
    action:'tests',status:'require',ids,rule:'文'.repeat(n),when:'',exceptions:[]}]})
  assert.equal(rule(600).accepted[0].rule.length,600)
  assert.equal(rule(601).accepted.length,0)
  assert.equal(rule(1,[2,3,4]).accepted.length,0)
  const unknown={fit:'unknown',ids:[],detail:''}
  const task=(n,ids=[1,3])=>checkIssue({packet,facts:{number:1}},
    {number:1,discussion:unknown,coding:unknown,tests:{fit:'applies',detail:'读'.repeat(n),ids}}).rows[2]
  assert.equal(task(900).detail.length,900)
  assert.equal(task(901).reason,'detail')
  assert.equal(task(10,[3]).reason,'unintroduced_code')
})

test('ask about the actor, linked obligations and uncertain triggers without changing the evidence',async()=>{
  const guide='AI coding tools are welcome.\n\nYou must review and understand all code you submit.'
  for (const text of [guide,guide.split('\n\n').reverse().join('\n\n')]) {
    const {start}=await sectionReader([{...doc,text}],'full',{interactive:true})
    for (const phrase of ['Name the intended actor','Limit each exception','Before allow','cite the linked duty']) {
      assert.ok(start.prompt.includes(phrase))
    }
    assert.equal(start.byId.size,2)
    assert.equal([...start.byId.values()].map(p=>p.text).join('\n\n'),text)
    const raw={action:'coding',status:'conditional',rule:'可辅助编码',when:'必须审查并理解所提交的代码',ids:[1,2],exceptions:[]}
    assert.equal(checkJudgment(start,{snapshot:start.snapshot,findings:[raw]}).accepted[0].evidence.length,2)
  }
  assert.match(issueSchema.description,/use depends and name the missing fact/)
  assert.match(issueSchema.description,/Keep requests distinct from mandates/)
})
