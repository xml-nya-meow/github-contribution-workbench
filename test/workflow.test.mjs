import test from 'node:test'
import assert from 'node:assert/strict'
import {policy} from '../extension/core/policy.mjs'
const read=text=>policy([{type:'guide',repo:'sample/example',rev:'x',path:'guide.md',text}])

test('submission prerequisites and change-specific invitations stay separate',()=>{
  assert.equal(read('Contributions are welcome.').access.status,'allow')
  assert.equal(read('We do not accept contributions with generated artwork.').access.status,'unknown')
  assert.equal(read('We only accept contributions by invitation.').access.status,'unknown')
  assert.equal(read('We welcome contributions.\nYou must be sponsored before submission.').access.status,'conditional')
  assert.equal(read('Do not discuss it before starting.').discussion.status,'unknown')
  assert.equal(read('You should discuss it before starting.').discussion.status,'caution')
  assert.equal(read('The safest is to discuss the plan first.').discussion.status,'caution')
  assert.equal(read('It is advisable to talk to us before coding.').discussion.status,'caution')
  assert.equal(read('You must discuss the recommended approach first.').discussion.status,'require')
  assert.equal(read('Before implementing an API change, open an issue.').discussion.status,'require')
})
test('assignment of reviewers is not a claim and label alternatives survive',()=>{
  assert.equal(read('When a PR has the Needs Issue Assignment label, a timer starts.').claim.status,'unknown')
  assert.equal(read('Read their guide before you start since our issue assignment and PR rules do not apply.').claim.status,'unknown')
  assert.equal(read('Ask before you escalate.').discussion.status,'unknown')
  assert.equal(read('When in doubt, ask before committing time to a patch.').discussion.status,'caution')
  assert.equal(read('Use a draft PR before we assign a reviewer to an issue.').claim.status,'unknown')
  assert.equal(read('An issue must be assigned to you before a PR, or it must have the help wanted label.').claim.status,'conditional')
  assert.equal(read('Unassigned issues are available.').assignment.status,'free')
})
test('recognize checks without upgrading suggestions and commands',()=>{
  assert.equal(read('Tests must pass before merging.').tests.status,'require')
  assert.equal(read('You should write tests.').tests.status,'caution')
  assert.equal(read('You do not need to add tests.').tests.status,'unknown')
  assert.equal(read('Run tests.').tests.status,'unknown')
  assert.equal(read('You must not add tests for this.').tests.status,'unknown')
})
test('check, claim, and wait for assignment have different triggers',()=>{
  const r=read('Before starting, please check whether the issue is assigned to anyone.\nPlease claim the issue by leaving a comment.')
  assert.equal(r.assignment.status,'unknown')
  assert.equal(r.claim.status,'require')
  const direct=read('We do not assign issues. An issue is claimed by opening a PR, no need to announce it.')
  assert.equal(direct.assignment.status,'free')
  assert.equal(direct.claim.status,'free')
  assert.notEqual(read('An issue is not claimed by opening a PR.').claim.status,'free')
  assert.equal(read('We do not assign issues until a proposal has been accepted.').assignment.status,'unknown')
  assert.notEqual(read('Do not work on an issue assigned to someone else before submitting a PR.').claim.status,'require')
})
