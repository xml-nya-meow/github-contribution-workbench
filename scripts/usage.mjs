const names=['input_tokens','cached_input_tokens','output_tokens','reasoning_output_tokens']
const empty=()=>Object.fromEntries(names.map(k=>[k,0]))
const sum=(list,get)=>list.reduce((n,s)=>n+get(s),0)
export function measuredUsage(ms,calls) {
  const tokens=empty()
  let peak=0,requests=0
  if (!Number.isFinite(ms) || ms<0) throw Error('Invalid time')
  for (const cost of calls) {
    if (!cost.requests?.length) throw Error('Missing inference records')
    for (const key of names) {
      const value=cost.tokens[key]
      if (!Number.isSafeInteger(value) || value<0 || value!==sum(cost.requests,r=>r[key])) throw Error('Invalid usage total')
      tokens[key]+=value
    }
    for (const r of cost.requests) {
      if (names.some(k=>!Number.isSafeInteger(r[k]) || r[k]<0) || r.cached_input_tokens>r.input_tokens ||
        r.reasoning_output_tokens>r.output_tokens) throw Error('Invalid usage subsets')
      requests++
      peak=Math.max(peak,r.input_tokens)
    }
  }
  return {ms,tokens,uncached:tokens.input_tokens-tokens.cached_input_tokens,
    peak,requests,calls:calls.length,lookups:sum(calls,c=>c.lookups??0)}
}

// Missing token telemetry cannot be represented as zero cost. Keep the
// verified subset available, but suppress whole-window totals on failure.
export function usage(ms,calls,incomplete=false) {
  const observed=measuredUsage(ms,calls.filter(Boolean))
  return incomplete?{ms,incomplete:true,tokens:null,observed}:observed
}

export function batchUsage(rows,elapsedMs,setupMs) {
  const block=(items,ms)=>usage(ms,items.flatMap(row=>[row.policy?.cost,row.advice?.cost]),
    items.some(row=>row.policy?.usageIncomplete || row.advice?.usageIncomplete))
  const later=rows.slice(1)
  return {first:block(rows.slice(0,1),setupMs+(rows[0]?.totalMs??0)),
    later:block(later,sum(later,r=>r.totalMs)),total:block(rows,elapsedMs),
    reused:rows.filter(row=>row.policy.reused).length,
    unavailable:rows.filter(row=>row.policy.unavailable || row.advice?.unavailable).length}
}
