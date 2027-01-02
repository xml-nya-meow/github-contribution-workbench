import {sectionReader} from '../extension/core/sections.mjs'
import {policyMemo} from '../extension/core/memo.mjs'
import {parseTarget,directories} from '../extension/core/target.mjs'
import {scan} from '../extension/core/scan.mjs'
import {decide} from '../extension/core/decision.mjs'
import {runReader} from './reader.mjs'

export function issueTargets(urls,scope='') {
  directories(scope)
  const targets=urls.map(parseTarget)
  if (!targets.length || targets.some(t=>t?.kind!=='issue' || t.repo!==targets[0].repo)) {
    throw Error('Supply public issue URLs from one repository')
  }
  return targets
}

export function policyBatch(server,mode='full') {
  const memo=policyMemo()
  return async (snapshot,docs)=>{
    const start=performance.now()
    if (snapshot.target.kind!=='issue' || !snapshot.work || !docs?.length) throw Error('Incomplete issue or sources')
    const reader=await sectionReader(docs,mode)
    const reusable=await memo.reuse(snapshot,reader)
    if (reusable) {
      return {...reusable,mode,reused:true,recheckMs:performance.now()-start,cost:null}
    }
    const fresh=await runReader(server,reader,start)
    const saved=memo.remember(snapshot,fresh.receipt)
    return {...fresh,reused:false,saved}
  }
}

// Fetch issue state afresh, even for a repeated URL. Only immutable GitHub
// resources and policy receipts live as long as the calling process.
export async function inspectIssues(server,targets,{mode='full',scope='',fetcher,signal,inspect}={}) {
  const cache=new Map(),acquire=policyBatch(server,mode),rows=[]
  for (const {url} of targets) {
    const start=performance.now()
    let docs,s
    try {
      s=await scan(url,{cache,fetcher,scope,signal,onSources:files=>{docs=files}})
    } catch {
      signal?.throwIfAborted()
      rows.push({url,policy:{unavailable:true},gaps:['无法重新核对公开仓库，未使用历史结果。'],totalMs:performance.now()-start})
      continue
    }
    const row={url,at:s.at,rev:s.profile.rev,gaps:s.gaps,metrics:s.metrics,decision:decide(s)}
    if (!s.work || !docs?.length) row.policy={unavailable:true}
    else {
      try {
        const read=await acquire(s,docs)
        row.policy={reused:read.reused,from:read.from,saved:read.saved,recheckMs:read.recheckMs,
          cost:read.cost,coverage:read.report.coverage,snapshot:read.report.snapshot,
          ...(read.reused?{}:{report:read.report,lookups:read.steps})}
        if (inspect) row.advice=await inspect(server,s,read)
      } catch {
        // Preserve earlier rows and the independent public checks. Do not
        // replace a missing answer with a guess or silently retry the turn.
        signal?.throwIfAborted()
        const part=row.policy?'advice':'policy'
        row[part]={unavailable:true,usageIncomplete:true}
        row.gaps.push(part==='advice'?'当前任务的模型判断未完成。请核对原文。':'规则阅读未完成。请检查 Codex 会话和来源。')
      }
    }
    row.totalMs=performance.now()-start
    rows.push(row)
  }
  return rows
}
