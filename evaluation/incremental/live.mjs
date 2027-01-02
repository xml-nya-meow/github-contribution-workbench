// A separate live smoke comparison. Do not mix these timings into the
// paired study. No original source text, issue titles or user names in output.
import {pathToFileURL} from 'node:url'
import {scan} from '../../extension/core/scan.mjs'
import {publicFacts} from '../../extension/core/applicability.mjs'
import {issueTargets} from '../../scripts/batch.mjs'
import {sha} from './source.mjs'
import {accounts} from './costs.mjs'
import {trial} from './trial.mjs'

export async function compareLive(urls,{fetcher,host}={}) {
  const targets=issueTargets(urls)
  if (targets.length!==3 || new Set(targets.map(t=>t.number)).size!==3) throw Error('Use three distinct issues')
  const row={repo:targets[0].repo,issues:targets}
  const results={repo:row.repo,comparable:false}
  let version
  const facts=[]
  for (const arm of ['full','demand']) {
    const cache=new Map(),checks=[]
    async function load(i) {
      let docs
      const snapshot=await scan(targets[i].url,{cache,fetcher,onSources:files=>{docs=files}})
      const check={number:targets[i].number,rev:snapshot.profile.rev,at:snapshot.at,
        gaps:snapshot.gaps.length,metrics:snapshot.metrics}
      checks.push(check)
      if (!docs?.length || !snapshot.work || !snapshot.profile.verified || snapshot.gaps.length) {
        throw Error('Incomplete live check')
      }
      const hash=sha(JSON.stringify([snapshot.project.branch,snapshot.profile.rev,snapshot.profile.ownerRev,docs]))
      const input=sha(JSON.stringify(publicFacts(snapshot)))
      check.source=hash
      check.facts=input
      version??=hash
      facts[i]??=input
      if (hash!==version || input!==facts[i]) throw Error('Changed live inputs')
      return {snapshot,docs}
    }
    const run=await trial(row,arm,load,{host})
    results[arm]={checks,wallMs:run.wallMs,finished:run.issues.length}
    if (run.failed) {
      results[arm].incomplete=true
      return results
    }
    results[arm].costs=accounts(run)
    results[arm].reuses=run.issues.filter(q=>q.from!=null).length
  }
  results.comparable=true
  return results
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url) {
  const [flag,...urls]=process.argv.slice(2)
  if (flag!=='--codex') throw Error('Use --codex and three public issue URLs in the same repository')
  const results=await compareLive(urls)
  console.log(JSON.stringify(results,null,2))
  if (!results.comparable) process.exitCode=1
}
