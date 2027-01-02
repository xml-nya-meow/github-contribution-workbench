import test from 'node:test'
import assert from 'node:assert/strict'
import records from '../evaluation/incremental/controls.json' with {type:'json'}
import previous from '../evaluation/numbered/sample.json' with {type:'json'}
import roster from '../evaluation/incremental/roster.json' with {type:'json'}
const sum=(items,fn)=>items.reduce((n,r)=>n+fn(r),0)

test('preserve costs of reference readings, grading and the timed-out attempt separately',()=>{
  const {grades,labels}=records.auxiliary
  for (const stage of [grades,labels]) {
    assert.equal(stage.rows.length,roster.length)
    assert.equal(stage.ms,sum(stage.rows,r=>r.ms))
    for(const k of Object.keys(stage.tokens)) assert.equal(stage.tokens[k],sum(stage.rows,r=>r.tokens[k]))
  }
  assert.equal(sum(grades.rows,r=>r.claims),478)
  assert.equal(grades.missingAttempts.length,1)
  assert.equal(grades.missingAttempts[0].tokens,null)
  assert.equal(grades.missingAttempts[0].completedOnRetry,true)
})

test('old targeted probes and audit controls never join the new blind set',()=>{
  const {probes,lengths,methods,judge}=records.controls
  const old=previous.map(p=>p.repo)
  assert.deepEqual(lengths.map(r=>r.repo),old)
  assert.ok(roster.every(r=>!old.includes(r.repo)))
  assert.equal(probes.length,4)
  for(const probe of probes) {
    assert.ok(old.includes(probe.repo))
    assert.equal(probe.turns.length,2)
    const ids=probe.lookups.flatMap(s=>s.added)
    assert.equal(new Set(ids).size,ids.length)
    assert.equal(probe.initial+ids.length,probe.turns[1].provided)
    assert.equal(probe.allRequested,true)
  }
  assert.equal(probes.filter(p=>p.turns[1].located).length,3)
  const sorted=[...lengths].sort((a,b)=>a.old-b.old)
  for (const [method,stats] of Object.entries(methods)) {
    const runs=judge.filter(j=>j.method===method)
    assert.deepEqual(runs.map(r=>r.repo),[0,3,6,9].map(i=>sorted[i].repo))
    const rows=runs.flatMap(r=>r.rows)
    assert.equal(stats.count,rows.length)
    assert.equal(stats.exact,rows.filter(r=>r.earlier===r.outcome).length)
    assert.equal(stats.upgraded,rows.filter(r=>r.earlier!=='supported' && r.outcome==='supported').length)
    assert.equal(stats.downgraded,rows.filter(r=>r.earlier==='supported' && r.outcome!=='supported').length)
    for (const k of Object.keys(stats.tokens)) assert.equal(stats.tokens[k],sum(runs,r=>r.tokens[k]))
    assert.equal(stats.ms,sum(runs,r=>r.ms))
  }
})
test('live timers use matching facts and fresh checks, synthetic CLI results stay separate',()=>{
  const {live,commander,syntheticHistory}=records
  assert.equal(live.comparable,true)
  assert.ok(roster.every(r=>r.repo!==live.repo))
  assert.equal(live.demand.reuses,2)
  const facts=arm=>arm.checks.map(c=>[c.number,c.rev,c.source,c.facts])
  assert.deepEqual(facts(live.full),facts(live.demand))
  for (const c of [...live.full.checks,...live.demand.checks]) {
    assert.equal(c.gaps,0)
    assert.equal(c.rev,commander.rev)
    assert.ok(c.metrics.api>0 && c.metrics.search>0)
  }
  assert.ok(commander.rows.slice(1).every(r=>r.from===commander.rows[0].number && r.tokens===undefined))
  assert.equal(syntheticHistory.usage.reused,1)
  assert.equal(syntheticHistory.usage.total.calls,3)
  assert.doesNotMatch(JSON.stringify(records),/"(?:answer|title|username|detail|prompt|body|quote)":/)
})
