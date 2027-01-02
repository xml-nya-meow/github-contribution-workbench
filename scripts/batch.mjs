import {sectionReader} from '../extension/core/sections.mjs'
import {policyMemo} from '../extension/core/memo.mjs'
import {parseTarget,directories} from '../extension/core/target.mjs'
import {scan} from '../extension/core/scan.mjs'
import {decide} from '../extension/core/decision.mjs'
import {runReader} from './reader.mjs'
import {openContinuedReading} from './continuation.mjs'

export function issueTargets(urls,scope='') {
  directories(scope)
  const targets=urls.map(parseTarget)
  if (!targets.length || targets.some(t=>t?.kind!=='issue' || t.repo!==targets[0].repo)) {
    throw Error('Supply public issue URLs from one repository')
  }
  return targets
}

export function policyBatch(server,mode='full',{shareHistory=false}={}) {
  let memo=policyMemo(),active
  async function acquire(snapshot,docs) {
    const start=performance.now()
    if (snapshot.target.kind!=='issue' || !snapshot.work || !docs?.length) throw Error('Incomplete issue or sources')
    const reader=await sectionReader(docs,mode)
    const reusable=await memo.reuse(snapshot,reader)
    function current(read) {
      if (!shareHistory) return {}
      const {thread,prepareQuestion}=read
      return {thread,prepareQuestion:prepareQuestion?.bind(null,docs)}
    }
    if (reusable && (!shareHistory || active)) {
      let restart
      if (active?.detached) {
        const fresh=await openContinuedReading(server,reader,start,reusable)
        active={thread:fresh.thread,prepareQuestion:fresh.prepareQuestion}
        restart={outline:reader.outline()}
      }
      return {...reusable,mode,reused:true,recheckMs:performance.now()-start,cost:null,
        ...current(active),restart}
    }
    // The server has a single active thread. Never reopen an earlier
    // conversation if a tip moves back or a previous reading was invalid.
    if (shareHistory) {
      memo=policyMemo()
      active=undefined
    }
    const fresh=await (shareHistory?openContinuedReading:runReader)(server,reader,start)
    const saved=!(shareHistory && fresh.report.rejected.length) && memo.remember(snapshot,fresh.receipt)
    if (shareHistory && saved) active={thread:fresh.thread,prepareQuestion:fresh.prepareQuestion}
    return {...fresh,...current(fresh),reused:false,saved}
  }
  acquire.discardQuestions=()=>{if (active) active={detached:true}}
  return acquire
}

// Fetch issue state afresh, even for a repeated URL. Only explicitly shared
// conversations retain earlier questions in the temporary Codex thread.
export async function inspectIssues(server,targets,{mode='full',scope='',fetcher,signal,inspect,shareHistory=false}={}) {
  if (shareHistory && !inspect) throw Error('Shared history requires issue questions')
  const cache=new Map(),rows=[]
  const freshBatch=()=>policyBatch(server,mode,{shareHistory})
  let acquire=freshBatch()
  for (const {url} of targets) {
    const start=performance.now()
    let docs,s
    try {
      s=await scan(url,{cache,fetcher,scope,signal,onSources:files=>{docs=files}})
    } catch {
      signal?.throwIfAborted()
      if (shareHistory) acquire=freshBatch()
      rows.push({url,policy:{unavailable:true},gaps:['无法重新核对公开仓库，未使用历史结果。'],totalMs:performance.now()-start})
      continue
    }
    const row={url,at:s.at,rev:s.profile.rev,gaps:s.gaps,metrics:s.metrics,decision:decide(s)}
    if (shareHistory && s.gaps.length) acquire=freshBatch()
    if (!s.work || !docs?.length) row.policy={unavailable:true}
    else {
      try {
        const read=await acquire(s,docs)
        row.policy={reused:read.reused,from:read.from,saved:read.saved,recheckMs:read.recheckMs,
          ...(read.restart?{restarted:true}:{}),
          cost:read.cost,coverage:read.report.coverage,snapshot:read.report.snapshot,
          ...(read.reused?{}:{report:read.report,lookups:read.steps})}
        if (inspect) row.advice=await inspect(server,s,read,shareHistory?read.thread:undefined)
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
    if (shareHistory && (s.gaps.length || row.policy.unavailable || row.advice?.unavailable)) acquire=freshBatch()
    else if (shareHistory && row.advice?.report?.rows.some(r=>r.rejected)) acquire.discardQuestions()
    rows.push(row)
  }
  return rows
}
