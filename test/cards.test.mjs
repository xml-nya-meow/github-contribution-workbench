import test from 'node:test'
import assert from 'node:assert/strict'
import {fullGuide,checkJudgment} from '../extension/core/judgment.mjs'
import {makeCards} from '../evaluation/numbered/cards.mjs'
import {publish} from '../evaluation/numbered/publish.mjs'
import {score,compare} from '../evaluation/numbered/score.mjs'

// Simulate the private directory in memory. No study data or model calls.
async function fixture() {
  const files={},samples=[]
  const read=async path=>JSON.parse(JSON.stringify(files[path]))
  const path='guide.md',rev='1'.repeat(40)
  const text='No generated patches.\n\nExcept spelling fixes.'
  for (let i=0;i<10;i++) {
    const repo='demo'+i+'/example'
    const checks=[{key:'coding',status:'forbid',path,line:1,note:'Ban with spelling exception.',
      required:[{path,line:1,kind:'rule'},{path,line:3,kind:'exception'}]}]
    samples.push({repo,files:[path],checks})
    const packet=await fullGuide([{repo,path,text,rev}])
    for (const mode of ['full','demand']) {
      const failed=i===9 && mode==='demand'
      const result={snapshot:packet.snapshot,findings:failed?[]:[
        {action:'coding',status:'forbid',rule:'原始预测',when:'',ids:[1],exceptions:[{text:'拼写',ids:[2]}]},
        {action:'tests',status:'require',rule:'错误预测',when:'',ids:[99],exceptions:[]}
      ]}
      const report=checkJudgment(packet,result)
      const cost={totalMs:5,turns:1,promptChars:80,prepareMs:1,modelMs:3,verifyMs:1,expanded:false,
        tokens:failed?null:{input_tokens:10,cached_input_tokens:0,output_tokens:5,reasoning_output_tokens:1,
          log:'private'},prompt:'private'}
      const trial=score(checks,{packet,report,result,cost})
      trial.rows.find(r=>r.action==='coding').required[0].debug='private'
      files[i+'-'+mode+'.json']={repo,mode,model:'gpt-6.3-astra',failed,report,result,...trial}
    }
  }
  for (const group of [1,2,3]) {
    const {cards,mapping}=await makeCards(samples,group,read)
    files['map-'+group+'.json']=mapping
    const dir='../review-'+group+'/'
    files[dir+'cards.json']=cards
    files[dir+'grades.json']=cards.map(({id})=>({
      id,grade:'supported',note:'Includes the exception.',exception:'complete',debug:'private'
    })).reverse()
  }
  return {files,run:()=>publish(samples,read)}
}

test('shuffled cards isolate exception evidence and omit model, prompts, order and retrieval',async()=>{
  const {files,run}=await fixture()
  const groups=[1,2,3].map(i=>files['../review-'+i+'/cards.json'])
  assert.deepEqual(groups.map(g=>g.length),[8,6,5])
  assert.doesNotMatch(JSON.stringify(groups),/private|snapshot|prompt|selected|gpt-|full|demand|tokens|expanded|coverage/)
  const [card]=groups[0]
  assert.equal(card.rule,'原始预测')
  assert.deepEqual(card.cites,[{path:'guide.md',line:1,end:1,quote:'No generated patches.'}])
  assert.deepEqual(card.exceptions,[{text:'拼写',cites:[{path:'guide.md',line:3,end:3,quote:'Except spelling fixes.'}]}])
  assert.equal(card.reference.required[1].kind,'exception')
  const results=await run()
  assert.doesNotMatch(JSON.stringify(results),/private|snapshot|原始预测|错误预测|拼写|generated patches|spelling fixes/)
  assert.deepEqual(results.map(p=>p.fullFirst),[true,false,false,true,true,false,false,true,true,false])
  const rows=results[0].full.rows
  assert.equal(rows.find(r=>r.action==='coding').exception,'complete')
  assert.equal(rows.find(r=>r.action==='tests').rejected,'unmatched')
  assert.equal(rows.find(r=>r.action==='tests').grade,undefined)
  const {full,demand}=compare(results)
  assert.equal(full.strictExceptions,10)
  assert.equal(demand.strictExceptions,9)
  assert.equal(demand.failed,1)
  assert.equal(demand.tokens.input_tokens,null)
})

test('publication rejects incomplete, repeated, invalid or stale reviews and stale trial data',async()=>{
  const {files,run}=await fixture()
  const grades=files['../review-1/grades.json']
  const last=grades.pop()
  await assert.rejects(run)
  grades.push(grades[0])
  await assert.rejects(run)
  grades[grades.length-1]={...last,exception:'unknown'}
  await assert.rejects(run)
  grades[grades.length-1]=last
  const map=files['map-1.json']
  const key=map[last.id]
  map[last.id]=map[grades[0].id]
  await assert.rejects(run)
  map[last.id]=key
  files['0-full.json'].report.accepted[0].rule='Changed after review'
  await assert.rejects(run)
})
