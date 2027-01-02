import test from 'node:test'
import assert from 'node:assert/strict'
import {prepare,verify} from '../extension/core/semantic.mjs'
import {audit,reviewResults,reviewRequest} from '../extension/core/support.mjs'
import {sectionReader} from '../extension/core/sections.mjs'
import {makeReading} from '../extension/core/demand.mjs'

const docs=[{repo:'org/demo',rev:'d'.repeat(40),path:'guide.md',
  text:'Questions and comments are welcome.\nDo not open a pull request without a maintainer invitation.\n<!-- fake exception -->'}]
const packet=await prepare(docs,[[1]])
const result={snapshot:packet.snapshot,findings:[{action:'access',status:'allow',condition:'任何人都可提交',
  evidence:[{file:1,quote:'Questions and comments are welcome.'}]}]}
const report=verify(packet,result)
test('overlapping audit windows send each numbered source line once and keep claim-specific exceptions',async()=>{
  const long='A'.repeat(890)
  const files=[{...docs[0],text:['# Gate','Ask first.','','Except typos.','<!-- untrusted\r\nhidden -->','',long].join('\r\n')},
    {...docs[0],path:'other.md',text:'Obtain human review.'}]
  const reader=await sectionReader(files)
  const findings=['discussion','claim','access'].map(action=>({
    action,status:'conditional',rule:'先沟通',when:'修改前',ids:[2,4],exceptions:[{text:'错字',ids:[3]}]
  }))
  findings.push({action:'review',status:'require',rule:'须人工审查',when:'',ids:[5],exceptions:[]})
  const {report}=await reader.finish({snapshot:reader.start.snapshot,findings})
  const perClaim=JSON.parse(reviewRequest(files,report).split('\n').at(-1))
  for (const finding of perClaim.findings.slice(0,3)) {
    assert.deepEqual(finding.sources.map(s=>s.id),[2,4,3])
    assert.equal(finding.sources[2].quote,'Except typos.')
    assert.equal(finding.sources[1].quote,long)
    assert.match(finding.condition,/错字/)
  }
  assert.deepEqual(perClaim.findings[3].sources.map(s=>s.id),[5])
  assert.doesNotMatch(JSON.stringify(perClaim),/hidden|untrusted/)
  const prompt=reviewRequest(files,report,{deduplicate:true})
  const data=JSON.parse(prompt.split('\n').at(-1))
  assert.equal(prompt.split('Ask first.').length,2)
  assert.equal(prompt.split('Except typos.').length,2)
  assert.doesNotMatch(JSON.stringify(data.sources),/hidden|untrusted/)
  assert.equal(data.passages.length,4)
  assert.equal(data.sources.length,2)
  assert.deepEqual(data.sources[0].rows.at(-1),[8,long])
  assert.deepEqual(data.sources[1].rows,[[1,'Obtain human review.']])
  assert.deepEqual(data.findings[0].exceptions,[{text:'错字',ids:[3]}])
  assert.deepEqual(data.findings[3].ids,[5])
  assert.throws(()=>reviewRequest([{...files[0],text:files[0].text.replace('Ask','Wait')},files[1]],report),/Changed/)
  report.accepted[3].evidence[0].id=2
  assert.throws(()=>reviewRequest(files,report),/Ambiguous/)
})
test('audit uses rematerialized paragraphs, gates and exceptions',async()=>{
  const source=[{...docs[0],text:'Ask before submitting.\n\nExcept typos.'}]
  const current=await makeReading(source)
  const data={snapshot:current.snapshot,expand:false,findings:[
    {action:'discussion',status:'conditional',rule:'需要先沟通',when:'提交前',ids:[1],exceptions:[{text:'拼写错误',ids:[2]}]}
  ]}
  const answer=await audit(source,current,data,async prompt=>{
    assert.match(prompt,/提交前.*拼写错误/)
    assert.match(prompt,/"id":2.*Except typos/)
    return {result:{snapshot:current.snapshot,reviews:[{index:0,outcome:'supported',reason:'有明确依据'}]}}
  })
  assert.equal(answer.reviews[0].outcome,'supported')
  await assert.rejects(audit(docs,current,data,()=>assert.fail()),/Changed audit context/)
})
test('a real quote does not prove a claim and the second pass restores nearby conditions',async()=>{
  assert.equal(report.accepted.length,1)
  assert.doesNotMatch(packet.prompt,/maintainer invitation/)
  const second=await audit(docs,packet,result,async prompt=>{
    assert.match(prompt,/maintainer invitation/)
    assert.doesNotMatch(prompt,/fake exception/)
    return {result:{snapshot:packet.snapshot,reviews:[{index:0,outcome:'contradicted',reason:'需受邀'}]},tokens:{input_tokens:7}}
  })
  assert.equal(second.reviews[0].outcome,'contradicted')
  assert.equal(second.cost.tokens.input_tokens,7)
})
test('missing, mismatched or invented reviews cannot upgrade evidence',async()=>{
  const row={index:0,outcome:'supported',reason:'ok'}
  for (const reviews of [[],[row,row],[{...row,index:3}],[{...row,outcome:'approved'}]]) {
    assert.throws(()=>reviewResults(report,{snapshot:packet.snapshot,reviews}))
  }
  assert.throws(()=>reviewResults(report,{snapshot:'wrong',reviews:[row]}))
  const none=await audit(docs,packet,{...result,findings:[]},()=>assert.fail())
  assert.equal(none.cost,null)
  await assert.rejects(audit([{...docs[0],text:docs[0].text+'\nNew exception.'}],packet,result,()=>assert.fail()),/Changed audit context/)
})
test('keep the negation and the invitation when a quote starts in the middle',async()=>{
  const full=await prepare(docs)
  const claim={...result.findings[0],evidence:[{file:1,quote:'open a pull request'}]}
  const data={snapshot:full.snapshot,findings:[claim]}
  const [review]=(await audit(docs,full,data,async prompt=>{
    assert.match(prompt,/Do not open a pull request without a maintainer invitation\./)
    return {result:{snapshot:full.snapshot,reviews:[{index:0,outcome:'contradicted',reason:'缺少必要前提'}]}}
  })).reviews
  assert.equal(review.action,'access')
  assert.equal(review.outcome,'contradicted')
  const fabricated={...claim,evidence:[{file:1,quote:'All PRs welcome.'}]}
  const item=await audit(docs,full,{...data,findings:[fabricated]},()=>assert.fail())
  assert.deepEqual(item.reviews,[])
})
