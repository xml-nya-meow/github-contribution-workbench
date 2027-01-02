import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {comparison} from '../evaluation/comparison/prepare.mjs'
import {reviewStudy} from '../evaluation/incremental/study.mjs'
import {checkObservation} from '../evaluation/incremental/observations.mjs'
import {aggregate,leaveOneOut} from '../evaluation/incremental/summary.mjs'
import {pairedQuality} from '../evaluation/incremental/paired.mjs'
import {inspect} from '../evaluation/incremental/inspect.mjs'

const {roster,reference,path}=await reviewStudy(['--continued'])
const read=file=>readFile(new URL(file,path),'utf8')
const rows=(await read('observations.jsonl')).trim().split(/\r?\n/).map(line=>JSON.parse(line))

test('every policy and issue result reconciles against the pinned long-guide study',async()=>{
  assert.equal(rows.length,roster.length)
  for (const [i,s] of rows.entries()) {
    checkObservation(s,roster[i],reference[i],true)
    assert.equal(s.fullFirst,i%2===0)
    for (const r of [...s.full.policy.rows,...s.full.tasks.flat()]) {
      const output=inspect(roster[i],reference[i],s,r.action??r.number,r.topic)
      if (r.required.length) assert.ok(output.includes(roster[i].rev))
    }
    for (const k of ['full','demand']) {
      const {total,first,later}=s[k].accounts
      const calls=s[k].issueCosts.filter(c=>c.reread).length
      assert.equal(total.calls,4+calls)
      assert.equal(total.requests,first.requests+later.requests)
      assert.ok(total.ms>=first.ms+later.ms-0.01)
      for (const token of Object.keys(total.tokens)) {
        assert.equal(total.tokens[token],first.tokens[token]+later.tokens[token])
      }
    }
  }
  const {projects,windows}=await comparison(true)
  assert.equal(projects.filter(p=>p.cut).length,6)
  const turns=projects.flatMap(p=>p.steps)
  assert.equal(turns.filter(c=>c.reread).length,4)
  assert.equal(turns.filter(c=>c.from).length,8)
  assert.equal(turns.reduce((n,c)=>n+c.issueLookups,0),0)
  assert.equal(turns.reduce((n,c)=>n+c.policyLookups,0),4)
  assert.equal(windows.cold.count,42)
  assert.equal(windows.total.count,82)
  assert.equal(windows.later.count,26)
  assert.equal(windows.total.faster,1)
})

test('the trial counted all four rereads, with no later task lookups or retroactive credit',()=>{
  const {full,demand}=aggregate(rows,true)
  const matched=pairedQuality(rows,'demand')
  assert.deepEqual([full.costs.total.tokens.input_tokens,demand.costs.total.tokens.input_tokens],[221828,275591])
  assert.deepEqual([full.costs.total.uncached,demand.costs.total.uncached],[62685,85062])
  assert.deepEqual([full.costs.total.strict,demand.costs.total.strict],[48,37])
  assert.deepEqual([demand.receipts,demand.rereads],[8,4])
  assert.equal(demand.costs.total.lookups,10)
  assert.equal(demand.costs.later.lookups,4)
  assert.equal(rows.flatMap(s=>s.demand.issueCosts).flatMap(c=>c.delivery.steps).length,0)
  const rereads=rows.flatMap(s=>s.demand.issueCosts).filter(c=>c.reread)
  assert.equal(rereads.reduce((sum,c)=>sum+c.reread.tokens.input_tokens,0),50540)
  const a=demand.policy.pipeline,b=demand.issues.pipeline
  assert.deepEqual([a.initial,a.recovered,a.atPolicy,a.references],[304,12,316,319])
  assert.deepEqual([b.supplied,b.references,b.fromCurrentTask,b.fromEarlierTask],[239,240,0,0])
  assert.deepEqual(matched.policy.strict,{both:17,fullOnly:7,otherOnly:3,neither:15})
  assert.deepEqual(matched.issues.strict,{both:17,fullOnly:7,otherOnly:0,neither:16})
  assert.ok(leaveOneOut(rows,true).demand.total.ms[0]>0)
})

test('model-assisted reference and support review usage is outside the timed comparison',async()=>{
  const {labels,grades}=JSON.parse(await read('overhead.json'))
  for (const item of [labels,grades]) {
    assert.deepEqual(item.rows.map(r=>r.repo),roster.map(r=>r.repo))
    assert.equal(item.ms,item.rows.reduce((s,r)=>s+r.ms,0))
    for (const t of Object.keys(item.tokens)) {
      assert.equal(item.tokens[t],item.rows.reduce((s,r)=>s+r.tokens[t],0))
    }
  }
  assert.equal(grades.rows.reduce((s,r)=>s+r.claims,0),159)
})
