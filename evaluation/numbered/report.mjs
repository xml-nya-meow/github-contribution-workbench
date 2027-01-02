import {readFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {compare} from './score.mjs'

function assessment(trials,arm,metrics) {
  const rows=trials.flatMap(p=>p[arm].rows)
  const exceptions=rows.filter(r=>r.required.some(p=>p.kind==='exception'))
  const complete=exceptions.filter(r=>r.exception==='complete')
  const count=grade=>exceptions.filter(r=>r.exception===grade).length
  return {...metrics,
    expanded:trials.filter(p=>p[arm].cost.expanded).length,
    exceptionsReviewed:{total:exceptions.length,complete:complete.length,incomplete:count('incomplete'),
      na:count('na'),missing:exceptions.filter(r=>!r.grade).length},
    strictAllPointers:rows.filter(r=>r.anchored && r.grade==='supported' && r.required.every(p=>p.cited)).length,
    qualifiedRowsWithGaps:rows.filter(r=>r.anchored && r.required.some(p=>!p.cited)).length
  }
}

export function comparisons(trials) {
  const report={}
  const success=trials.filter(p=>!p.full.failed && !p.demand.failed)
  const reRead=p=>p.demand.cost.expanded
  const shortened=p=>p.demand.coverage[0]<p.demand.coverage[1]
  const groups={all:trials,success,expanded:success.filter(reRead),
    endedShort:success.filter(shortened),
    identical:success.filter(p=>!shortened(p) && !reRead(p))}
  for (const [name,pairs] of Object.entries(groups)) {
    if (!pairs.length || name==='success' && success.length===trials.length) continue
    const metrics=compare(pairs)
    report[name]={...metrics,full:assessment(pairs,'full',metrics.full),demand:assessment(pairs,'demand',metrics.demand)}
  }
  return report
}

if (process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  const file=process.argv[2]??new URL('./results.json',import.meta.url)
  console.log(JSON.stringify(comparisons(JSON.parse(await readFile(file,'utf8'))),null,2))
}
