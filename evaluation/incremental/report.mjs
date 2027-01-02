import {readFile} from 'node:fs/promises'
import {aggregate,leaveOneOut} from './summary.mjs'
import {checkObservation} from './observations.mjs'
import roster from './roster.json' with {type:'json'}
import reference from './reference.json' with {type:'json'}

const path=process.argv[2]??new URL('./observations.jsonl',import.meta.url)
const samples=(await readFile(path,'utf8')).trim().split(/\r?\n/).map(s=>JSON.parse(s))
if (samples.length!==roster.length) throw Error('Incomplete observations')
for (const [i,s] of samples.entries()) checkObservation(s,roster[i],reference[i])
const results=aggregate(samples)
const cut=samples.filter((s,i)=>results.pairs[i].cut)
const subset=value=>value.length?aggregate(value):null
console.log(JSON.stringify({...results,leaveOneOut:leaveOneOut(samples),cut:subset(cut),
  uncut:subset(samples.filter(s=>!cut.includes(s)))},null,2))
