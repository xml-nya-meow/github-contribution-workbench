// Trace a policy or a single issue topic to the same primary sources in
// every arm. No account, network access or model output is needed.
import {readFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import {sourceUrl} from '../../extension/core/sources.mjs'
import {checkObservation} from './observations.mjs'
import {reviewStudy} from './study.mjs'

function stage(p) {
  if (p.followup) return 'task lookup '+p.followup+(p.cited?'/cited':'/available')
  const seen=p.atPolicy??p.selected
  if (!seen) return 'unread'
  const where=p.initial?'initial':'lookup'
  return where+'/'+(!p.selected?'omitted for task':p.cited?'cited':'available')
}

export function inspect(spec,ref,sample,key,topic) {
  const task=topic!==undefined
  const fields=task && sample.reuse?['full','demand','reuse']:['full','demand']
  const rows=fields.map(arm=>task?
    sample[arm].tasks.flat().find(r=>r.number===Number(key) && r.topic===topic):
    sample[arm].policy.rows.find(r=>r.action===key))
  if (rows.some(r=>!r)) throw Error('Unknown action or issue topic')
  const note=task?ref.tasks.find(t=>t.number===Number(key))[topic].note:ref.checks.find(c=>c.key===key)?.note
  const out=[spec.repo+' '+key+(task?' '+topic:''),'Reference '+rows[0].want+(note?'\n'+note:'')]
  const link=(path,start,end)=>sourceUrl({repo:spec.repo,rev:spec.rev,path},start,end)
  for (const [i,r] of rows.entries()) {
    const summary=[fields[i],r.fit??r.status,r.rejected?'rejected':'',r.reason,r.anchored?'anchored':'',
      r.grade,r.gap==='none'?'':r.gap].filter(Boolean)
    out.push(summary.join(' · '))
  }
  out.push('Evidence in order '+fields.join(' / '))
  for (const [i,{id,path,line,end,kind}] of rows[0].required.entries()) {
    const stages=rows.map(r=>{
      const p=r.required[i]
      if (p?.id!==id || p.kind!==kind || p.line!==line || p.end!==end || p.path!==path) throw Error('Changed locator')
      return stage(p)
    })
    out.push([id,kind??'task',stages.join(' | '),link(path,line,end)].join(' '))
  }
  for (const [i,r] of rows.entries()) {
    for (const [path,a,b] of r.citations) {
      if (!r.required.some(p=>p.path===path && p.line===a && p.end===b)) {
        out.push(fields[i]+' additional citation '+link(path,a,b))
      }
    }
  }
  return out.join('\n')
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url) {
  const {args:[repo,key,topic],roster,reference,path,continued,followup}=await reviewStudy()
  const i=roster.findIndex(s=>s.repo===repo)
  if (i<0 || !key) throw Error('Pass owner/project and either ACTION or ISSUE_NUMBER TOPIC')
  const lines=await readFile(new URL('observations.jsonl',path),'utf8')
  const sample=JSON.parse(lines.trim().split(/\r?\n/)[i])
  checkObservation(sample,roster[i],reference[i],continued,followup)
  console.log(inspect(roster[i],reference[i],sample,key,topic))
}
