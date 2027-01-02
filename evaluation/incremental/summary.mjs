import {compare} from '../numbered/score.mjs'
import {topics} from '../../extension/core/applicability.mjs'
import {topicCounts} from './marking.mjs'
import {groupCosts,pairedCosts,openingCosts} from './costs.mjs'

const arms=['full','demand','reuse']
const windows=['cold','first','later','total']
const by=(names,fn)=>Object.fromEntries(names.map(name=>[name,fn(name)]))
const strict=r=>r.anchored && r.grade==='supported'
const count=(list,predicate)=>list.filter(predicate).length

// Attribute the first observed loss, without assuming missing text caused
// a wrong judgment. Count positive reference rows only, including cases
// where the coarse status was correct and the qualification was incomplete.
export function pipeline(rows) {
  const known=rows.filter(r=>r.want!=='unknown')
  const pointers=known.flatMap(r=>r.required)
  const atPolicy=p=>p.atPolicy??p.selected
  const losses={neverDelivered:0,droppedForIssue:0,rejected:0,abstained:0,wrong:0,anchor:0,
    partial:0,contradicted:0,unclear:0}
  for (const r of known) {
    if (strict(r)) continue
    const status=r.status??r.fit
    if (r.required.some(p=>!atPolicy(p) && !p.selected)) losses.neverDelivered++
    else if (r.required.some(p=>!p.selected)) losses.droppedForIssue++
    else if (r.rejected) losses.rejected++
    else if (status==='unknown') losses.abstained++
    else if (status!==r.want) losses.wrong++
    else if (!r.anchored) losses.anchor++
    else if (['partial','contradicted','unclear'].includes(r.grade)) losses[r.grade]++
    else throw Error('Missing support grade')
  }
  return {positive:known.length,strict:count(known,strict),losses,
    correctButIncomplete:count(known,r=>(r.fit??r.status)===r.want&&!strict(r)),
    references:pointers.length,initial:count(pointers,p=>p.initial),
    recovered:count(pointers,p=>!p.initial&&atPolicy(p)),atPolicy:count(pointers,atPolicy),
    fromCurrentTask:count(pointers,p=>p.followup==='now'),fromEarlierTask:count(pointers,p=>p.followup==='earlier'),
    droppedForIssue:count(pointers,p=>atPolicy(p)&&!p.selected),
    supplied:count(pointers,p=>p.selected),cited:count(pointers,p=>p.cited),
    explicitExceptions:count(pointers,p=>p.explicit)}
}
const differences=rows=>by(['actor','scope','timing','force','exception','steps','evidence','other'],
  gap=>count(rows,r=>r.gap===gap))
const policy=(s,arm)=>s[arm==='reuse'?'full':arm].policy
const rowCosts=(s,arm)=>{
  const tasks=s[arm].tasks
  const cold=count(policy(s,arm).rows,strict)
  const first=cold+count(tasks[0],strict)
  const later=count(tasks.slice(1).flat(),strict)
  return {cold,first,later,total:first+later}
}
function article(samples,arm,previous) {
  const policies=samples.flatMap(s=>policy(s,arm).rows)
  const first=samples.flatMap(s=>s[arm].tasks[0])
  const later=samples.flatMap(s=>s[arm].tasks.slice(1).flat())
  const tasks=[...first,...later]
  const required=policies.filter(r=>r.want!=='unknown')
  const reference=previous[arm==='reuse'?'full':arm]
  const exceptions=required.filter(r=>r.required.some(p=>p.kind==='exception'))
  return {
    policy:{...reference,positive:required.length,exceptionCases:exceptions.length,pipeline:pipeline(policies),
      completeSelection:count(required,r=>r.required.every(p=>p.selected)),
      completeCitations:count(required,r=>r.required.every(p=>p.cited)),
      allExceptionCitations:count(exceptions,r=>r.required.filter(p=>p.kind==='exception').every(p=>p.cited)),
      gaps:differences(policies),conditionalCount:count(required,r=>r.want==='conditional'),
      falsePermissions:count(policies,r=>['allow','free'].includes(r.status)&&!['allow','free'].includes(r.want))},
    issues:{first:topicCounts(first),later:topicCounts(later),all:topicCounts(tasks),pipeline:pipeline(tasks),
      topics:by(topics,k=>topicCounts(tasks.filter(r=>r.topic===k))),gaps:differences(tasks)},
    opening:openingCosts(samples.map(s=>policy(s,arm).cost)),
    costs:by(windows,key=>groupCosts(samples.map(s=>s[arm].accounts[key]),
      samples.reduce((n,s)=>n+rowCosts(s,arm)[key],0))),
    paired:by(windows,key=>pairedCosts(samples.map(s=>[s.full.accounts[key],s[arm].accounts[key]]))),
    receipts:samples.flatMap(s=>s[arm].issueCosts).filter(c=>c.from!=null).length,
    restarts:samples.flatMap(s=>s[arm].issueCosts).filter(c=>c.restarted).length,
    rereads:samples.flatMap(s=>s[arm].issueCosts).filter(c=>c.reread).length
  }
}
export function aggregate(samples,continued=false) {
  const methods=continued?['full','demand']:arms
  const scored=compare(samples.map(s=>({repo:s.repo,fullFirst:s.fullFirst,full:s.full.policy,demand:s.demand.policy})))
  const pairs=samples.map(s=>({
    repo:s.repo,fullFirst:s.fullFirst,cut:s.demand.policy.coverage[0]<s.demand.policy.coverage[1] || !!s.demand.additions.length,
    ...by(methods,arm=>({support:rowCosts(s,arm),...by(windows,key=>{
      const {ms,tokens,uncached,peak}=s[arm].accounts[key]
      return {ms,input:tokens.input_tokens,uncached,peak}
    })}))
  }))
  return {owners:samples.length,pairs,...by(methods,arm=>article(samples,arm,scored))}
}

// Sensitivity to one owner, not a population confidence interval.
export function leaveOneOut(samples,continued=false) {
  if (samples.length<2) return null
  const groups=samples.map((s,i)=>aggregate(samples.filter((_,j)=>j!==i),continued))
  const range=f=>[Math.min(...groups.map(f)),Math.max(...groups.map(f))]
  return by(continued?['demand']:['demand','reuse'],arm=>({
    policyStrict:range(g=>g[arm].policy.strict-g.full.policy.strict),
    issueStrict:range(g=>g[arm].issues.all.strict-g.full.issues.all.strict),
    ...by(windows,key=>by(['ms','input','uncached'],measure=>range(g=>{
      const value=c=>measure==='input'?c.tokens.input_tokens:c[measure]
      return value(g[arm].costs[key])/value(g.full.costs[key])-1
    })))
  }))
}
