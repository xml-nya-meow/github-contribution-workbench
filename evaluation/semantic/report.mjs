import {readFile} from 'node:fs/promises'
import {order} from './score.mjs'
import {compare} from './metrics.mjs'

const samples=JSON.parse(await readFile(process.argv[2]??new URL('./results.json',import.meta.url),'utf8'))
samples.forEach((s,i)=>{s.fullFirst=order(i)[0]==='full'})
const complete=samples.filter(s=>!s.full.failed && !s.compact.failed)
const cut=s=>s.compact.coverage[0]<s.compact.coverage[1]
const groups={all:samples,complete,long:complete.filter(cut),short:complete.filter(s=>!cut(s))}
for (const [name,group] of Object.entries(groups)) {
  if (!group.length || (name==='complete' && group.length===samples.length)) continue
  console.log(name,JSON.stringify(compare(group),null,2))
}
