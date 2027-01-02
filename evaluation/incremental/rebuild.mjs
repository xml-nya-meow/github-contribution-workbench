import {readFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
import {publicFacts,issueQuestion} from '../../extension/core/applicability.mjs'
import {indexGuides} from '../../extension/core/paragraphs.mjs'
import {sectionReader} from '../../extension/core/sections.mjs'
import {model,reconstruct,sequence} from './trial.mjs'
import {policyScores,issueScores} from './marking.mjs'
import {accounts} from './costs.mjs'
import {inputs} from './fixtures.mjs'
import {blindPacket} from './grading.mjs'
import roster from './roster.json' with {type:'json'}
import reference from './reference.json' with {type:'json'}

export const readJson=async path=>JSON.parse(await readFile(path,'utf8'))
export const arms=['full','demand','reuse']

// No judgments are inferred during replay. Every saved answer is rebound to
// the section transcript and to the original issue-specific evidence set.
export async function rebuild(root,folder,i,spec=roster[i],ref=reference[i],continued=false,followup=false) {
  assert.equal(spec.repo,ref.repo)
  const cases=await Promise.all(spec.issues.map((_,j)=>inputs(root,spec,j)))
  const docs=cases[0].docs,index=await indexGuides(docs)
  const candidates=[],runs={},sample={repo:spec.repo,fullFirst:sequence(i,continued)[0]==='full'}
  const methods=continued?['full','demand']:arms
  for (const arm of methods) {
    const run=runs[arm]=await readJson(resolve(folder,i+'-'+arm+'.json'))
    assert.equal(!!run.continued,continued)
    assert.equal(!!run.followup,followup)
    assert.equal(run.arm,arm)
    assert.equal(run.repo,spec.repo)
    assert.equal(run.rev,spec.rev)
    assert.equal(run.model,model)
    if (run.failed) throw Error('Incomplete '+spec.repo+' '+arm+'. Preserve logs and report separately.')
    const mode=arm==='demand'?'demand':'full'
    const read=await reconstruct(docs,mode,run.policy)
    if (arm==='reuse') assert.deepEqual(run.policy,runs.full.policy)
    const scored=sample[arm]={accounts:accounts(run),tasks:[],issueCosts:[],
      wallMs:run.wallMs,setupMs:run.setupMs,exitMs:run.exitMs}
    if (arm!=='reuse') {
      const policy=scored.policy=policyScores(index,ref,read,run)
      scored.additions=run.policy.steps.map(s=>({sections:s.sections,paragraphs:s.paragraphs,
        added:s.added,chars:s.chars,truncated:s.truncated}))
      for (const f of read.report.accepted) {
        const target=policy.rows.find(r=>r.action===f.action)
        const {action,status,rule,when,ids,exceptions}=f
        candidates.push({target,claim:{action,status,rule,when,ids,exceptions}})
      }
    }
    let current=read,transcript
    for (const [j,issue] of run.issues.entries()) {
      if (issue.reread) current=await reconstruct(docs,mode,issue.reread)
      if (issue.from!=null) assert.ok(spec.issues.slice(0,j).some(q=>q.number===issue.from))
      const shared=continued && arm==='demand'
      const detached=followup && shared && j>0 && run.issues[j-1].rows.some(r=>r.rejected) && !issue.reread
      assert.equal(!!issue.restarted,detached)
      if (shared && (!j || issue.reread || detached)) {
        transcript=await sectionReader(docs,mode)
        assert.ok(transcript.tool)
        for (const {sections,paragraphs} of current.steps) transcript.read({sections,paragraphs})
        assert.equal((await transcript.packet()).snapshot,current.packet.snapshot)
      }
      const reading=detached?{...current,restart:{outline:transcript.outline()}}:current
      const q=issueQuestion(cases[j].snapshot,reading,arm==='full'||shared,transcript?.lookupsLeft())
      let delivery
      if (continued) assert.equal(q.prompt.length,issue.cost.promptChars)
      if (shared) {
        if (j) assert.notEqual(issue.from!=null,!!issue.reread)
        const {before,after,steps,remaining,coverage}=issue.delivery
        assert.equal((await transcript.packet()).snapshot,before)
        const offset=transcript.steps.length
        for (const {sections,paragraphs} of steps) transcript.read({sections,paragraphs})
        assert.deepEqual(transcript.steps.slice(offset),steps)
        assert.equal(steps.length,issue.cost.lookups)
        assert.equal(steps.reduce((n,s)=>n+s.chars,0),issue.cost.addedChars)
        q.packet=await transcript.packet()
        assert.equal(after,q.packet.snapshot)
        assert.equal(remaining,transcript.lookupsLeft())
        assert.deepEqual(coverage,[q.packet.included,q.packet.total])
        delivery={steps,remaining,coverage}
      }
      const rows=issueScores(q,ref.tasks[j],issue,current)
      if (continued) {
        for (const r of rows) {
          const reply=issue.rows.find(t=>t.topic===r.topic)
          if (r.rejected) r.reason=reply.reason
          if (shared) for (const p of r.required) {
            if (p.selected && !p.atPolicy) p.followup=delivery.steps.some(s=>s.added.includes(p.id))?'now':'earlier'
          }
        }
      }
      scored.tasks.push(rows)
      scored.issueCosts.push({number:issue.number,sourceMs:issue.sourceMs,preparedMs:issue.preparedMs,
        durationMs:issue.durationMs,adviceMs:issue.adviceMs,from:issue.from,available:issue.available.length,
        reread:issue.reread?.cost,cost:issue.cost,...(delivery?{delivery}:{}),
        ...(detached?{restarted:true}:{})})
      for (const {topic,fit,detail,ids} of issue.rows) {
        if (fit==='unknown') continue
        const target=rows.find(r=>r.topic===topic)
        candidates.push({target,claim:{number:issue.number,topic,fit,detail,ids}})
      }
    }
  }
  const facts=cases.map(c=>publicFacts(c.snapshot))
  // Include locators for missed evidence too, even when no arm cited it.
  // They are added to the public diagnostics, never the grading prompt.
  for (const arm of methods) {
    const {policy,tasks}=sample[arm]
    for (const row of [...(policy?.rows??[]),...tasks.flat()]) {
      for (const p of row.required) {
        const {file,line,end}=index.rows[p.id-1]
        const path=index.files[file-1].path
        if (p.path) assert.deepEqual([p.path,p.line],[path,line])
        Object.assign(p,{path,line,end})
      }
    }
  }
  return {sample,packet:blindPacket(index,ref,facts,candidates)}
}
