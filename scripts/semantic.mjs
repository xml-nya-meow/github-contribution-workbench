import {scan} from '../extension/core/scan.mjs'
import {reading,analyze} from '../extension/core/reading.mjs'
import {verify} from '../extension/core/semantic.mjs'
import {askCodex} from './codex.mjs'
import {audit} from '../extension/core/support.mjs'

const [url,...args]=process.argv.slice(2)
if (!url || url==='--help') {
  console.log('node scripts/semantic.mjs GITHUB_URL [--full | --compact] [--codex [--audit] | --verify]\nDefault prints a full prompt. --compact selects excerpts and can omit rules. --codex sends public passages to the signed-in CLI. --audit adds a separate review with nearby source lines. --verify reads JSON on stdin and checks a fresh snapshot.')
} else try {
  if (args.some(a=>!['--full','--compact','--codex','--verify','--audit'].includes(a)) ||
      args.includes('--compact') && args.includes('--full') ||
      args.includes('--audit') && !args.includes('--codex') ||
      args.includes('--codex') && args.includes('--verify')) throw Error('Check arguments with --help')
  const mode=args.includes('--compact')?'compact':'full'
  let docs
  const start=performance.now()
  const snapshot=await scan(url,{onSources:rows=>{docs=rows}})
  const fetchMs=performance.now()-start
  if (!docs?.length) throw Error('No pinned documents available. Check the target and GitHub request budget.')
  const context={repo:snapshot.target.repo,rev:snapshot.profile.rev,gaps:snapshot.gaps,fetchMs,mode,
    verification:'accepted means exact citation location only. Review source and limits before acting.'}
  if (args.includes('--codex')) {
    if (!args.includes('--full') && mode==='full' && docs.reduce((n,d)=>n+d.text.length,0)>90000) {
      throw Error('Over 90,000 source characters. Preview first, then choose --full or --compact for Codex.')
    }
    const {packet,result,report,cost}=await analyze(docs,mode,askCodex)
    let support
    if (args.includes('--audit')) {
      try {
        support=await audit(docs,packet,result,(prompt,format)=>askCodex(prompt,{format}))
      } catch {
        support={error:'Audit unavailable. All claims need review.'}
        process.exitCode=1
      }
    }
    const needsReview=report.accepted.map(r=>r.action).filter(action=>
      !support?.reviews?.some(r=>r.action===action && r.outcome==='supported'))
    console.log(JSON.stringify({...context,...report,needsReview,support,cost,elapsedMs:performance.now()-start},null,2))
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
