import test from 'node:test'
import assert from 'node:assert/strict'
import {trial,reconstruct,sequence,model} from '../evaluation/incremental/trial.mjs'
import {fixture} from '../evaluation/incremental/fixtures.mjs'
const row={repo:'a/demo',rev:'1'.repeat(40),branch:'main',issues:[1,2,3].map(number=>({number,state:'open',labels:[],assigned:false}))}
const docs=[{repo:row.repo,rev:row.rev,path:'guide.md',type:'guide',
  text:'# Local\n\nContact us.\n\n# Background\n\n'+'Historical fact.\n\n'.repeat(360)}]
const load=async i=>({docs,snapshot:fixture(row,row.issues[i],'Task '+(i+1))})
function mock(log) {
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
          return {...reply,result:{number,discussion:{fit:'applies',detail:'先沟通',ids:[2]},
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
