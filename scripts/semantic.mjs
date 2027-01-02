import {scan} from '../extension/core/scan.mjs'
import {reading,analyze} from '../extension/core/reading.mjs'
import {verify} from '../extension/core/semantic.mjs'
import {askCodex} from './codex.mjs'

const [url,...args]=process.argv.slice(2)
if (!url || url==='--help') {
  console.log('node scripts/semantic.mjs GITHUB_URL [--full] [--codex | --verify]\nDefault prints a prompt for manual review. --codex sends public passages to the signed-in CLI. --verify reads JSON on stdin and checks a fresh snapshot.')
} else try {
  if (args.some(a=>!['--full','--codex','--verify'].includes(a)) ||
      args.includes('--codex') && args.includes('--verify')) throw Error('Check arguments with --help')
  const mode=args.includes('--full')?'full':'compact'
  let docs
  const start=performance.now()
  const snapshot=await scan(url,{onSources:rows=>{docs=rows}})
  const fetchMs=performance.now()-start
  if (!docs?.length) throw Error('No pinned documents available. Check the target and GitHub request budget.')
  const context={repo:snapshot.target.repo,rev:snapshot.profile.rev,gaps:snapshot.gaps,fetchMs,mode}
  if (args.includes('--codex')) {
    const {report,cost}=await analyze(docs,mode,askCodex)
    console.log(JSON.stringify({...context,...report,cost,elapsedMs:performance.now()-start},null,2))
  } else {
    const packet=await reading(docs,mode)
    if (args.includes('--verify')) {
      let data=''
      process.stdin.setEncoding('utf8')
      for await (const chunk of process.stdin) {
        data+=chunk
        if (data.length>64000) throw Error('Response too large')
      }
      console.log(JSON.stringify({...context,...verify(packet,JSON.parse(data))},null,2))
    } else {
      console.error('Public sources only. Check for untrusted text. Unverified items:',snapshot.gaps.length)
      console.log(packet.prompt)
    }
  }
} catch (error) {
  console.error(error instanceof SyntaxError?'Invalid JSON':error.message)
  process.exitCode=1
}
