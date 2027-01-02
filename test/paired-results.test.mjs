import test from 'node:test'
import assert from 'node:assert/strict'
import sample from '../evaluation/semantic/sample.json' with {type:'json'}
import results from '../evaluation/semantic/results.json' with {type:'json'}
import {dimensions} from '../extension/core/semantic.mjs'
import {arms} from '../evaluation/semantic/score.mjs'
import {compare} from '../evaluation/semantic/metrics.mjs'

test('all original pairs, pointers, grades and cost fields are accounted for',()=>{
  assert.equal(results.length,12)
  for (const [i,pair] of results.entries()) {
    const {repo,checks,files}=sample[i]
    assert.equal(pair.repo,repo)
    for (const arm of arms) {
      const {cost,rows,coverage,failed}=pair[arm]
      assert.equal(failed,false)
      assert.ok(coverage[0]>0 && coverage[0]<=coverage[1])
      assert.deepEqual(rows.map(r=>r.action),dimensions)
      assert.ok(cost.totalMs>0 && Math.abs(cost.prepareMs+cost.modelMs+cost.verifyMs-cost.totalMs)<0.01)
      assert.ok(cost.tokens.input_tokens>=cost.tokens.cached_input_tokens)
      for (const r of rows) {
        const c=checks.find(c=>c.key===r.action)
        assert.equal(r.want,c?.status??'unknown')
        assert.equal(!!r.grade,r.status!=='unknown')
        assert.equal(r.citations.length>0,!!r.grade)
        for (const [path,start,end] of r.citations) assert.ok(files.includes(path) && start>=1 && end>=start)
        assert.equal(r.anchored,!!(c && r.status===c.status &&
          r.citations.some(([p,a,b])=>p===c.path && a<=c.line+2 && b>=c.line-2)))
      }
    }
  }
  const all=compare(results)
  const cut=compare(results.filter(r=>r.compact.coverage[0]<r.compact.coverage[1]))
  for (const [arm,exact,near,strict,input,output,shortened] of [
    ['full',72,68,52,171042,10880,43],['compact',67,59,36,124591,8884,23]
  ]) {
    const s=all[arm]
    assert.equal(s.verified.exact,exact)
    assert.equal(s.anchored,near)
    assert.equal(s.strict,strict)
    assert.equal(s.tokens.input_tokens,input)
    assert.equal(s.tokens.output_tokens,output)
    assert.equal(cut[arm].strict,shortened)
    assert.equal(Object.values(s.errors).reduce((a,b)=>a+b,0),92-exact)
  }
})
