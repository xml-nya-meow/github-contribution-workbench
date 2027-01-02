import assert from 'node:assert/strict'
import test from 'node:test'
import {policy} from '../extension/core/policy.mjs'
const parse=text=>policy([{type:'guide',path:'rules',text}])

test('negative shorthand applies to the named object only',()=>{
  const d=parse('No AI for PR descriptions.')
  assert.equal(d.description.status,'forbid')
  assert.equal(d.coding.status,'unknown')
  assert.equal(parse('No LLMs for code review comments.').coding.status,'unknown')
  assert.equal(parse('No AI for patches unless requested.').coding.status,'unknown')
  assert.equal(parse('No AI for patches.').coding.status,'forbid')
  assert.equal(parse('This project prohibits usage of AI and agents for all contributions.').posting.status,'forbid')
})
test('keep list polarity local and cite the title and item together',()=>{
  const r=parse('## AI rules\nAcceptable uses\n\n- Translating PR descriptions.\n\nProhibited uses\n\n- Agents posting comments.\n\n## Other topics\n- Agents submitting reviews.')
  assert.equal(r.description.status,'conditional')
  assert.equal(r.posting.status,'forbid')
  assert.deepEqual(r.posting.evidence.map(e=>[e.line,e.end]),[[6,8]])
  assert.equal(r.coding.status,'unknown')
  assert.equal(parse('## Unacceptable uses\n- Agents posting without approval.').posting.status,'unknown')
  assert.equal(parse('## AI use\nUnacceptable uses\n- Tools (e.g. bots) interacting with contributors.').posting.status,'forbid')
})
test('closing AI submissions on labeled tasks does not prohibit code assistance everywhere',()=>{
  const r=parse('For good first issues, PRs that are AI generated will be rejected.')
  assert.equal(r.label.status,'forbid')
  assert.equal(r.label.applies,false)
  assert.equal(r.coding.status,'unknown')
})
test('universal restrictions are scoped to submissions and named extensions',()=>{
  const r=parse('We reject submissions that contain AI-generated content. This includes issue comments.')
  for (const key of ['coding','description','prose']) assert.equal(r[key].status,'forbid')
  assert.equal(r.posting.status,'unknown')
  assert.equal(parse('We reject submissions that contain AI-generated images.').coding.status,'unknown')
  assert.equal(parse('We do not reject contributions with AI-generated content.').coding.status,'unknown')
  assert.equal(parse('We reject contributions with AI-generated content unless reviewed.').coding.status,'unknown')
  const limited=parse('We cannot accept PRs generated mostly by AI.')
  assert.equal(limited.coding.status,'conditional')
  assert.equal(limited.description.status,'unknown')
})
