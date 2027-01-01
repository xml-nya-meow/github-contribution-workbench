import test from 'node:test'
import assert from 'node:assert/strict'
import {policy} from '../extension/core/policy.mjs'

const doc = (text,path='CONTRIBUTING.md')=>({text,path,type:'guide',repo:'a/b',rev:'abc',scope:''})
test('ordinary words and negated requirements must not invert a decision',()=>{
  for (const text of ['Do not\nwait for the issue to be assigned before starting.','You are not required to\nget assigned before you start.']) {
    assert.equal(policy([doc(text)]).assignment.status,'unknown')
  }
  const r=policy([doc('Maintainers must not close good first issues without discussion.\nYou are not required to disclose AI use.\nDo not wait for the issue to be assigned before starting.')],['good first issue'])
  for (const key of ['label','disclosure','assignment']) assert.equal(r[key].status,'unknown')
})
test('keep list scopes with their lead and separate exception evidence',()=>{
  const r=policy([doc('Do not use AI for:\n\n1. Creating novel code.\n\nHow you may use AI:\n\n1. For exploring the codebase.\n\nWrite PR descriptions and comments by hand.')])
  assert.equal(r.coding.status,'conditional')
  assert.deepEqual(r.coding.evidence.map(e=>e.line),[1,5])
  assert.equal(r.description.status,'forbid')
  assert.equal(r.prose.status,'forbid')
  assert.equal(policy([doc('1. Creating novel code.')]).coding.status,'unknown')
})
test('a rejection with a qualifier cannot close the whole project',()=>{
  assert.equal(policy([doc('The Example project does not accept contributions\nthat include generated binaries.')]).access.status,'unknown')
  assert.equal(policy([doc('We do not accept outside contributions.')]).access.status,'forbid')
  assert.equal(policy([doc('The proposed change must pass all CI tests.')]).tests.status,'require')
})
test('separate assistance, public text, posting, disclosure and review',()=>{
  const rules = policy([doc([
    'AI-assisted code is allowed when all changes are reviewed.',
    'Agents must not post comments.',
    'Do not use AI to speak for you.',
    'PR descriptions must be human-written.',
    'You must disclose AI use.',
    'You must fully review all AI-generated work.'
  ].join('\n'))])
  assert.deepEqual(['coding','posting','prose','description','disclosure','review','tests'].map(k=>rules[k].status),['conditional','forbid','forbid','forbid','require','require','unknown'])
  assert.ok(rules.review.evidence[0].url.endsWith('#L6'))
})
test('assignment conflict resolves only with new evidence',()=>{
  const readme = doc('Wait for the issue to be assigned before starting.','README.md')
  const old = policy([readme,doc('Unassigned issues are free to pick up.')])
  assert.equal(old.assignment.status,'conflict')
  assert.equal(old.assignment.evidence.length,2)
  assert.equal(policy([readme,doc('Get assigned before you start.')]).assignment.status,'require')
  assert.equal(policy([doc('Before opening a pull request, claim the issue.')]).claim.status,'require')
})
test('ignore references, quotations, code, injected comments and negations',()=>{
  const sample = 'AI-generated code is forbidden.'
  for (const text of ['> '+sample,'~~~\n'+sample+'\n~~~','<!--\n'+sample+'\n-->','## References\n'+sample,'The use of AI is not forbidden.','We do not forbid AI use.','If you use this tool, AI-generated code is forbidden.']) {
    assert.equal(policy([doc(text)]).coding.status,'unknown')
  }
  assert.equal(policy([doc('Do not add tests for this.')]).tests.status,'unknown')
})
test('label condition cannot imply a general coding ban',()=>{
  const files = [doc('Generative-AI tooling must not be used for any content generation on issues labelled "good first\nissue".')]
  assert.equal(policy(files).coding.status,'unknown')
  assert.equal(policy(files).label.applies,false)
  assert.equal(policy(files,['Good First Issue']).label.applies,true)
  assert.equal(policy(files).label.evidence[0].condition,'content')
})
test('scoped conflicts keep both links and origins',()=>{
  const sub = {...doc('禁止使用 AI 编写代码。','lib/AGENTS.md'),scope:'lib',type:'agents'}
  const rule = policy([doc('AI-assisted code is allowed.'),sub]).coding
  assert.equal(rule.status,'conflict')
  assert.equal(rule.evidence[1].scope,'lib')
})
