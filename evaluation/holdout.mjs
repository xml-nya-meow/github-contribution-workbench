// Run from the repo root. Each request reads a named public document at a fixed commit.
import {policy} from '../extension/core/policy.mjs'
const cases=[
  ['scikit-image/scikit-image','52119f7c079d200725812d32f4c8cfe7be1d2d74',['CONTRIBUTING.md','doc/source/development/contribute.md']],
  ['meta/zstd','9943ea1f2693dc150750b9b90ab728544431091d',['CONTRIBUTING.md','AI_POLICY.md']]
]
for (const [repo,rev,paths] of cases) {
  const files=[]
  for (const path of paths) {
    const res=await fetch('https://raw.githubusercontent.com/'+repo+'/'+rev+'/'+path,{redirect:'error',credentials:'omit'})
    if (!res.ok) throw Error(res.status+' '+path)
    files.push({repo,rev,path,scope:'',type:path.startsWith('AI')?'policy':'guide',text:await res.text()})
  }
  console.log(repo)
  const active=Object.entries(policy(files)).filter(([,rule])=>rule.status!=='unknown')
  if (!active.length) console.log('No findings')
  for (const [name,rule] of active) console.log(name,rule.status,rule.evidence.map(e=>[e.file,e.line,e.end,e.effect,e.note]))
}
