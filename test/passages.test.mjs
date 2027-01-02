import assert from 'node:assert/strict'
import test from 'node:test'
import {passages} from '../extension/core/passages.mjs'
import {policy} from '../extension/core/policy.mjs'
const inspect=text=>policy([{repo:'demo/project',path:'guide.rst',type:'guide',text}])
test('preserve multiline negation and precise callout citations',()=>{
  const r=inspect('> [!IMPORTANT]\n> Agents must not push changes.\n\nYou are not\nrequired to disclose AI usage.\n\n> AI-generated code is forbidden.')
  assert.equal(r.posting.evidence[0].line,2)
  assert.equal(r.disclosure.status,'unknown')
  assert.equal(r.coding.status,'unknown')
})
test('isolated quotations, commented policy, and RST examples cannot introduce rules',()=>{
  const s='.. code-block:: text\n\n    AI-generated code is forbidden.\n\n.. ignored\n   Agents must not post replies.\n\n<!--\nYou must disclose AI usage.\n-->\n\nAdd tests for new features.'
  const r=inspect(s)
  for (const key of ['posting','disclosure','coding']) assert.equal(r[key].status,'unknown')
  assert.equal(r.tests.evidence[0].line,12)
  assert.equal(r.tests.status,'conditional')
})
test('join only within each item and keep section boundaries',()=>{
  const rows=[...passages('Agent tools\n===========\n\n- Review all\n  generated edits.\n- Publish manually.\n\n## Tests\n- Run checks.')]
  assert.deepEqual(rows.map(r=>[r.line,r.end,r.heading]),[[4,5,'agent tools'],[6,6,'agent tools'],[9,9,'tests']])
  assert.equal(rows[2].prior,'')
})
