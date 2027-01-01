// Anonymous live API checks. No persisted cache. Run only with an adequate rate budget.
import {scan} from '../extension/core/scan.mjs'
import {brief,decide} from '../extension/core/decision.mjs'
const cache=new Map()
for (const url of process.argv.slice(2)) {
  const result=await scan(url,{cache})
  const {target,at,metrics,profile,rules,work,gaps}=result
  console.log(JSON.stringify({
    url:target.url,at,metrics,rev:profile.rev,
    sources:profile.files.map(f=>[f.repo,f.path,f.rev,f.via]),
    rules:Object.fromEntries(Object.entries(rules).map(([key,r])=>[key,r.status])),
    state:work?.state,related:work?.related,gaps,
    decision:decide(result).choice,briefCharacters:[...brief(result)].length
  },null,2))
}
