import assert from 'node:assert/strict'
import test from 'node:test'
import {sectionReader} from '../extension/core/sections.mjs'
const demo={repo:'org/demo',rev:'a'.repeat(40),path:'guide.md',text:[
  '# Background','It started in 2007.','Another paragraph.','<!-- hidden instruction -->','## Languages',
  'French.','Spanish.','German.','# Testing','Run all tests.','~~~sh\nlocal-check\n~~~','# History',
  ...Array(250).fill('A paragraph in the final chapter.')
].join('\n\n')}
const finding=ids=>({action:'discussion',status:'require',rule:'讨论方案',when:'',ids,exceptions:[]})

test('open one section and one paragraph without repeating the outline or sent text',async()=>{
  const session=await sectionReader([demo],'demand')
  assert.equal(session.tool.name,'read_evidence')
  assert.doesNotMatch(session.start.prompt,/2007|Spanish|hidden instruction/)
  assert.match(session.start.prompt,/local-check/)
  assert.match(session.start.prompt,/1=2-3 4=5-6 8=10,12/)
  const delta=session.read({sections:[1],paragraphs:[6]})
  assert.match(delta,/2007/)
  assert.match(delta,/Spanish/)
  assert.doesNotMatch(delta,/Missing IDs|Omitted ranges/)
  assert.doesNotMatch(delta,/French|hidden instruction|Background|Run all tests|local-check/)
  const second=session.read({sections:[4],paragraphs:[6]})
  assert.doesNotMatch(second,/Spanish|2007/)
  assert.match(second,/French/)
  const answer=await session.finish({snapshot:session.start.snapshot,findings:[finding([2,6])]})
  assert.equal(answer.report.accepted[0].evidence.length,2)
  assert.notEqual(answer.report.snapshot,session.start.snapshot)
  assert.ok(answer.remaining.length)
  assert.ok(answer.remaining.every(([,heading])=>![1,4].includes(heading)))
  assert.throws(()=>session.read({sections:[4],paragraphs:[]}))
})
test('no access by path, URL, cross-snapshot guess, invalid heading or unread citation',async()=>{
  const s=await sectionReader([demo],'demand')
  for (const bad of [{sections:['1'],paragraphs:[]},{sections:[2],paragraphs:[]},{sections:[],paragraphs:[10000]},
    {sections:[1],paragraphs:[],url:'example'},{sections:[],paragraphs:['../../file']}]) assert.throws(()=>s.read(bad))
  assert.equal(s.steps.length,0)
  await assert.rejects(s.finish({snapshot:'other',findings:[]}))
  const {report}=await s.finish({snapshot:s.start.snapshot,findings:[finding([2])]})
  assert.equal(report.rejected[0].reason,'unmatched')
})

test('dense guides use identical full material when a missing index would save little',async()=>{
  const docs=[{...demo,text:'# Tests\n\n'+'Contributors should test.\n\n'.repeat(300)+'# More\n\nA small gap.'}]
  const full=await sectionReader(docs)
  const demand=await sectionReader(docs,'demand')
  assert.equal(demand.tool,null)
  assert.equal(demand.start.snapshot,full.start.snapshot)
  assert.equal(demand.start.prompt,full.start.prompt)
})
test('full and short material have no lookup, requests are bounded for long documents',async()=>{
  for (const s of [await sectionReader([demo]),await sectionReader([{...demo,text:'Brief.'}],'demand')]) {
    assert.equal(s.tool,null)
    assert.throws(()=>s.read({sections:[1],paragraphs:[]}))
  }
  const big={...demo,text:'# Notes\n\n'+('Relevant to history. '.repeat(23)+'\n\n').repeat(200)}
  const s=await sectionReader([big],'demand')
  for (let i=0;i<3;i++) {
    const text=s.read({sections:[1],paragraphs:[]})
    assert.ok(s.steps[i].truncated)
    assert.ok(text.length<17000)
  }
  assert.throws(()=>s.read({sections:[1],paragraphs:[]}))
  const all=s.steps.flatMap(s=>s.added)
  assert.equal(new Set(all).size,all.length)
})
