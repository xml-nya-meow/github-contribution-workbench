import test from 'node:test'
import assert from 'node:assert/strict'
import sample from '../evaluation/numbered/sample.json' with {type:'json'}
import previous from '../evaluation/semantic/sample.json' with {type:'json'}
import results from '../evaluation/numbered/results.json' with {type:'json'}
import {comparisons} from '../evaluation/numbered/report.mjs'
import {dimensions} from '../extension/core/semantic.mjs'

test('the new sample excludes all prior paired owners and locks all 339 reference positions',()=>{
  const owners=new Set(previous.map(s=>s.repo.split('/')[0].toLowerCase()))
  assert.equal(results.length,10)
  for (const [i,pair] of results.entries()) {
    const s=sample[i],owner=s.repo.split('/')[0].toLowerCase()
    assert.equal(pair.repo,s.repo)
    assert.ok(!owners.has(owner))
    owners.add(owner)
    for (const arm of ['full','demand']) {
      assert.deepEqual(pair[arm].rows.map(r=>r.action),dimensions)
      const {cost}=pair[arm]
      assert.equal(cost.turns,cost.expanded?2:1)
      assert.ok(cost.totalMs>=cost.modelMs && cost.tokens.input_tokens>=cost.tokens.cached_input_tokens)
      for (const row of pair[arm].rows) {
        const gold=s.checks.find(f=>f.key===row.action)
        assert.equal(row.want,gold?.status??'unknown')
        assert.equal(!!row.grade,row.status!=='unknown')
        assert.deepEqual(row.required.map(({path,line,kind})=>({path,line,kind})),gold?.required??[])
        for (const {path,line,cited} of row.required) {
          assert.equal(cited,row.citations.some(([p,a,b])=>p===path && a<=line && b>=line))
        }
      }
    }
  }
})
test('original reading results stay separate from later locator changes',()=>{
  const {all,expanded,identical,endedShort}=comparisons(results)
  assert.equal(expanded.full.pairs,8)
  assert.equal(identical.full.pairs,2)
  assert.equal(endedShort,undefined)
  for (const [s,turns,exact,strict,complete,input,output] of [
    [all.full,10,37,24,14,124113,7923],[all.demand,18,38,27,13,219592,8068]
  ]) {
    assert.equal(s.turns,turns)
    assert.equal(s.verified.exact,exact)
    assert.equal(s.strict,strict)
    assert.equal(s.exceptionsReviewed.complete,complete)
    assert.equal(s.tokens.input_tokens,input)
    assert.equal(s.tokens.output_tokens,output)
    assert.equal(s.rejected,7)
    assert.equal(s.references,64)
    assert.deepEqual(Object.values(s.pointers).map(v=>v.total),[64,234,41])
  }
})
