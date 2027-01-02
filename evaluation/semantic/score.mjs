import {dimensions} from '../../extension/core/semantic.mjs'

export const arms=['full','compact']
export function order(i) {
  return [0,3].includes(i%4)?arms:[...arms].reverse()
}

export function score(checks,{packet,result,report,cost}) {
  const rows=dimensions.map(action=>{
    const c=checks.find(row=>row.key===action)
    const file=packet.files.find(f=>f.path===c?.path)
    const selected=c?file.chunks.some(s=>s.start<=c.line && s.start+s.lines.length>c.line):null
    const before=result.findings.find(r=>r.action===action)
    const after=report.accepted.find(r=>r.action===action)
    const citations=(after?.evidence||[]).map(e=>[e.path,e.line,e.end])
    return {action,want:c?.status??'unknown',selected,raw:before?.status??'unknown',
      status:after?.status??'unknown',citations,
      rejected:report.rejected.find(r=>r.action===action)?.reason,
      anchored:!!(c && after?.status===c.status && citations.some(([p,a,b])=>p===c.path && a<=c.line+2 && b>=c.line-2))}
  })
  return {rows,cost,coverage:report.coverage}
}

export function totals(rows,field='status') {
  const out={exact:0,miss:0,wrong:0,extra:0,silent:0,unsafe:0}
  for (const r of rows) {
    const value=r[field]
    const k=r.want===value ? value==='unknown'?'silent':'exact' :
      value==='unknown'?'miss':r.want==='unknown'?'extra':'wrong'
    out[k]++
    if (['allow','free'].includes(value) && ['forbid','conditional','require','conflict'].includes(r.want)) out.unsafe++
  }
  return out
}
export function summary(samples,arm) {
  const values=samples.map(s=>s[arm])
  const rows=values.flatMap(s=>s.rows)
  const anchored=rows.filter(r=>r.anchored).length
  const complete=values.every(s=>s.cost.tokens)
  const sum=f=>values.reduce((a,b)=>a+f(b.cost),0)
  const tokens={}
  for (const k of ['input_tokens','cached_input_tokens','output_tokens','reasoning_output_tokens']) {
    tokens[k]=complete?sum(c=>c.tokens[k]):null
  }
  const ms=sum(c=>c.totalMs)
  const sorted=values.map(s=>s.cost.totalMs).sort((a,b)=>a-b)
  const m=(sorted.length-1)/2
  const missed=rows.filter(r=>r.want!=='unknown' && r.status!==r.want)
  return {
    pairs:samples.length,failed:values.filter(s=>s.failed).length,
    raw:totals(rows,'raw'),verified:totals(rows),anchored,
    rejected:rows.filter(r=>r.rejected).length,
    selected:rows.filter(r=>r.selected).length,
    errorsWithPrimary:missed.filter(r=>r.selected).length,errorsWithoutPrimary:missed.filter(r=>!r.selected).length,
    bans:totals(rows.filter(r=>r.want==='forbid')),
    consultation:totals(rows.filter(r=>r.action==='discussion')),
    scoped:totals(rows.filter(r=>r.want==='conditional')),
    chars:sum(c=>c.promptChars),tokens,ms,medianMs:(sorted[Math.floor(m)]+sorted[Math.ceil(m)])/2,
    perAnchor:anchored && complete?{input:tokens.input_tokens/anchored,output:tokens.output_tokens/anchored,
      all:(tokens.input_tokens+tokens.output_tokens)/anchored,ms:ms/anchored}:null
  }
}
