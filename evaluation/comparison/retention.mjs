// Descriptive checks after grading. Never alter a prediction, grade or
// eligibility decision. Gains on a different row cannot replace a lost hit.
export function lostResult({want,full,demand}) {
  if (full.value===want && demand.value!==want) {
    return want==='unknown'?'newJudgment':'category'
  }
  if (want!=='unknown' && full.strict && !demand.strict) return 'support'
}

export function retainedResults(rows,{full,demand,count}) {
  const losses=rows.flatMap(row=>{
    const loss=lostResult(row)
    if (!loss) return []
    const {step,number,key}=row
    return [{step,number,key,loss}]
  })
  const retained=full.strict>0 && !losses.length
  const saved=demand.input<full.input && demand.ms<full.ms
  const lessUncached=demand.uncached<full.uncached
  const complete=count>0 && demand.strict===count && demand.additional===0
  return {losses,retained,saved,lessUncached,complete}
}

// Each count adds another requirement to the same repository in the same
// window. Use raw elapsed times and token counts before display rounding.
export function jointCounts(pairs) {
  const saved=pairs.filter(p=>p.saved)
  const retained=saved.filter(p=>p.retained)
  const uncached=retained.filter(p=>p.lessUncached)
  return {projects:pairs.length,saved:saved.length,retained:retained.length,
    uncached:uncached.length,complete:uncached.filter(p=>p.complete).length}
}
