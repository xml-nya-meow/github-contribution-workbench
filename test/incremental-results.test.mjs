import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import roster from '../evaluation/incremental/roster.json' with {type:'json'}
import reference from '../evaluation/incremental/reference.json' with {type:'json'}
import {checkObservation} from '../evaluation/incremental/observations.mjs'
import {sequence} from '../evaluation/incremental/trial.mjs'
import {aggregate,leaveOneOut} from '../evaluation/incremental/summary.mjs'
import {pairedQuality} from '../evaluation/incremental/paired.mjs'
import {inspect} from '../evaluation/incremental/inspect.mjs'

const text=await readFile(new URL('../evaluation/incremental/observations.jsonl',import.meta.url),'utf8')
const samples=text.trim().split(/\r?\n/).map(line=>JSON.parse(line))

test('all three readings cover the same frozen tasks and can be traced without the private corpus',()=>{
  assert.equal(samples.length,12)
  assert.equal(new Set(samples.map(s=>s.repo.split('/')[0].toLowerCase())).size,samples.length)
  for (const [i,s] of samples.entries()) {
    const expected=roster[i]
    checkObservation(s,expected,reference[i])
    assert.equal(s.fullFirst,sequence(i)[0]==='full')
    assert.equal(new Set(expected.issues.map(t=>t.number)).size,3)
    assert.deepEqual(s.reuse.accounts.cold,s.full.accounts.cold)
    for (const r of [...s.full.policy.rows,...s.full.tasks.flat()]) {
      const result=inspect(expected,reference[i],s,r.action??r.number,r.topic)
      if (r.required.length) assert.ok(result.includes(expected.rev))
    }
    for (const c of s.demand.issueCosts.slice(1)) assert.equal(c.from,expected.issues[0].number)
    for (const arm of ['full','demand','reuse']) {
      const a=s[arm].accounts
      assert.ok(a.total.ms>=a.first.ms+a.later.ms-0.01)
      for (const key of Object.keys(a.total.tokens)) {
        assert.equal(a.total.tokens[key],a.first.tokens[key]+a.later.tokens[key])
      }
      assert.equal(a.total.requests,a.first.requests+a.later.requests)
      assert.equal(a.total.calls,4)
    }
  }
})

test('reported strict hits, paired changes and costs reconcile across all three arms',()=>{
  const all=aggregate(samples)
  for (const [a,policy,issues,input,cached,output,reasoning] of [
    ['full',59,72,367972,259952,28166,86],['demand',60,83,174488,26111,29571,71],
    ['reuse',59,79,156147,0,29615,51]
  ]) {
    const summary=all[a],spent=summary.costs.total
    assert.equal(summary.policy.strict,policy)
    assert.equal(summary.issues.all.strict,issues)
    assert.equal(spent.strict,policy+issues)
    assert.equal(spent.uncached,input-cached)
    assert.deepEqual(spent.tokens,{input_tokens:input,cached_input_tokens:cached,output_tokens:output,
      reasoning_output_tokens:reasoning})
    for (const [key,count] of [['policy',101],['issues',97]]) {
      const p=summary[key].pipeline
      assert.equal(p.strict+Object.values(p.losses).reduce((a,b)=>a+b),count)
      assert.equal(p.initial+p.recovered,p.atPolicy)
      assert.equal(p.supplied+p.droppedForIssue,p.atPolicy)
      if (a==='full') continue
      const m=pairedQuality(samples,a)[key].strict
      assert.equal(m.both+m.fullOnly,all.full[key].pipeline.strict)
      assert.equal(m.both+m.otherOnly,p.strict)
      assert.equal(m.both+m.fullOnly+m.otherOnly+m.neither,count)
    }
  }
  assert.equal(all.demand.receipts,24)
  assert.equal(all.demand.rereads,0)
  assert.equal(all.demand.policy.pipeline.initial,473)
  assert.equal(all.demand.issues.pipeline.supplied,424)
  const cut=samples.filter((s,i)=>all.pairs[i].cut)
  assert.equal(cut.length,4)
  const smaller=aggregate(cut)
  assert.equal(smaller.full.policy.strict,25)
  assert.equal(smaller.demand.policy.strict,22)
  const ranges=leaveOneOut(samples).demand
  assert.ok(ranges.total.input[1]<0 && ranges.total.uncached[0]>0)
  assert.ok(ranges.total.ms[0]<0 && ranges.total.ms[1]>0)
})
