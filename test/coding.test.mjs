import assert from 'node:assert/strict'
import test from 'node:test'
import {policy} from '../extension/core/policy.mjs'
import {codingAdvice} from '../extension/core/decision.mjs'
const rules=text=>policy([{type:'guide',repo:'sample/repo',path:'policy.md',text}],['good first issue'])
test('related restrictions do not become mutually exclusive blanket rules',()=>{
  const r=rules('Do not use AI to generate substantial pieces of code.\nAI code completion is permitted if you understand it.')
  assert.equal(r.coding.status,'conditional')
  assert.deepEqual(r.coding.evidence.map(e=>e.detail),['limited-ban','completion'])
  assert.match(codingAdvice(r,[]),/禁止/)
})
test('do not infer broad permission from research, editing or headings',()=>{
  for (const s of ['How you may use AI:', 'You may use AI for proofreading.', 'AI code review is allowed.', 'AI-assisted translations are allowed.']) {
    assert.equal(rules(s).coding.status,'unknown',s)
  }
  assert.equal(rules('We do not categorically reject AI-assisted contributions.').coding.status,'conditional')
})
test('an AI PR restriction is specific to labeled work',()=>{
  const r=rules('Pull requests created by AI may not be opened on a good first issue.')
  assert.equal(r.label.applies,true)
  assert.equal(r.label.evidence[0].condition,'submission')
  assert.equal(r.coding.status,'unknown')
})
test('explicit coding invitations retain safeguards and do not extend to public posts',()=>{
  const r=rules('AI coding tools are welcome.')
  assert.equal(r.coding.status,'allow')
  assert.equal(r.posting.status,'unknown')
  assert.equal(rules('You must understand all submitted code.\n\nUsing AI to write code is fine.').coding.status,'conditional')
  assert.equal(rules('AI coding tools are welcome if you review each change.').coding.status,'conditional')
  assert.equal(rules('LLM generated contributions are welcome but must follow our rules.').coding.status,'conditional')
  assert.notEqual(rules('AI coding tools are welcome only for maintainers.').coding.status,'allow')
  assert.notEqual(rules('AI coding tools are not welcome.').coding.status,'allow')
  assert.equal(rules('AI coding tools are welcome for documentation.').coding.status,'unknown')
  assert.equal(rules('AI tools are welcome for language editing.').coding.status,'unknown')
})
