import assert from 'node:assert/strict'
import test from 'node:test'
import {policy} from '../extension/core/policy.mjs'
const parse=text=>policy([{path:'rules.md',type:'guide',repo:'a/project',rev:'a'.repeat(40),text}])

test('separate a human action, review duty and text exceptions',()=>{
  const r=parse('Do not allow an AI agent to submit changes on your behalf.\nDo not use AI-generated text for communication.\nMachine translations of human-written text are acceptable.\nYou must review all AI-generated output.')
  assert.equal(r.posting.status,'forbid')
  assert.equal(r.prose.status,'forbid')
  assert.equal(r.review.status,'require')
  assert.equal(r.prose.evidence.find(e=>e.condition==='language').line,3)
  assert.equal(r.description.status,'unknown')
})
test('mentioning human-written text does not mean forbidding all AI drafts',()=>{
  const r=parse('In written communication, AI-assisted text must be clearly marked and separated from human-written text.')
  assert.equal(r.prose.status,'conditional')
})
test('review workload and template options are not review requirements',()=>{
  for (const text of ['AI-generated code causes more work for reviewers.','[ ] AI-generated code was reviewed by a human.','Having an AI tool review your work is useful.','Maintainers must review all AI changes.']) {
    assert.equal(parse(text).review.status,'unknown',text)
  }
})
test('no disclosure rule from a negation, resolve section-scoped pronouns',()=>{
  assert.equal(parse('AI disclosure is optional.').disclosure.status,'unknown')
  assert.equal(parse('## AI usage\n- Disclose it.').disclosure.status,'require')
  assert.equal(parse('## Project affiliation\n- Disclose it.').disclosure.status,'unknown')
})
test('reStructuredText heading underlines are not opening code fences',()=>{
  const r=parse('.. _guide:\n\nContributors\n~~~~~~~~~~~~\n\n- Do not allow an AI agent to submit PRs on your behalf.')
  assert.equal(r.posting.status,'forbid')
})
