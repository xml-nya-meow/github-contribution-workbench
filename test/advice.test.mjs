import test from 'node:test'
import assert from 'node:assert/strict'
import {advise} from '../scripts/advice.mjs'
import {sectionReader} from '../extension/core/sections.mjs'
import {checkIssue,issueQuestion,publicFacts} from '../extension/core/applicability.mjs'
const s=n=>({target:{kind:'issue',number:n},project:{archived:false},gaps:[],
  work:{kind:'issue',number:n,title:'Example '+n,summary:'Private goal',assignees:['NotAField'],
    labels:['docs'],state:'open',locked:false,claims:[],related:[]}})
async function fixture() {
  const guide=await sectionReader([{repo:'a/b',path:'guide.md',rev:'1'.repeat(40),text:[
    '# Testing','Scope first.','You must test.','Step one.','Except prose.',
    '# Other','Long history.','Do not include this paragraph.'
  ].join('\n\n')}])
  return guide.finish({snapshot:guide.start.snapshot,findings:[{action:'tests',status:'require',rule:'invented model text',
    when:'',ids:[3],exceptions:[{text:'文档例外',ids:[5]}]}]})
}
const blank=()=>({fit:'unknown',detail:'',ids:[]})
const proposal=number=>({number,discussion:blank(),coding:blank(),tests:{fit:'exempt',detail:'文档豁免',ids:[3,5]}})

test('unverified issue history cannot be passed to a reader as a negative observation',()=>{
  const issue=s(2)
  assert.equal(publicFacts(issue).overlap,false)
  issue.gaps.push('PR search unavailable')
  assert.equal(publicFacts(issue).overlap,null)
  assert.equal(publicFacts(issue).claimed,null)
  issue.work.related.push({relation:'closing',state:'open'})
  issue.work.claims.push({stale:false})
  assert.equal(publicFacts(issue).overlap,true)
  assert.equal(publicFacts(issue).claimed,true)
})

test('issue questions preserve exceptions, isolate public facts and reject stale numbers or undelivered IDs',async()=>{
  const f=await fixture()
  const q=issueQuestion(s(1),f)
  assert.match(q.prompt,/Except prose/)
  assert.match(q.prompt,/Scope first/)
  assert.doesNotMatch(q.prompt,/Long history|NotAField|Private goal|invented model text/)
  assert.equal(checkIssue(q,proposal(1)).rows[2].fit,'exempt')
  assert.throws(()=>checkIssue(q,proposal(2)))
  const p=proposal(1)
  p.tests.ids=[3,8]
  p.coding.detail='allow'
  assert.deepEqual(checkIssue(q,p).rows.map(a=>a.fit),['unknown','unknown','unknown'])
  assert.equal(checkIssue(q,p).rows.filter(a=>a.rejected).length,2)
  assert.deepEqual(checkIssue(q,p).rows.map(r=>r.reason),[undefined,'nonempty_unknown','unavailable_id'])
  assert.throws(()=>issueQuestion({...s(1),work:null},f))
  assert.throws(()=>issueQuestion(s(1),{...f,report:{...f.report,snapshot:'stale'}}))
})

test('explain a rejected task cell without retaining the invalid claim or changing valid answers',async()=>{
  const q=issueQuestion(s(1),await fixture())
  for (const [bad,reason] of [[{ids:[]},'no_citation'],[{ids:[3,3]},'duplicate_id'],
    [{ids:'bad'},'shape'],[{detail:'hidden\u0000text'},'detail'],[{ids:[123]},'unavailable_id']]) {
    const input=proposal(1)
    Object.assign(input.tests,bad)
    const row=checkIssue(q,input).rows[2]
    assert.deepEqual(row,{topic:'tests',fit:'unknown',detail:'',ids:[],evidence:[],rejected:true,reason})
  }
  const code=await sectionReader([{repo:'p/q',path:'guide.md',rev:'a'.repeat(40),text:'Test.\n\n~~~\nrun-tests\n~~~'}])
  const candidate=proposal(1)
  candidate.tests.ids=[3]
  const check=()=>checkIssue({packet:code.start,facts:q.facts},candidate).rows[2]
  assert.equal(check().reason,'unintroduced_code')
  candidate.tests.ids=[1,3]
  assert.equal(check().reason,undefined)
})

test('isolated issue turns omit prior task text and full history only receives the next question',async()=>{
  let count=0
  const f=await fixture()
  const server={start:async read=>{
    assert.equal(read,undefined)
    const local=++count
    return {ask:async prompt=>{
      assert.match(prompt,new RegExp('Example '+local))
      assert.doesNotMatch(prompt,new RegExp('Example '+(3-local)))
      return {result:proposal(local)}
    }}
  }}
  for (const n of [1,2]) {
    const result=await advise(server,s(n),f)
    assert.equal(result.report.number,n)
    assert.equal(result.report.rows[2].evidence[1].id,5)
  }
  const other=await advise(server,s(3),f,{ask:async prompt=>{
    assert.doesNotMatch(prompt,/Except prose/)
    return {result:proposal(3)}
  }})
  assert.equal(other.available.length,8)
  assert.equal(count,2)
})
