import test from 'node:test'
import assert from 'node:assert/strict'
import {score,compare} from '../evaluation/numbered/score.mjs'

const point=(line,kind='rule',path='guide')=>({path,line,kind})
const check=(key,status,line,...required)=>({key,status,path:'guide',line,required})
const finding=(action,status,line,end=line)=>({action,status,evidence:[{path:'guide',line,end}]})
const tokens={input_tokens:90,cached_input_tokens:50,output_tokens:10,reasoning_output_tokens:2}
function trial(checks,accepted=[],rejected=[],complete=false) {
  const chunk=complete?{start:1,lines:Array(10).fill('line')}:{start:4,lines:['a','b','c','d','e']}
  const packet={files:[{path:'guide',chunks:[chunk]}]}
  if (complete) packet.files.push({path:'other',chunks:[chunk]})
  const result={findings:[...accepted,...rejected]}
  const report={accepted,rejected,coverage:[complete?20:5,20]}
  return score(checks,{packet,result,report,cost:{totalMs:20,promptChars:50,turns:1,tokens}})
}

test('nearby anchors, exact pointers and independent support grades measure different things',()=>{
  const checks=[check('coding','conditional',4,point(4),point(6,'condition'),point(7,'condition'),
    point(8,'exception'),point(8,'exception','other')),check('discussion','require',5)]
  const demand=trial(checks,[finding('coding','conditional',6,7),finding('discussion','require',5)])
  const coding=demand.rows.find(r=>r.action==='coding')
  assert.equal(coding.anchored,true)
  assert.deepEqual(coding.required.map(p=>[p.selected,p.cited]),[
    [true,false],[true,true],[true,true],[true,false],[false,false]
  ])
  coding.grade='partial'
  demand.rows.find(r=>r.action==='discussion').grade='supported'
  const answer=finding('coding','conditional',4,8)
  answer.evidence.push({path:'other',line:8,end:8})
  const full=trial(checks,[answer,finding('discussion','require',5)],[],true)
  for (const r of full.rows) if (r.anchored) r.grade='supported'
  full.cost={totalMs:30,promptChars:60,turns:2,tokens:{...tokens,input_tokens:110}}
  const result=compare([{repo:'demo/demo',full,demand}])
  assert.deepEqual(result.full.pointers.exception,{total:2,selected:2,cited:2})
  const s=result.demand
  assert.deepEqual(s.pointers.exception,{total:2,selected:1,cited:0})
  assert.deepEqual(s.pointers.condition,{total:2,selected:2,cited:2})
  assert.equal(s.exceptions.exact,1)
  assert.equal(s.strictExceptions,0)
  assert.equal(s.strictConsultation,1)
  assert.equal(s.anchored,2)
  assert.equal(s.strict,1)
  assert.deepEqual(s.perSupportedAnchor,{input:90,output:10,all:100,ms:20})
  const [p]=result.pairs
  assert.deepEqual([p.input,p.ms,p.turns,p.verified,p.strict],[-20,-10,-1,0,-1])
})

test('verified errors split by missing lines, omitted answers, wrong status and rejected citations',()=>{
  const checks=[{...check('coding','forbid',4,point(2,'rule')),path:'other'},check('access','conditional',4,point(9,'exception')),
    check('review','require',4,point(1)),check('claim','require',4),check('posting','forbid',4),
    check('discussion','require',8)]
  const demand=trial(checks,[finding('posting','allow',4),finding('prose','allow',4)],
    [{action:'discussion',status:'require',reason:'unmatched'}])
  const s=compare([{full:demand,demand}]).demand
  assert.equal(s.raw.exact,1)
  assert.deepEqual(s.verified,{exact:0,miss:5,wrong:1,extra:1,silent:6,unsafe:1})
  assert.equal(s.bans.unsafe,1)
  assert.equal(s.consultation.miss,1)
  assert.equal(s.primaryCoverage,5/6)
  assert.deepEqual(s.errors,{primaryMissing:1,qualificationMissing:1,ruleMissing:1,
    presentButAbstained:1,presentButWrongStatus:1,presentButLostToVerification:1})
})

test('incomplete usage leaves pooled tokens unknown while elapsed time includes failures',()=>{
  const checks=[check('coding','forbid',4)]
  const full=trial(checks,[finding('coding','forbid',4)])
  full.rows.find(r=>r.action==='coding').grade='supported'
  const demand=trial(checks)
  demand.failed=true
  demand.cost={...demand.cost,totalMs:40,tokens:null}
  const result=compare([{full,demand:full},{full,demand}])
  assert.equal(result.full.strictBans,2)
  assert.deepEqual(result.full.tokens,{input_tokens:180,cached_input_tokens:100,output_tokens:20,reasoning_output_tokens:4})
  const s=result.demand
  assert.deepEqual([s.failed,s.turns,s.ms,s.medianMs,s.msPerStrict],[1,2,60,30,60])
  assert.equal(s.tokens.input_tokens,null)
  assert.equal(s.perSupportedAnchor,null)
  assert.equal(result.pairs[1].input,null)
})
