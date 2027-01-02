import {measuredUsage as window} from '../../scripts/usage.mjs'
const names=['input_tokens','cached_input_tokens','output_tokens','reasoning_output_tokens']
const empty=()=>Object.fromEntries(names.map(k=>[k,0]))
const sum=(list,get)=>list.reduce((n,s)=>n+get(s),0)
const median=values=>{
  const sorted=values.slice().sort((a,b)=>a-b)
  const middle=Math.floor(sorted.length/2)
  return (sorted[middle]+sorted[sorted.length-1-middle])/2
}

// The first request is the opening context. Subsequent requests within
// that turn also count against the cost of a cold policy reading. Codex
// supplies token deltas per request but only a duration for the turn.
export function openingCosts(calls) {
  if (!calls.length || calls.some(c=>!c.requests?.length)) throw Error('Missing opening request')
  const part=records=>{
    const totals=empty()
    for (const name of names) totals[name]=sum(records,r=>r[name])
    return {requests:records.length,tokens:totals,uncached:totals.input_tokens-totals.cached_input_tokens}
  }
  const first=part(calls.map(c=>c.requests[0]))
  const later=part(calls.flatMap(c=>c.requests.slice(1)))
  for (const key of names) {
    if (first.tokens[key]+later.tokens[key]!==sum(calls,c=>c.tokens[key])) throw Error('Inconsistent policy cost')
  }
  return {first,later}
}
export function accounts(run) {
  if (run.failed || run.issues.length!==3) throw Error('Incomplete trial. Report failures separately')
  const policy=run.policy.cost
  const costs=run.issues.map(q=>[q.reread?.cost,q.cost].filter(Boolean))
  const calls=[policy,...costs.flat()]
  if (calls.some(c=>c.model!==run.model)) throw Error('Model drift')
  return {
    cold:window(run.coldMs,[policy]),
    first:window(run.firstMs,[policy,...costs[0]]),
    later:window(sum(run.issues.slice(1),q=>q.durationMs),costs.slice(1).flat()),
    total:window(run.totalMs,calls)
  }
}
export function groupCosts(group,strict=0) {
  if (!group.length) throw Error('No trials')
  const tokens=empty()
  for (const k of names) tokens[k]=sum(group,g=>g.tokens[k])
  const ms=sum(group,g=>g.ms)
  const cost=strict?{ms:ms/strict,input:tokens.input_tokens/strict,output:tokens.output_tokens/strict,
    all:(tokens.input_tokens+tokens.output_tokens)/strict}:null
  return {ms,medianMs:median(group.map(g=>g.ms)),tokens,uncached:sum(group,g=>g.uncached),
    peak:Math.max(...group.map(g=>g.peak)),medianPeak:median(group.map(g=>g.peak)),
    requests:sum(group,g=>g.requests),calls:sum(group,g=>g.calls),lookups:sum(group,g=>g.lookups),strict,cost}
}
export function pairedCosts(pairs) {
  const metrics={ms:v=>v.ms,input:v=>v.tokens.input_tokens,uncached:v=>v.uncached,
    output:v=>v.tokens.output_tokens,peak:v=>v.peak}
  return Object.fromEntries(Object.entries(metrics).map(([name,get])=>{
    const differences=pairs.map(([base,other])=>get(other)-get(base))
    const lower=differences.filter(v=>v<0).length
    const equal=differences.filter(v=>v===0).length
    return [name,{lower,equal,higher:pairs.length-lower-equal,medianDelta:median(differences)}]
  }))
}
