// Opt-in regression run. Reads only public raw documents at fixed commits.
import assert from 'node:assert/strict'
import {links} from '../extension/core/profile.mjs'
import {policy} from '../extension/core/policy.mjs'
import {changes,brief} from '../extension/core/decision.mjs'

async function profile(repo,rev,initial) {
  const files=[]
  const queue=new Set(initial)
  for (const path of queue) {
    const res=await fetch('https://raw.githubusercontent.com/'+repo+'/'+rev+'/'+path,{credentials:'omit',redirect:'error'})
    if (!res.ok) throw Error(repo+'/'+path+' '+res.status)
    const file={repo,rev,path,scope:'',type:path==='README.md'?'readme':'guide',text:await res.text()}
    files.push(file)
    if (queue.size<6) for (const next of links(file)) queue.add(next)
  }
  const snapshot={version:1,at:'replay',target:{url:'https://github.com/'+repo},scope:'',
    project:{},profile:{files,rev},rules:policy(files),gaps:[]}
  console.log(repo,rev.slice(0,7),files.map(f=>f.path),{
    inputCharacters:files.reduce((n,f)=>n+[...f.text].length,0),
    briefCharacters:[...brief(snapshot)].length
  })
  return snapshot
}
const revisions=['7834f37ff2041c4dfa17a13005574750a6517a96','5664f3c7427b7cb12447159b5a1fcb3ba76b64cc']
const [old,current]=await Promise.all(revisions.map(rev=>profile('sugarlabs/musicblocks-v4',rev,['README.md','CONTRIBUTING.md'])))
assert.equal(old.rules.assignment.status,'conflict')
assert.equal(current.rules.assignment.status,'require')
assert.ok(changes(old,current).some(c=>c.key==='动工前获分配' && c.from==='有冲突' && c.to==='有要求'))
const llvm=await profile('llvm/llvm-project','fe404658d9689f8efdd67eb0fefd7f1127774b26',['CONTRIBUTING.md'])
assert.equal(llvm.rules.access.status,'allow')
assert.ok(llvm.rules.access.evidence.some(e=>e.file==='llvm/docs/DeveloperPolicy.md' && e.line===41))
assert.ok(!llvm.rules.access.evidence.some(e=>e.effect==='forbid'))
assert.equal(llvm.rules.description.status,'forbid')
assert.ok(llvm.rules.description.evidence.some(e=>e.file==='llvm/docs/AIToolPolicy.md'))
const scikit=await profile('scikit-image/scikit-image','52119f7c079d200725812d32f4c8cfe7be1d2d74',['CONTRIBUTING.md'])
assert.equal(scikit.rules.coding.status,'conditional')
assert.equal(scikit.rules.discussion.status,'caution')
console.log('Passed revision comparison, linked sources and limited rejection scope')
