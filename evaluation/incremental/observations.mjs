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
  'sections paragraphs added chars truncated grade gap explicit initial atPolicy reason followup delivery steps remaining restarted').split(' '))
const fixedStrings=new Set([...dimensions,...topics,model,...('unknown allow forbid require conditional caution free conflict '+
  'applies depends exempt rule condition exception supported partial contradicted unclear none actor scope timing force '+
  'steps evidence other shape duplicate unmatched detail nonempty_unknown no_citation unavailable_id duplicate_id unintroduced_code now earlier').split(' ')])
const validGrades=['supported','partial','contradicted','unclear']

// Recompute the objective part of support from the public receipt. All
// arms must agree on the one source location for a given paragraph ID.
export function checkEvidence(row,expected,files,positions,shared=false) {
  const policy=!!row.action
  const required=policy?(expected?['rule','condition','exception'].flatMap(kind=>
    expected[kind+'s'].map(id=>[id,kind])):[]):expected.ids.map(id=>[id,undefined])
  assert.deepEqual(row.required.map(p=>[p.id,p.kind]),required)
  const locate=(id,place)=>{
    const [path,a,b]=place
    assert.ok(Number.isSafeInteger(id) && id>0 && files.includes(path))
    assert.ok(Number.isSafeInteger(a) && Number.isSafeInteger(b) && a>0 && a<=b)
    if (positions.has(id)) assert.deepEqual(place,positions.get(id))
    positions.set(id,place)
  }
  assert.equal(row.ids.length,new Set(row.ids).size)
  assert.equal(row.citations.length,row.ids.length)
  row.ids.forEach((id,i)=>locate(id,row.citations[i]))
  const value=row.status??row.fit
  assert.equal(value!=='unknown',row.ids.length>0)
  for (const p of row.required) {
    locate(p.id,[p.path,p.line,p.end])
    assert.equal(p.cited,row.ids.includes(p.id))
    assert.ok(!p.cited || p.selected)
    assert.ok(!p.initial || (p.atPolicy??p.selected))
    if (!policy && p.selected && !p.atPolicy) assert.ok(shared && ['now','earlier'].includes(p.followup))
    else assert.equal(p.followup,undefined)
    if (p.kind==='exception') assert.equal(p.explicit,row.exceptionIds.includes(p.id))
  }
  let near
  if (policy) {
    const primary=row.required.find(p=>p.id===expected?.primary)
    assert.equal(row.selected,primary?.selected??null)
    assert.ok(row.exceptionIds.every(id=>row.ids.includes(id)))
    near=primary && row.citations.some(([path,a,b])=>path===primary.path && a<=primary.line+2 && b>=primary.line-2)
  } else near=row.required.some(p=>p.cited)
  assert.equal(row.anchored,!!near && value===row.want)
}

// Publishing is by allowlist. Free text, titles, prompts, model reasoning,
// original passages, author names and local directories cannot enter a row.
export function checkObservation(sample,spec,ref,continued=false,followup=false) {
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
  const positions=new Map()
  const grade=(row,positive)=>{
    if (positive) {
      assert.ok(validGrades.includes(row.grade))
      assert.equal(row.grade==='supported',row.gap==='none')
    } else assert.equal(row.grade,undefined)
  }
  if (continued) assert.equal(sample.reuse,undefined)
  for (const arm of continued?['full','demand']:['full','demand','reuse']) {
    const {policy,tasks,issueCosts,accounts:spent}=sample[arm]
    assert.equal(tasks.length,3)
    assert.equal(issueCosts.length,3)
    if (arm!=='reuse') {
      assert.deepEqual(policy.rows.map(r=>r.action),dimensions)
      for (const row of policy.rows) {
        const expected=ref.checks.find(c=>c.key===row.action)
        assert.equal(row.want,expected?.status??'unknown')
        checkEvidence(row,expected,spec.files,positions)
        grade(row,row.status!=='unknown')
      }
    } else assert.equal(policy,undefined)
    let added=new Set(),calls=0,origin,policyCalls
    for (const [j,task] of tasks.entries()) {
      const spent=issueCosts[j]
      const detached=followup && arm==='demand' && j>0 && tasks[j-1].some(r=>r.rejected) && !spent.reread
      assert.equal(!!spent.restarted,detached)
      if (arm==='demand') {
        if (j===0) assert.ok(!spent.reread)
        if (!j || spent.reread) {
          assert.equal(spent.from,undefined)
          origin=spent.number
        } else assert.equal(spent.from,origin)
      } else assert.ok(!spent.reread && spent.from===undefined)
      if (continued && arm==='demand') {
        if (!j || spent.reread || detached) {
          added=new Set()
          if (!detached) policyCalls=(spent.reread??policy.cost).lookups
          calls=policyCalls
        }
        const {steps,remaining}=spent.delivery
        assert.equal(steps.length,spent.cost.lookups)
        calls+=steps.length
        assert.ok(remaining>=0 && calls+remaining<=3)
        for (const id of steps.flatMap(s=>s.added)) {
          assert.ok(!added.has(id))
          added.add(id)
        }
      }
      assert.deepEqual(task.map(r=>r.topic),topics)
      assert.equal(issueCosts[j].number,spec.issues[j].number)
      for (const row of task) {
        assert.equal(row.number,spec.issues[j].number)
        assert.equal(row.want,ref.tasks[j][row.topic].fit)
        checkEvidence(row,ref.tasks[j][row.topic],spec.files,positions,continued && arm==='demand')
        if (continued) assert.equal(!!row.reason,row.rejected)
        for (const p of row.required) if (p.followup) {
          assert.ok(added.has(p.id))
          assert.equal(p.followup==='now',spent.delivery.steps.some(s=>s.added.includes(p.id)))
        }
        grade(row,row.fit!=='unknown')
      }
    }
    // The public export keeps only the cost of each reread. Restore the
    // private record's nesting before checking all per-request token sums.
    const issues=issueCosts.map(({reread,...item})=>({...item,reread:reread && {cost:reread}}))
    const run={model,policy:policy??sample.full.policy,issues,
      coldMs:spent.cold.ms,firstMs:spent.first.ms,totalMs:spent.total.ms}
    const rebuilt=accounts(run)
    assert.deepEqual(rebuilt,spent)
    assert.ok(run.totalMs>=run.firstMs && run.firstMs>=run.coldMs)
  }
}
