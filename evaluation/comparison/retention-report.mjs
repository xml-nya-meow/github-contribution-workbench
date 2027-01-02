import {experiment} from '../incremental/study.mjs'
import {comparison} from './prepare.mjs'

const {args,continued,followup}=experiment()
if (args.length) throw Error('Expected no arguments, --continued or --followup')
const {projects,windows}=await comparison(followup?'followup':continued)
for (const [phase,{joint}] of Object.entries(windows)) {
  console.log(phase,JSON.stringify(joint))
  for (const p of projects) {
    const {retention,full,demand}=p.windows[phase]
    if (!retention.saved) continue
    console.log(JSON.stringify({repo:p.repo,shortOpening:p.cut,
      ms:[full.ms,demand.ms],input:[full.input,demand.input],
      uncached:[full.uncached,demand.uncached],strict:[full.strict,demand.strict],...retention}))
  }
}
