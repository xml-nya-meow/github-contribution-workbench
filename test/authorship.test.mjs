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
test('keep a translation exception separate from a merge gate',()=>{
  const result=parse('Machine translations are acceptable if written by a human originally.\n## For reviewers\nAI output must be reviewed by a human.\n## AI policy\nPRs must be reviewed by a human before merging.')
  assert.equal(result.prose.status,'conditional')
  assert.equal(result.prose.evidence[0].condition,'language')
  assert.equal(result.review.status,'unknown')
  assert.equal(parse('Machine translations of human-written content are not allowed.').prose.status,'unknown')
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
test('infer the subject only for explicit operations in an agent guide',()=>{
  const agent=text=>policy([{type:'agents',text,repo:'a/b',path:'AGENTS.md'}])
  const rule='Never open pull requests unless the user explicitly asks.'
  assert.equal(parse(rule).posting.status,'unknown')
  assert.equal(agent(rule).posting.status,'conditional')
  assert.equal(agent('Do not post reviews.').posting.status,'forbid')
  assert.equal(agent('Do not create duplicate issues.').posting.status,'unknown')
  assert.equal(agent('Always include a co-authorship trailer for the tool.').disclosure.status,'require')
  assert.equal(agent('Always include a summary.').disclosure.status,'unknown')
})
test('AI usage fields can require disclosure without a separate mandate',()=>{
  assert.equal(parse('If AI was used, list the models and versions.').disclosure.status,'require')
  assert.equal(parse('Describe the tools used to build the project.').disclosure.status,'unknown')
  assert.equal(parse('Do not list the AI models used.').disclosure.status,'unknown')
  assert.equal(parse('If you share a chat with AI, disclose it as AI-generated.').disclosure.status,'conditional')
})
test('reviewing generated work is distinct from a tool assisting a reviewer',()=>{
  for (const text of [
    'Review: AI-assisted coding can introduce defects.',
    'Review: You may use AI to help during code review.',
    'You may use an AI tool during code review only after you form your own opinion.'
  ]) assert.equal(parse(text).review.status,'unknown',text)
  assert.equal(parse('Review: You must review AI-generated output.').review.status,'require')
})
test('a local audience heading can identify an agent but never authorize it',()=>{
  const rule='Do not open a PR until the user has supplied a description.'
  assert.equal(parse('## Instructions for coding agents\n'+rule).posting.status,'conditional')
  assert.equal(parse('## Instructions for coding agents\n## Contributors\n'+rule).posting.status,'unknown')
  assert.equal(parse('Autonomous agents are not allowed to contribute.').posting.status,'forbid')
  assert.equal(parse('AI agents may not post unless approved.').posting.status,'conditional')
  assert.equal(parse('Autonomous agents are not allowed to contribute. PRs will close without notice.').posting.status,'forbid')
  assert.equal(parse('The PR description must be written by you, a human.').description.status,'forbid')
  assert.equal(parse('AI content must be separated and disclosed.').disclosure.status,'require')
  assert.equal(parse('AI content must be labelled and disclosed. Do not include transcripts.').disclosure.status,'require')
})
test('reStructuredText heading underlines are not opening code fences',()=>{
  const r=parse('.. _guide:\n\nContributors\n~~~~~~~~~~~~\n\n- Do not allow an AI agent to submit PRs on your behalf.')
  assert.equal(r.posting.status,'forbid')
})
test('distinguish full delegation from a requirement to write in your own words',()=>{
  const limited=parse("Don't rely on an LLM to write the entire PR description or replies.")
  assert.equal(limited.prose.status,'conditional')
  assert.equal(limited.description.status,'conditional')
  assert.equal(limited.posting.status,'unknown')
  assert.equal(limited.coding.status,'unknown')
  const personal=parse('PR descriptions and review responses must be in your own words.')
  assert.equal(personal.description.status,'forbid')
  assert.equal(personal.prose.status,'forbid')
  assert.equal(parse('Do not feed comments into AI to generate replies.').prose.status,'forbid')
  assert.equal(parse('## AI contributions\nChanges must be reviewed and tested by the human contributor.').review.status,'require')
})
