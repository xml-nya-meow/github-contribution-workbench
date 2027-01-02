import assert from 'node:assert/strict'
import {inputs} from './fixtures.mjs'
import {checks} from './marking.mjs'
import {indexGuides} from '../../extension/core/paragraphs.mjs'
import {topics} from '../../extension/core/applicability.mjs'
import roster from './roster.json' with {type:'json'}
import reference from './reference.json' with {type:'json'}

const [root]=process.argv.slice(2)
if (!root) throw Error('Supply a frozen corpus')
assert.equal(reference.length,roster.length)
let n=0,m=0,pointers=0
for (const [i,row] of roster.entries()) {
  const ref=reference[i]
  assert.equal(ref.repo,row.repo)
  const cases=await Promise.all(row.issues.map((_,j)=>inputs(root,row,j)))
  const index=await indexGuides(cases[0].docs)
  const marked=checks(index,ref)
  n+=marked.length
  pointers+=marked.reduce((sum,r)=>sum+r.required.length,0)
  function verify(ids) {
    for (const id of ids) {
      const p=index.rows[id-1]
      assert.equal(p?.id,id)
      if (p.code) assert.ok(p.contextFor && ids.includes(p.contextFor))
    }
  }
  for (const c of ref.checks) {
    assert.ok(c.note.trim())
    verify([...c.rules,...c.conditions,...c.exceptions])
  }
  assert.equal(ref.tasks.length,cases.length)
  for (const [j,t] of ref.tasks.entries()) {
    assert.equal(t.number,cases[j].snapshot.target.number)
    for (const k of topics) {
      assert.ok(['applies','depends','exempt','unknown'].includes(t[k].fit))
      assert.equal(t[k].fit==='unknown',!t[k].ids.length)
      assert.equal(t[k].fit==='unknown',!t[k].note.length)
      verify(t[k].ids)
      if (t[k].fit!=='unknown') m++
    }
  }
}
console.log({owners:roster.length,policyChecks:n,policyPointers:pointers,positiveTopics:m})
