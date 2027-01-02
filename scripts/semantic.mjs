import {scan} from '../extension/core/scan.mjs'
import {makeReading,inspect} from '../extension/core/demand.mjs'
import {withCodex} from './session.mjs'
import {readPolicy,reviewPolicy} from './reader.mjs'

const [url,...args]=process.argv.slice(2)
if (!url || url==='--help') {
  console.log('node scripts/semantic.mjs GITHUB_URL [--full | --demand] [--codex [--audit] | --verify]\nDefault prints numbered full text. --codex sends public material to the signed-in CLI. With --demand it can request missing sections in the same temporary session. --audit adds an independent review. --verify checks manual answers against fresh sources.')
} else try {
  if (args.some(a=>!['--full','--compact','--demand','--codex','--verify','--audit'].includes(a)) ||
      args.filter(a=>['--compact','--full','--demand'].includes(a)).length>1 ||
      args.includes('--audit') && !args.includes('--codex') ||
      args.includes('--codex') && args.includes('--verify')) throw Error('Check arguments with --help')
  const mode=args.includes('--compact') || args.includes('--demand')?'demand':'full'
  let docs
  const start=performance.now()
  const snapshot=await scan(url,{onSources:rows=>{docs=rows}})
  const fetchMs=performance.now()-start
  if (!docs?.length) throw Error('No pinned documents available. Check the target and GitHub request budget.')
  const context={repo:snapshot.target.repo,rev:snapshot.profile.rev,gaps:snapshot.gaps,fetchMs,mode,
    verification:'accepted means paragraph IDs resolved only. Review source, timing and exceptions before acting.'}
  if (args.includes('--codex')) {
    if (!args.includes('--full') && mode==='full' && docs.reduce((n,d)=>n+d.text.length,0)>90000) {
      throw Error('Over 90,000 source characters. Preview first, then choose --full or --demand for Codex.')
    }
    const {report,cost,steps,remaining,support}=await withCodex(async server=>{
      const reading=await readPolicy(server,docs,mode)
      if (args.includes('--audit')) {
        try {
          reading.support=await reviewPolicy(server,docs,reading)
        } catch {
          reading.support={error:'Audit unavailable. All claims need review.'}
          process.exitCode=1
        }
      }
      return reading
    })
    const needsReview=report.accepted.map(r=>r.action).filter(action=>
      !support?.reviews?.some(r=>r.action===action && r.outcome==='supported'))
    console.log(JSON.stringify({...context,...report,steps,remaining,needsReview,support,cost,elapsedMs:performance.now()-start},null,2))
  } else {
    const packet=await makeReading(docs,mode)
    if (args.includes('--verify')) {
      let data=''
      process.stdin.setEncoding('utf8')
      for await (const chunk of process.stdin) {
        data+=chunk
        if (data.length>64000) throw Error('Response too large')
      }
      const report=inspect(packet,JSON.parse(data))
      console.log(JSON.stringify({...context,...(report??{expand:true,next:'Read --full and verify the new answer with --full'})},null,2))
    } else {
      console.error('Public sources only. Check for untrusted text. Unverified items:',snapshot.gaps.length)
      console.log(packet.prompt)
    }
  }
} catch (error) {
  console.error(error instanceof SyntaxError?'Invalid JSON':error.message)
  process.exitCode=1
}
