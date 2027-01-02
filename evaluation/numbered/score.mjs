import {score as scoreActions,totals} from '../semantic/score.mjs'
import {reviewed} from '../semantic/metrics.mjs'

export function score(checks,{packet,result,report,cost}) {
  // A whole file may be absent from an on-demand reading.
  const files=new Map(packet.files.map(f=>[f.path,f]))
  for (const {path} of checks) if (!files.has(path)) files.set(path,{path,chunks:[]})
  const scored=scoreActions(checks,{packet:{files:[...files.values()]},result,report,cost})
  for (const row of scored.rows) {
    const check=checks.find(c=>c.key===row.action)
    // Preserve the old +/-2 anchor. These pointers require an exact line hit,
    // even for two different qualifications within the same action.
    row.required=(check?.required??[]).map(({path,line,kind})=>({
      path,line,kind,
      selected:!!files.get(path)?.chunks.some(c=>c.start<=line && line<c.start+c.lines.length),
      cited:row.citations.some(([p,a,b])=>p===path && a<=line && b>=line)
    }))
  }
  return scored
}

function summarize(samples,arm) {
  const base=reviewed(samples,arm)
  const values=samples.map(s=>s[arm])
  const references=values.flatMap(v=>v.rows).filter(r=>r.want!=='unknown')
  const exceptions=references.filter(r=>r.required.some(p=>p.kind==='exception'))
  const pointers={}
  for (const kind of ['rule','condition','exception']) {
    const group=references.flatMap(r=>r.required).filter(p=>p.kind===kind)
    pointers[kind]={total:group.length,selected:group.filter(p=>p.selected).length,cited:group.filter(p=>p.cited).length}
  }
  // Partition verified misses and wrong answers once. Retrieval takes
  // precedence here without claiming the missing text caused the error.
  const errors={primaryMissing:0,qualificationMissing:0,ruleMissing:0,
    presentButAbstained:0,presentButWrongStatus:0,presentButLostToVerification:0}
  for (const r of references) {
    if (r.status===r.want) continue
    if (!r.selected) errors.primaryMissing++
    else if (r.required.some(p=>!p.selected && p.kind!=='rule')) errors.qualificationMissing++
    else if (r.required.some(p=>!p.selected)) errors.ruleMissing++
    else if (r.raw==='unknown') errors.presentButAbstained++
    else if (r.raw!==r.want) errors.presentButWrongStatus++
    else errors.presentButLostToVerification++
  }
  // Keep measured durations even when a failed turn reported no token usage.
  for (const key of Object.keys(base.tokens)) {
    if (values.some(v=>!Number.isFinite(v.cost.tokens?.[key]))) base.tokens[key]=null
  }
  if (base.tokens.input_tokens===null || base.tokens.output_tokens===null) {
    base.perAnchor=base.perSupportedAnchor=null
  }
  return {...base,errors,pointers,references:references.length,
    primaryCoverage:references.length?base.selected/references.length:null,
    exceptions:totals(exceptions),
    strictExceptions:exceptions.filter(r=>r.anchored && r.grade==='supported').length,
    turns:values.reduce((sum,v)=>sum+v.cost.turns,0),
    medianMs:values.length?base.medianMs:null,msPerStrict:base.strict?base.ms/base.strict:null}
}

// Positive differences mean the on-demand reading used or scored more.
export function compare(samples) {
  const pairs=samples.map(s=>{
    const full=summarize([s],'full'),demand=summarize([s],'demand')
    const delta=k=>full.tokens[k]===null || demand.tokens[k]===null?null:demand.tokens[k]-full.tokens[k]
    return {repo:s.repo,fullFirst:s.fullFirst,cut:s.demand.coverage[0]<s.demand.coverage[1],
      input:delta('input_tokens'),cached:delta('cached_input_tokens'),output:delta('output_tokens'),
      reasoning:delta('reasoning_output_tokens'),ms:demand.ms-full.ms,turns:demand.turns-full.turns,
      raw:demand.raw.exact-full.raw.exact,verified:demand.verified.exact-full.verified.exact,
      selected:demand.selected-full.selected,anchored:demand.anchored-full.anchored,strict:demand.strict-full.strict}
  })
  return {full:summarize(samples,'full'),demand:summarize(samples,'demand'),pairs}
}
