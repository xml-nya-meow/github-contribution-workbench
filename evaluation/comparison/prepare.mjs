import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {reviewStudy} from '../incremental/study.mjs'
import {checkObservation} from '../incremental/observations.mjs'
import {aggregate} from '../incremental/summary.mjs'
import {validRepo} from '../../extension/core/target.mjs'
import {sourceUrl} from '../../extension/core/sources.mjs'
import {retainedResults,jointCounts} from './retention.mjs'

const methods=['full','demand']
const windows=['cold','first','later','total']
const hit=r=>r.anchored && r.grade==='supported'
const value=r=>r.status??r.fit
const both=fn=>Object.fromEntries(methods.map(key=>[key,fn(key)]))
const table=fn=>Object.fromEntries(windows.map(key=>[key,fn(key)]))

function project(spec,ref,sample) {
  const {repo,rev}=spec
  assert.ok(validRepo(repo) && /^[0-9a-f]{40}$/.test(rev))
  const places={}
  const locate=(id,path,line,end)=>{
    places[id]={path,line,end,url:sourceUrl({repo,rev,path},line,end)}
  }
  function result(row) {
    row.ids.forEach((id,i)=>locate(id,...row.citations[i]))
    return {value:value(row),strict:hit(row),anchor:row.anchored,grade:row.grade,
      gap:row.gap,rejected:row.reason??row.rejected,ids:row.ids}
  }
  const blocks=both(k=>[sample[k].policy.rows,...sample[k].tasks])
  const rows=blocks.full.flatMap((part,step)=>part.map((r,j)=>{
    const other=blocks.demand[step][j]
    const note=step?ref.tasks[step-1][r.topic].note:ref.checks.find(x=>x.key===r.action)?.note
    const required=r.required.map(({id,path,line,end,kind},p)=>{
      locate(id,path,line,end)
      const b=other.required[p]
      const phase=b.followup??(b.initial?'start':(b.atPolicy??b.selected)?'lookup':'missing')
      return {id,kind,phase,omitted:!!b.atPolicy&&!b.selected}
    })
    return {step,number:r.number,key:r.topic??r.action,want:r.want,note,required,full:result(r),demand:result(other)}
  }))
  const steps=sample.demand.issueCosts.map(c=>({
    from:c.from,restarted:c.restarted,reread:!!c.reread,
    policyLookups:c.reread?.lookups??0,issueLookups:c.cost.lookups??0
  }))
  return {repo,places,rows,steps,lookups:sample.demand.policy.cost.lookups}
}

// Read only the same allowlisted public records as the command-line report.
// Include the pinned human-readable reference, never raw model output.
export async function comparison(choice) {
  const flags=choice==='followup'?['--followup']:choice?['--continued']:[]
  const {roster,reference,path,continued,followup}=await reviewStudy(flags)
  const body=await readFile(new URL('observations.jsonl',path),'utf8')
  const samples=body.trim().split(/\r?\n/).map(line=>JSON.parse(line))
  assert.equal(samples.length,roster.length)
  const projects=samples.map((s,i)=>{
    checkObservation(s,roster[i],reference[i],continued,followup)
    return project(roster[i],reference[i],s)
  })
  const summary=aggregate(samples,continued)
  function metrics(indices,w) {
    const part=indices.map(i=>samples[i])
    const a=part.length===samples.length?summary:aggregate(part,continued)
    const rows=indices.flatMap(i=>projects[i].rows).filter(r=>w==='total' ||
      (w==='cold'?r.step===0:w==='first'?r.step<=1:r.step>=2))
    const known=rows.filter(r=>r.want!=='unknown')
    const measures=both(k=>{
      const cost=a[k].costs[w]
      const strict=known.filter(r=>r[k].strict).length
      assert.equal(strict,cost.strict)
      const opening=w==='later'?{}:{
        firstRequest:a[k].opening.first.tokens.input_tokens,
        furtherInput:a[k].opening.later.tokens.input_tokens
      }
      return {input:cost.tokens.input_tokens,cached:cost.tokens.cached_input_tokens,
        ...opening,
        uncached:cost.uncached,output:cost.tokens.output_tokens,reasoning:cost.tokens.reasoning_output_tokens,
        peak:cost.peak,ms:cost.ms,lookups:cost.lookups,requests:cost.requests,
        strict,exact:known.filter(r=>r[k].value===r.want).length,
        additional:rows.filter(r=>r.want==='unknown' && r[k].value!=='unknown').length,
        solo:known.filter(r=>r[k].strict&&!r[k==='full'?'demand':'full'].strict).length}
    })
    const result={count:known.length,faster:a.demand.paired[w].ms.lower,...measures}
    if (indices.length===1) result.retention=retainedResults(rows,result)
    return result
  }
  for (const [i,p] of projects.entries()) {
    p.cut=summary.pairs[i].cut
    p.windows=table(w=>metrics([i],w))
  }
  const all=table(w=>metrics(projects.map((_,i)=>i),w))
  for (const w of windows) all[w].joint=jointCounts(projects.map(p=>p.windows[w].retention))
  return {continued,followup,projects,windows:all}
}
