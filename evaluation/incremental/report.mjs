import {readFile} from 'node:fs/promises'
import {aggregate,leaveOneOut} from './summary.mjs'
import {pairedQuality} from './paired.mjs'
import {checkObservation} from './observations.mjs'
import {reviewStudy} from './study.mjs'

const {args,roster,reference,path:base,continued,followup}=await reviewStudy()
const path=args[0]??new URL('observations.jsonl',base)
const samples=(await readFile(path,'utf8')).trim().split(/\r?\n/).map(s=>JSON.parse(s))
if (samples.length!==roster.length) throw Error('Incomplete observations')
for (const [i,s] of samples.entries()) checkObservation(s,roster[i],reference[i],continued,followup)
const comparison=rows=>({...aggregate(rows,continued),
  matched:{demand:pairedQuality(rows,'demand'),...(continued?{}:{reuse:pairedQuality(rows,'reuse')})}})
const results=comparison(samples)
const cut=samples.filter((s,i)=>results.pairs[i].cut)
const subset=value=>value.length?comparison(value):null
console.log(JSON.stringify({...results,leaveOneOut:leaveOneOut(samples,continued),cut:subset(cut),
  uncut:subset(samples.filter(s=>!cut.includes(s)))},null,2))
