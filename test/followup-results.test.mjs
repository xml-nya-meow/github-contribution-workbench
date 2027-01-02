import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {reviewStudy} from '../evaluation/incremental/study.mjs'
import {aggregate,leaveOneOut} from '../evaluation/incremental/summary.mjs'
import {pairedQuality} from '../evaluation/incremental/paired.mjs'
import {checkObservation} from '../evaluation/incremental/observations.mjs'
import {inspect} from '../evaluation/incremental/inspect.mjs'

const {roster,reference,path}=await reviewStudy(['--followup'])
const load=name=>readFile(new URL(name,path),'utf8')
const samples=(await load('observations.jsonl')).trim().split(/\r?\n/).map(v=>JSON.parse(v))

test('the last holdout uses all eligible pairs once and keeps labeling outside prediction cost',async()=>{
  assert.equal(samples.length,roster.length)
  for (const [i,s] of samples.entries()) {
    checkObservation(s,roster[i],reference[i],true,true)
    assert.equal(s.fullFirst,i%2===0)
    for (const r of [...s.full.policy.rows,...s.full.tasks.flat()]) {
      const text=inspect(roster[i],reference[i],s,r.action??r.number,r.topic)
      if (r.required.length) assert.ok(text.includes(roster[i].rev))
    }
    for (const k of ['full','demand']) {
      const {cold,first,later,total}=s[k].accounts
      assert.ok(cold.ms<first.ms && first.ms+later.ms<=total.ms+0.01)
      for (const field of Object.keys(total.tokens)) {
        assert.equal(total.tokens[field],first.tokens[field]+later.tokens[field])
      }
      assert.equal(total.calls,4)
    }
  }
  const {grades,labels}=JSON.parse(await load('overhead.json'))
  assert.equal(grades.rows.reduce((n,r)=>n+r.claims,0),72)
  for (const stage of [grades,labels]) {
    assert.deepEqual(stage.rows.map(s=>s.repo),roster.map(s=>s.repo))
    assert.equal(stage.ms,stage.rows.reduce((n,r)=>n+r.ms,0))
    for(const key of Object.keys(stage.tokens)) {
      assert.equal(stage.tokens[key],stage.rows.reduce((n,r)=>n+r.tokens[key],0))
    }
  }
})

test('one task supplement recovered five locations without changing the original policy result',()=>{
  const {full,demand}=aggregate(samples,true)
  assert.deepEqual([full.opening.first.tokens.input_tokens,demand.opening.first.tokens.input_tokens],[26117,19937])
  assert.deepEqual([full.costs.total.tokens.input_tokens,demand.costs.total.tokens.input_tokens],[118583,134627])
  assert.deepEqual([full.costs.total.uncached,demand.costs.total.uncached],[33024,29105])
  assert.deepEqual([full.costs.total.strict,demand.costs.total.strict],[18,21])
  assert.deepEqual([demand.receipts,demand.restarts,demand.rereads],[6,0,0])
  assert.deepEqual([demand.costs.cold.lookups,demand.costs.first.lookups,demand.costs.later.lookups],[3,4,0])
  const p=demand.policy.pipeline,t=demand.issues.pipeline
  assert.deepEqual([p.references,p.initial,p.recovered,p.supplied],[124,114,5,119])
  assert.deepEqual([t.references,t.atPolicy,t.fromCurrentTask,t.supplied],[116,111,5,116])
  const changed=samples[1].demand
  const a=changed.policy.rows.find(r=>r.action==='tests').required.filter(p=>!p.selected)
  const b=changed.tasks[0].find(r=>r.topic==='tests')
  assert.deepEqual(b.required.filter(p=>p.followup==='now').map(p=>p.id),a.map(p=>p.id))
  assert.equal(b.grade,'supported')
  assert.equal(b.anchored,false)
  assert.equal(changed.issueCosts[0].delivery.steps[0].added.length,11)
  const match=pairedQuality(samples,'demand')
  assert.deepEqual(match.issues.strict,{both:7,fullOnly:1,otherOnly:3,neither:8})
  assert.deepEqual(leaveOneOut(samples,true).demand.issueStrict,[-1,3])
})
