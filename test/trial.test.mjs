import test from 'node:test'
import assert from 'node:assert/strict'
import {trial,reconstruct,sequence,model} from '../evaluation/incremental/trial.mjs'
import {fixture} from '../evaluation/incremental/fixtures.mjs'
import {publicFacts} from '../extension/core/applicability.mjs'
import {rebuild} from '../evaluation/incremental/rebuild.mjs'
import {sha} from '../evaluation/incremental/source.mjs'
import {aggregate,leaveOneOut} from '../evaluation/incremental/summary.mjs'
import {checkObservation} from '../evaluation/incremental/observations.mjs'
import {experiment} from '../evaluation/incremental/study.mjs'
import {distribute} from '../evaluation/incremental/grading.mjs'
import {mkdtemp,mkdir,readFile,rm,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
const row={repo:'a/demo',rev:'1'.repeat(40),branch:'main',issues:[1,2,3].map(number=>({number,state:'open',labels:[],assigned:false}))}
const docs=[{repo:row.repo,rev:row.rev,path:'guide.md',type:'guide',
  text:'# Local\n\nContact us.\n\n# Background\n\n'+'Historical fact.\n\n'.repeat(360)}]
const load=async i=>({docs,snapshot:fixture(row,row.issues[i],'Task '+(i+1))})
function mock(log,after=false,rejectFirst=false) {
  let id=0
  const tokens={input_tokens:100,cached_input_tokens:50,output_tokens:20,reasoning_output_tokens:0}
  return async (fn,options)=>{
    assert.equal(options.model,model)
    return fn({start:async read=>{
      const thread=++id
      return {ask:async prompt=>{
        const reply={model,tokens,requests:[tokens],lookups:0}
        log.push({thread,prompt})
        if (prompt.includes('Current issue ')) {
          const {number}=JSON.parse(prompt.split('Current issue ').at(-1))
          if (read && after && number===2) {
            read({sections:[],paragraphs:[4]})
            reply.lookups++
          }
          return {...reply,result:{number,discussion:{fit:'applies',detail:'先沟通',ids:[rejectFirst && number===1?999:2]},
            coding:{fit:'unknown',detail:'',ids:[]},tests:{fit:'unknown',detail:'',ids:[]}}}
        }
        if (read) {
          read({sections:[1],paragraphs:[]})
          reply.lookups++
        }
        return {...reply,result:{snapshot:prompt.match(/Snapshot (\w+)\./)[1],findings:[
          {action:'discussion',status:'require',rule:'先沟通',when:'',ids:[2],exceptions:[]}
        ]}}
      }}
    }})
  }
}
test('a later study is opt-in and cannot silently replace earlier samples',()=>{
  assert.deepEqual([[],['--continued'],['--followup']].map(a=>experiment(a).roster.length),[12,6,3])
  assert.equal(experiment(['--continued']).followup,false)
  assert.equal(experiment(['--followup']).followup,true)
  assert.throws(()=>experiment(['--continued','--followup']))
  assert.throws(()=>experiment(['--followup','--codex']))
})
test('continued arm keeps one thread and charges late evidence to its own question',async()=>{
  const log=[]
  const run=await trial(row,'demand',load,{continued:true,host:mock(log,true)})
  assert.ok(!run.failed,run.error)
  assert.deepEqual(sequence(0,true),['full','demand'])
  assert.deepEqual(sequence(1,true),['demand','full'])
  assert.deepEqual(log.map(t=>t.thread),[1,1,1,1])
  assert.deepEqual(run.issues.map(t=>t.cost.lookups),[0,1,0])
  assert.deepEqual(run.issues.map(t=>t.available.includes(4)),[false,true,true])
  assert.equal(run.policy.steps.length,1)
  assert.equal(run.issues[0].snapshot,run.policy.result.snapshot)
  assert.equal(run.issues[1].snapshot,run.issues[2].snapshot)
  assert.notEqual(run.issues[1].snapshot,run.issues[0].snapshot)
  assert.deepEqual(run.issues[1].delivery.steps[0].added,[4])
  assert.equal(run.issues[0].delivery.remaining,2)
  assert.equal(run.issues[2].delivery.remaining,1)
})
test('full keeps a single conversation, incremental revalidates the union and diagnostic shares the full result',async()=>{
  const logs={full:[],demand:[],reuse:[]}
  const arms={}
  for (const arm of sequence(0)) {
    arms[arm]=await trial(row,arm,load,{host:mock(logs[arm]),reference:arms.full})
    const run=arms[arm]
    assert.ok(!run.failed,run.error)
    assert.ok(run.totalMs>=run.firstMs && run.firstMs>=run.coldMs)
    assert.deepEqual(run.issues.map(q=>q.number),[1,2,3])
    assert.ok(run.issues.every(q=>q.rows[0].fit==='applies'))
  }
  assert.deepEqual(logs.full.map(x=>x.thread),[1,1,1,1])
  assert.deepEqual(logs.demand.map(x=>x.thread),[1,2,3,4])
  assert.deepEqual(logs.reuse.map(x=>x.thread),[1,2,3])
  assert.match(logs.full[0].prompt,/Historical fact/)
  for (const m of logs.full.slice(1)) assert.doesNotMatch(m.prompt,/Contact us/)
  for (const m of logs.reuse) assert.match(m.prompt,/Contact us/)
  assert.equal(arms.demand.issues[2].from,1)
  assert.deepEqual(arms.reuse.policy,arms.full.policy)
  const original=await reconstruct(docs,'demand',arms.demand.policy)
  assert.deepEqual(original.steps[0].added,[2])
  await assert.rejects(reconstruct(docs,'demand',{...arms.demand.policy,steps:[]}))
  assert.equal(sequence(1)[0],'demand')
})
test('a failed turn is visible and cannot be substituted with the previous issue',async()=>{
  const run=await trial(row,'full',async i=>{
    if (i===1) throw Error('Unavailable')
    return load(i)
  },{host:mock([])})
  assert.equal(run.failed,true)
  assert.deepEqual(run.issues.map(i=>i.number),[1])
  assert.ok(run.wallMs>0)
})
test('local evidence replay can produce blinded cards without disclosing the arm or duration',async t=>{
  const folder=await mkdtemp(join(tmpdir(),'paired-test-'))
  t.after(()=>rm(folder,{recursive:true,force:true}))
  const file=docs[0].path
  const spec={...row,types:{[file]:'guide'},files:[file],digests:{[file]:sha(docs[0].text)},issues:[]}
  const titles={}
  await mkdir(join(folder,row.repo),{recursive:true})
  await writeFile(join(folder,row.repo,file),docs[0].text)
  for (const [i,issue] of row.issues.entries()) {
    const {snapshot}=await load(i)
    spec.issues.push({...issue,facts:sha(JSON.stringify(publicFacts(snapshot)))})
    titles[issue.number]=snapshot.work.title
  }
  await writeFile(join(folder,row.repo,'titles.json'),JSON.stringify(titles))
  const unknown={fit:'unknown',ids:[]}
  const ref={repo:row.repo,checks:[{key:'discussion',status:'require',primary:2,rules:[2],conditions:[],exceptions:[]}],
    tasks:row.issues.map(({number})=>({number,coding:unknown,tests:unknown,discussion:{fit:'applies',ids:[2]}}))}
  let reference
  for (const arm of sequence(0)) {
    const result=await trial(row,arm,load,{host:mock([]),reference})
    if (arm==='full') reference=result
    await writeFile(join(folder,'0-'+arm+'.json'),JSON.stringify(result))
  }
  const {packet,sample}=await rebuild(folder,folder,0,spec,ref)
  assert.equal(packet.ordered.length,4)
  assert.doesNotMatch(packet.prompt,/wallMs|setupMs|initialChars|input_tokens|"arm"/)
  assert.equal(sample.demand.policy.rows.filter(r=>r.anchored).length,1)
  assert.equal(sample.full.tasks.flat().filter(r=>r.anchored).length,3)
  assert.equal(sample.reuse.policy,undefined)
  distribute(packet,{hash:packet.hash,result:{reviews:packet.ordered.map((_,i)=>({id:i+1,grade:'supported',gap:'none'}))}})
  checkObservation(sample,spec,ref)
  const report=aggregate([sample])
  assert.equal(report.full.policy.strict,1)
  assert.equal(report.demand.issues.all.strict,3)
  assert.equal(report.reuse.costs.first.strict,2)
  assert.equal(report.full.costs.total.strict,4)
  assert.equal(report.demand.receipts,2)
  assert.deepEqual(leaveOneOut([sample,sample]).reuse.policyStrict,[0,0])
  assert.throws(()=>checkObservation({...sample,title:'Private text'},spec,ref),/Unlisted column/)
  assert.throws(()=>checkObservation({...sample,path:'Private directory'},spec,ref),/Non-public value/)
  sample.full.accounts.total.tokens.input_tokens++
  assert.throws(()=>checkObservation(sample,spec,ref))
  // A second, two-arm run gains one new paragraph during issue 2. It
  // must not alter issue 1 or the policy score. Issue 3 can still use it.
  const continued=join(folder,'continued')
  await mkdir(continued)
  const gold=structuredClone(ref)
  for (const task of gold.tasks) task.discussion.ids.push(4)
  for (const arm of sequence(0,true)) {
    const result=await trial(row,arm,load,{host:mock([],true),continued:true})
    await writeFile(join(continued,'0-'+arm+'.json'),JSON.stringify(result))
  }
  const next=await rebuild(folder,continued,0,spec,gold,true)
  const rows=next.sample.demand.tasks.map(q=>q[0].required[1])
  assert.deepEqual(rows.map(p=>p.followup),[undefined,'now','earlier'])
  distribute(next.packet,{hash:next.packet.hash,result:{reviews:next.packet.ordered.map((_,i)=>(
    {id:i+1,grade:'supported',gap:'none'}))}})
  checkObservation(next.sample,spec,gold,true)
  const {demand,reuse}=aggregate([next.sample],true)
  assert.equal(reuse,undefined)
  assert.equal(demand.issues.pipeline.atPolicy,3)
  assert.equal(demand.issues.pipeline.supplied,5)
  assert.equal(demand.issues.pipeline.fromCurrentTask,1)
  assert.equal(demand.issues.pipeline.fromEarlierTask,1)
  assert.equal(demand.costs.cold.lookups,1)
  assert.equal(demand.costs.later.lookups,1)
  const dest=join(continued,'0-demand.json')
  const saved=JSON.parse(await readFile(dest))
  saved.issues[1].delivery.after=saved.issues[0].snapshot
  await writeFile(dest,JSON.stringify(saved))
  await assert.rejects(rebuild(folder,continued,0,spec,gold,true))
  // A rejected first issue forced another policy call in the frozen
  // comparison. Its public receipt contains the cost but no raw rereading.
  const rerun=await trial(row,'demand',load,{host:mock([],true,true),continued:true})
  await writeFile(dest,JSON.stringify(rerun))
  const again=await rebuild(folder,continued,0,spec,gold,true)
  distribute(again.packet,{hash:again.packet.hash,result:{reviews:again.packet.ordered.map((_,i)=>(
    {id:i+1,grade:'supported',gap:'none'}))}})
  const exported=JSON.parse(JSON.stringify(again.sample))
  const arm=exported.demand
  assert.equal(arm.issueCosts[1].reread.tokens.input_tokens,100)
  assert.equal(arm.issueCosts[2].from,2)
  assert.equal(arm.accounts.later.tokens.input_tokens,300)
  assert.equal(arm.accounts.total.calls,5)
  checkObservation(exported,spec,gold,true)
  arm.issueCosts[2].from=1
  assert.throws(()=>checkObservation(exported,spec,gold,true))
  arm.issueCosts[2].from=2
  arm.issueCosts[1].reread.tokens.input_tokens--
  assert.throws(()=>checkObservation(exported,spec,gold,true),/usage total/)
  // With the updated reader, a bad task starts a clean thread at the
  // next issue and sends the policy as input without extracting it again.
  const settings={continued:true,followup:true}
  for (const method of ['full','demand']) {
    const log=[]
    const result=await trial(row,method,load,{...settings,host:mock(log,true,method==='demand')})
    assert.ok(!result.failed,result.error)
    if (method==='demand') {
      assert.deepEqual(log.map(e=>e.thread),[1,1,2,2])
      assert.match(log[2].prompt,/Contact us/)
      assert.doesNotMatch(log[2].prompt,/Task 1|Historical fact/)
      assert.equal(result.issues[1].restarted,true)
    }
    await writeFile(join(continued,'0-'+method+'.json'),JSON.stringify(result))
  }
  await assert.rejects(rebuild(folder,continued,0,spec,gold,true))
  const fresh=await rebuild(folder,continued,0,spec,gold,true,true)
  distribute(fresh.packet,{hash:fresh.packet.hash,result:{reviews:fresh.packet.ordered.map((_,i)=>(
    {id:i+1,grade:'supported',gap:'none'}))}})
  checkObservation(fresh.sample,spec,gold,true,true)
  const totals=aggregate([fresh.sample],true).demand
  assert.deepEqual([totals.restarts,totals.rereads,totals.receipts,totals.costs.total.calls],[1,0,2,4])
  delete fresh.sample.demand.issueCosts[1].restarted
  assert.throws(()=>checkObservation(fresh.sample,spec,gold,true,true))
})
