import assert from 'node:assert/strict'
import {accounts} from './costs.mjs'
import {dimensions} from '../../extension/core/semantic.mjs'
import {topics} from '../../extension/core/applicability.mjs'
import {model} from './trial.mjs'

const columns=new Set(('repo fullFirst full demand reuse accounts cold first later total ms tokens input_tokens '+
  'cached_input_tokens output_tokens reasoning_output_tokens uncached peak requests calls lookups tasks number topic '+
  'want fit ids rejected required id selected cited citations anchored issueCosts sourceMs preparedMs durationMs '+
  'adviceMs from available reread cost model promptChars prepareMs modelMs verifyMs totalMs wallMs setupMs exitMs '+
  'policy rows action raw status path line end kind exceptionIds turns initialChars addedChars coverage additions '+
  'sections paragraphs added chars truncated grade gap explicit initial atPolicy').split(' '))
const fixedStrings=new Set([...dimensions,...topics,model,...('unknown allow forbid require conditional caution free conflict '+
  'applies depends exempt rule condition exception supported partial contradicted unclear none actor scope timing force '+
  'steps evidence other shape duplicate unmatched').split(' ')])
const validGrades=['supported','partial','contradicted','unclear']

// Publishing is by allowlist. Free text, titles, prompts, model reasoning,
// original passages, author names and local directories cannot enter a row.
export function checkObservation(sample,spec,ref) {
  const validate=value=>{
    if (typeof value==='string') {
      if (value!==spec.repo && !spec.files.includes(value) && !fixedStrings.has(value)) throw Error('Non-public value')
    } else if (Array.isArray(value)) value.forEach(validate)
    else if (value!=null && typeof value==='object') {
      for (const [k,v] of Object.entries(value)) {
        if (!columns.has(k)) throw Error('Unlisted column '+k)
        validate(v)
      }
    } else if (typeof value==='number' && !Number.isFinite(value)) throw Error('Invalid metric')
  }
  validate(sample)
  assert.equal(sample.repo,spec.repo)
  assert.equal(sample.repo,ref.repo)
  const grade=(row,positive)=>{
    for (const p of row.required) {
      assert.ok(spec.files.includes(p.path) && Number.isSafeInteger(p.line) && Number.isSafeInteger(p.end))
      assert.ok(p.line>0 && p.line<=p.end)
    }
    if (positive) {
      assert.ok(validGrades.includes(row.grade))
      assert.equal(row.grade==='supported',row.gap==='none')
    } else assert.equal(row.grade,undefined)
  }
  for (const arm of ['full','demand','reuse']) {
    const {policy,tasks,issueCosts,accounts:spent}=sample[arm]
    assert.equal(tasks.length,3)
    assert.equal(issueCosts.length,3)
    if (arm!=='reuse') {
      assert.deepEqual(policy.rows.map(r=>r.action),dimensions)
      for (const row of policy.rows) {
        assert.equal(row.want,ref.checks.find(c=>c.key===row.action)?.status??'unknown')
        grade(row,row.status!=='unknown')
      }
    } else assert.equal(policy,undefined)
    for (const [j,task] of tasks.entries()) {
      assert.deepEqual(task.map(r=>r.topic),topics)
      assert.equal(issueCosts[j].number,spec.issues[j].number)
      for (const row of task) {
        assert.equal(row.number,spec.issues[j].number)
        assert.equal(row.want,ref.tasks[j][row.topic].fit)
        grade(row,row.fit!=='unknown')
      }
    }
    const run={model,policy:policy??sample.full.policy,issues:issueCosts,
      coldMs:spent.cold.ms,firstMs:spent.first.ms,totalMs:spent.total.ms}
    const rebuilt=accounts(run)
    assert.deepEqual(rebuilt,spent)
    assert.ok(run.totalMs>=run.firstMs && run.firstMs>=run.coldMs)
  }
}
