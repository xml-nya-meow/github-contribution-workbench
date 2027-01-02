import {topics} from '../../extension/core/applicability.mjs'

// A matching total can hide a lost exception in one project offset by a
// different gain in another. Pair only the same positive reference cells.
function cells(a,b) {
  if (a.length!==b.length) throw Error('Missing paired row')
  const pairs=[]
  for (const [i,left] of a.entries()) {
    const right=b[i]
    for (const k of ['action','topic','number','want']) {
      if (left[k]!==right[k]) throw Error('Unmatched rows')
    }
    if (left.want!=='unknown') pairs.push([left,right])
  }
  return pairs
}
const exact=row=>(row.status??row.fit)===row.want
const strict=row=>exact(row) && row.anchored && row.grade==='supported'
function tally(pairs,hit=strict) {
  const counts={both:0,fullOnly:0,otherOnly:0,neither:0}
  for (const [left,right] of pairs) {
    counts[hit(left)?hit(right)?'both':'fullOnly':hit(right)?'otherOnly':'neither']++
  }
  return counts
}
export function pairedQuality(samples,arm) {
  if (!['demand','reuse'].includes(arm)) throw Error('Unknown comparison')
  const policies=samples.flatMap(s=>cells(s.full.policy.rows,(arm==='reuse'?s.full:s[arm]).policy.rows))
  const tasks=[0,1,2].map(i=>samples.flatMap(s=>cells(s.full.tasks[i],s[arm].tasks[i])))
  const all=tasks.flat()
  const group=fn=>tally(policies.filter(([r])=>fn(r)))
  return {
    policy:{status:tally(policies,exact),strict:tally(policies),
      bans:group(r=>r.want==='forbid'),discussion:group(r=>r.action==='discussion'),
      conditional:group(r=>r.want==='conditional'),
      exceptions:group(r=>r.required.some(p=>p.kind==='exception'))},
    issues:{fit:tally(all,exact),strict:tally(all),first:tally(tasks[0]),later:tally(tasks.slice(1).flat()),
      byTopic:Object.fromEntries(topics.map(k=>[k,tally(all.filter(([r])=>r.topic===k))]))}
  }
}
