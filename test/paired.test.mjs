import test from 'node:test'
import assert from 'node:assert/strict'
import {score,summary,order} from '../evaluation/semantic/score.mjs'
import {reviewed,compare} from '../evaluation/semantic/metrics.mjs'
import {prepare,verify} from '../extension/core/semantic.mjs'
test('separate missed retrieval, wrong force, invented evidence and extra verdicts',async()=>{
  const doc={repo:'demo/demo',rev:'a'.repeat(40),path:'guide.md',text:'Consent required.\nAI prohibited.'}
  const packet=await prepare([doc],[[1]])
  const ref=(key,status,line)=>({key,status,line,path:doc.path})
  const finding=(action,status,quote='Consent required.')=>({action,status,condition:'适用',evidence:[{file:1,quote}]})
  const result={snapshot:packet.snapshot,findings:[finding('access','allow'),finding('coding','forbid','AI prohibited.'),
    finding('review','require'),finding('discussion','require')]}
  const cost={promptChars:10,totalMs:12,tokens:{input_tokens:99,output_tokens:1,cached_input_tokens:50,reasoning_output_tokens:0}}
  const compact=score([ref('coding','forbid',2),ref('access','conditional',1),ref('discussion','require',1)],
    {packet,report:verify(packet,result),result,cost})
  const s=summary([{compact}],'compact')
  assert.equal(s.raw.exact,2)
  assert.deepEqual(s.verified,{exact:1,wrong:1,miss:1,extra:1,silent:9,unsafe:1})
  assert.equal(s.anchored,1)
  assert.equal(s.errorsWithoutPrimary,1)
  assert.equal(s.errorsWithPrimary,1)
  assert.equal(s.perAnchor.all,100)
  assert.equal(s.bans.miss,1)
  assert.equal(s.consultation.exact,1)
  assert.equal(s.scoped.wrong,1)
  const row=compact.rows.find(r=>r.action==='discussion')
  row.grade='partial'
  const graded=reviewed([{compact}],'compact')
  assert.equal(graded.strict,0)
  assert.equal(graded.perSupportedAnchor,null)
  assert.equal(graded.grades.partial.anchored,1)
  assert.deepEqual(graded.errors,{primaryMissing:1,presentButWrongStatus:1,presentButAbstained:0,presentButLostToVerification:0})
  const full=structuredClone(compact)
  full.rows.find(r=>r.action==='discussion').grade='supported'
  const comparison=compare([{compact,full}])
  assert.equal(comparison.full.perSupportedAnchor.all,100)
  assert.equal(comparison.pairs[0].strict,-1)
  assert.equal(comparison.pairs[0].verified,0)
})
test('counterbalance first arm within each interleaved group',()=>{
  assert.deepEqual(Array.from({length:12},(_,i)=>order(i)[0]).join(' '),
    'full compact compact full full compact compact full full compact compact full')
})
