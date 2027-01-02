import {issueTargets,inspectIssues} from './batch.mjs'
import {withCodex} from './session.mjs'
import {advise} from './advice.mjs'
import {batchUsage} from './usage.mjs'

const args=process.argv.slice(2)
if (!args.length || args.includes('--help')) {
  console.log('node scripts/issues.mjs --codex (--full | --demand) [--advise [--share-history]] [--scope=src] ISSUE_URL [ISSUE_URL ...]\nRead public policy once with the signed-in Codex CLI. Recheck the same repository and each issue on GitHub. --advise also sends the public title, labels and status facts to Codex in an isolated reading per issue. With --full --advise, opt into --share-history to let the same thread see earlier issues and answers. Nothing is published.')
} else try {
  const flags=args.filter(a=>a.startsWith('--'))
  const scope=flags.find(a=>a.startsWith('--scope='))?.slice(8)??''
  const shareHistory=flags.includes('--share-history')
  if (!flags.includes('--codex') || flags.filter(a=>['--full','--demand'].includes(a)).length!==1 ||
      shareHistory && (!flags.includes('--full') || !flags.includes('--advise')) ||
      flags.some(a=>!['--full','--demand','--codex','--advise','--share-history','--scope='+scope].includes(a))) throw Error('Check arguments with --help')
  const mode=flags.includes('--full')?'full':'demand'
  const targets=issueTargets(args.filter(a=>!a.startsWith('--')),scope)
  const start=performance.now()
  const inspect=flags.includes('--advise')?advise:undefined
  let setupMs
  const issues=await withCodex(server=>{
    setupMs=performance.now()-start
    return inspectIssues(server,targets,{mode,scope,inspect,shareHistory})
  })
  const totalMs=performance.now()-start
  console.log(JSON.stringify({mode,scope,shareHistory,issues,totalMs,usage:batchUsage(issues,totalMs,setupMs),
    notice:'Reuse confirms locations only. Review conditions and exceptions for each new issue. Decisions use fresh public checks.'},null,2))
  if (issues.some(row=>row.policy.unavailable || row.advice?.unavailable)) process.exitCode=1
} catch (error) {
  console.error(error.message)
  process.exitCode=1
}
