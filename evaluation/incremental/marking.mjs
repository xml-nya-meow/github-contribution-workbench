import {checkIssue,topics} from '../../extension/core/applicability.mjs'
import {score} from '../numbered/score.mjs'
import {dimensions} from '../../extension/core/semantic.mjs'

export function checks(index,ref) {
  function position(id) {
    const p=index.rows[id-1]
    if (!Number.isSafeInteger(id) || !p || id!==p.id) throw Error('Unknown reference paragraph')
    return {path:index.files[p.file-1].path,line:p.line}
  }
  const seen=new Set()
  return ref.checks.map(({key,status,primary,rules,conditions,exceptions})=>{
    if (!dimensions.includes(key) || seen.has(key) || !rules.includes(primary)) throw Error('Invalid reference action')
    seen.add(key)
    const required=[]
    for (const [kind,list] of Object.entries({rule:rules,condition:conditions,exception:exceptions})) {
      if (new Set(list).size!==list.length) throw Error('Duplicate reference')
      for (const id of list) required.push({...position(id),kind})
    }
    return {key,status,...position(primary),required}
  })
}
export function policyScores(index,ref,reading,run) {
  const cost={...run.policy.cost,totalMs:run.coldMs,
    promptChars:run.policy.cost.initialChars+run.policy.cost.addedChars}
  const result=score(checks(index,ref),{...reading,cost})
  const added=new Set(reading.steps.flatMap(s=>s.added))
  for (const row of result.rows) {
    const finding=reading.report.accepted.find(a=>a.action===row.action)
    row.ids=finding?.evidence.map(e=>e.id)??[]
    row.exceptionIds=finding?.exceptions.flatMap(e=>e.ids)??[]
    for (const pointer of row.required) {
      const paragraph=index.rows.find(p=>index.files[p.file-1].path===pointer.path && p.line===pointer.line)
      if (!paragraph) throw Error('Unlocatable qualification')
      pointer.id=paragraph.id
      pointer.initial=pointer.selected && !added.has(pointer.id)
      if (pointer.kind==='exception') pointer.explicit=row.exceptionIds.includes(pointer.id)
    }
  }
  return result
}

export function issueScores(question,ref,issue,policy=question) {
  if (issue.number!==ref.number || issue.snapshot!==question.packet.snapshot ||
      JSON.stringify(issue.available)!==JSON.stringify([...question.packet.byId.keys()])) throw Error('Changed issue input')
  const raw={number:issue.number}
  const rejected=new Set()
  for (const {topic,fit,detail,ids,rejected:invalid} of issue.rows) {
    if (Object.hasOwn(raw,topic) || !topics.includes(topic)) throw Error('Invalid issue row')
    raw[topic]={fit,detail,ids}
    if (invalid) rejected.add(topic)
  }
  const report=checkIssue(question,raw)
  const added=new Set(policy.steps?.flatMap(s=>s.added))
  return report.rows.map(({topic,fit,ids,rejected:invalid,evidence})=>{
    if (invalid) throw Error('Receipt no longer replays')
    const gold=ref[topic]
    const required=gold.ids.map(id=>{
      const atPolicy=policy.packet.byId.has(id)
      return {id,atPolicy,initial:atPolicy&&!added.has(id),selected:question.packet.byId.has(id),cited:ids.includes(id)}
    })
    return {number:issue.number,topic,want:gold.fit,fit,ids,rejected:rejected.has(topic),required,
      citations:evidence.map(e=>[e.path,e.line,e.end]),
      anchored:fit===gold.fit && required.some(p=>p.cited)}
  })
}

export function topicCounts(rows) {
  const count=fn=>rows.filter(fn).length
  const known=r=>r.want!=='unknown'
  const strict=r=>r.anchored && r.grade==='supported'
  const pointers=rows.flatMap(r=>r.required)
  const errors={missingEvidence:0,presentButAbstained:0,presentButWrongFit:0,rejected:0}
  for (const r of rows) if (known(r) && r.fit!==r.want) {
    if (r.required.some(p=>!p.selected)) errors.missingEvidence++
    else if (r.rejected) errors.rejected++
    else if (r.fit==='unknown') errors.presentButAbstained++
    else errors.presentButWrongFit++
  }
  return {n:rows.length,positive:count(known),exact:count(r=>known(r) && r.fit===r.want),
    silent:count(r=>!known(r) && r.fit==='unknown'),extra:count(r=>!known(r) && r.fit!=='unknown'),
    rejected:count(r=>r.rejected),wrongExemption:count(r=>r.fit==='exempt' && r.want!=='exempt'),
    allPresent:count(r=>known(r) && r.required.every(p=>p.selected)),
    anchored:count(r=>r.anchored),strict:count(strict),
    partial:count(r=>r.anchored && r.grade==='partial'),
    unsupported:count(r=>['contradicted','unclear'].includes(r.grade)),
    exemptions:count(r=>r.want==='exempt'),strictExemptions:count(r=>r.want==='exempt' && strict(r)),
    pointers:{total:pointers.length,selected:pointers.filter(p=>p.selected).length,cited:pointers.filter(p=>p.cited).length},
    errors}
}
