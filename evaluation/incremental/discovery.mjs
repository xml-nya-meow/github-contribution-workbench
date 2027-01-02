// Compare the frozen guide list to the real public scan without calling a
// model or publishing document contents, titles, comments or author names.
import {pathToFileURL} from 'node:url'
import {scan} from '../../extension/core/scan.mjs'
import {sectionReader} from '../../extension/core/sections.mjs'
import {experiment} from './study.mjs'
import {sha} from './source.mjs'

export async function compareDiscovery(spec,{fetcher,signal}={}) {
  const cache=new Map(),samples=[]
  const {repo,files,rev,issues}=spec
  for (const {number} of [issues[0],issues.at(-1),issues[0]]) {
    let docs
    const s=await scan('https://github.com/'+repo+'/issues/'+number,
      {cache,fetcher,signal,onSources:list=>{docs=list}})
    const packet=docs?.length?(await sectionReader(docs,'full',{interactive:true})).start:null
    const known=new Set()
    const extra=[]
    const changed=[]
    for (const f of packet?.files??[]) {
      const file=docs.find(d=>d.repo===f.repo && d.path===f.path)
      if (f.repo===repo && files.includes(f.path)) {
        known.add(f.path)
        if (sha(file.text)!==spec.digests[f.path]) changed.push(f.path)
      } else extra.push({repo:f.repo,path:f.path,rev:f.rev})
    }
    const {api,search,raw,reused,ms}=s.metrics
    samples.push({number,at:s.at,rev:s.profile.rev,samePin:rev===s.profile.rev,taskChecked:!!s.work,
      verified:s.profile.verified,missing:files.filter(path=>!known.has(path)),changed,extra,
      gaps:s.gaps.length,external:s.profile.files.flatMap(f=>f.outside??[]),
      requests:{api,search,raw,reused},ms})
  }
  return {repo,samples}
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url) {
  const {args:[flag,repo,...rest],roster}=experiment()
  const selected=roster.find(r=>r.repo===repo)
  if (flag!=='--github' || !selected || rest.length) throw Error('Supply --github and a project from the chosen roster')
  console.log(JSON.stringify(await compareDiscovery(selected),null,2))
}
