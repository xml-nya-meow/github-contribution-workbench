import {issueTargets,inspectIssues} from './batch.mjs'
import {withCodex} from './session.mjs'

const args=process.argv.slice(2)
if (!args.length || args.includes('--help')) {
  console.log('node scripts/issues.mjs --codex (--full | --demand) [--scope=src] ISSUE_URL [ISSUE_URL ...]\nRead public policy once with the signed-in Codex CLI. Recheck the same repository and each issue on GitHub. Nothing is published.')
} else try {
  const flags=args.filter(a=>a.startsWith('--'))
  const scope=flags.find(a=>a.startsWith('--scope='))?.slice(8)??''
  if (!flags.includes('--codex') || flags.filter(a=>['--full','--demand'].includes(a)).length!==1 ||
      flags.some(a=>!['--full','--demand','--codex','--scope='+scope].includes(a))) throw Error('Check arguments with --help')
  const mode=flags.includes('--full')?'full':'demand'
  const targets=issueTargets(args.filter(a=>!a.startsWith('--')),scope)
  const start=performance.now()
  const issues=await withCodex(server=>inspectIssues(server,targets,{mode,scope}))
  console.log(JSON.stringify({mode,scope,issues,totalMs:performance.now()-start,
    notice:'Reuse confirms locations only. Review conditions and exceptions for each new issue. Decisions use fresh public checks.'},null,2))
  if (issues.some(row=>row.policy.unavailable)) process.exitCode=1
} catch (error) {
  console.error(error.message)
  process.exitCode=1
}
