import test from 'node:test'
import assert from 'node:assert/strict'
import {pairedQuality} from '../evaluation/incremental/paired.mjs'

function fixture() {
  const p={action:'discussion',want:'conditional',status:'conditional',grade:'supported',anchored:true,
    required:[{kind:'exception'}]}
  const t={topic:'tests',want:'applies',fit:'applies',anchored:true,grade:'supported'}
  const full={policy:{rows:[p,{action:'claim',want:'unknown',status:'unknown',required:[]}]},
    tasks:[[{...t,number:5}],[{...t,number:7,grade:'partial'}],[{...t,number:8,anchored:false}]]}
  const demand=structuredClone(full)
  demand.policy.rows[0].grade='partial'
  demand.tasks[0][0].fit='depends'
  demand.tasks[1][0].grade='supported'
  return {full,demand,reuse:{tasks:structuredClone(demand.tasks)}}
}

test('matched gains and losses survive equal totals, unknown rows never earn a hit',()=>{
  const sample=fixture()
  const {issues,policy}=pairedQuality([sample],'demand')
  assert.deepEqual(policy.status,{both:1,fullOnly:0,otherOnly:0,neither:0})
  assert.deepEqual(policy.strict,{both:0,fullOnly:1,otherOnly:0,neither:0})
  for (const group of [policy.conditional,policy.discussion,policy.exceptions]) assert.deepEqual(group,policy.strict)
  assert.deepEqual(issues.strict,{both:0,fullOnly:1,otherOnly:1,neither:1})
  assert.deepEqual(issues.byTopic.tests,issues.strict)
  assert.equal(issues.fit.both,2)
  assert.equal(issues.first.fullOnly,1)
  assert.equal(issues.later.otherOnly,1)
  const diagnostic=pairedQuality([sample],'reuse')
  assert.deepEqual(diagnostic.issues,issues)
  assert.equal(diagnostic.policy.strict.both,1)
})
test('do not align different questions, references or issue numbers by array position alone',()=>{
  for (const field of ['topic','number','want']) {
    const sample=fixture()
    sample.demand.tasks[2][0][field]='changed'
    assert.throws(()=>pairedQuality([sample],'demand'),/Unmatched/)
  }
  const sample=fixture()
  sample.demand.policy.rows.pop()
  assert.throws(()=>pairedQuality([sample],'demand'),/Missing/)
  assert.throws(()=>pairedQuality([sample],'other'),/Unknown/)
})
