import {withCodex} from '../../scripts/session.mjs'
import {readPolicy} from '../../scripts/reader.mjs'
import {advise} from '../../scripts/advice.mjs'
import {policyBatch} from '../../scripts/batch.mjs'
import {sectionReader} from '../../extension/core/sections.mjs'
import {receipt,restore} from '../../extension/core/transcript.mjs'
import {inputs} from './fixtures.mjs'

export const model='gpt-6.3-astra'
export const sequence=(i,continued=false)=>continued?(i%2?['demand','full']:['full','demand']):
  [0,3].includes(i%4)?['full','demand','reuse']:['demand','full','reuse']
const now=()=>performance.now()
function summarize(read) {
  return {result:read.result,steps:read.steps,coverage:read.report.coverage,
    initial:read.receipt?.initial,cost:read.cost}
}

// Rebuild exactly which passages were available. Never trust a stored link,
// quotation, model-supplied cost, or a draft from another snapshot.
export async function reconstruct(docs,mode,stored) {
  const reader=await sectionReader(docs,mode)
  for (const {sections,paragraphs} of stored.steps) reader.read({sections,paragraphs})
  const packet=await reader.packet()
  if (packet.snapshot!==stored.result.snapshot ||
      JSON.stringify(reader.steps)!==JSON.stringify(stored.steps)) throw Error('Changed reading')
  const restored=await reader.finish({...stored.result,snapshot:reader.start.snapshot})
  return {...restored,mode,receipt:receipt(reader,restored.report)}
}

export async function trial(row,arm,load,{host=withCodex,reference,continued=false,followup=false}={}) {
  const out={repo:row.repo,rev:row.rev,arm,model,issues:[],started:new Date().toISOString()}
  const start=now()
  try {
    if (!sequence(0,continued).includes(arm)) throw Error('Unknown arm')
    if (continued) out.continued=true
    if (followup && !continued) throw Error('Restart comparison needs a continued reading')
    if (followup) out.followup=true
    await host(async server=>{
      out.setupMs=now()-start
      let acquire=policyBatch(server,'demand',{shareHistory:continued})
      let full,receiptForReplay
      for (let i=0;i<row.issues.length;i++) {
        const checkpoint=now()
        const {snapshot,docs}=await load(i)
        const sourceMs=now()-checkpoint
        const current={number:snapshot.target.number,sourceMs}
        if (current.number!==row.issues[i].number) throw Error('Changed case order')
        let read
        if (arm==='full') {
          if (!i) full=await readPolicy(server,docs,'full')
          read=full
        } else if (arm==='reuse') {
          if (!i) {
            if (reference?.arm!=='full' || reference.repo!==row.repo || reference.rev!==row.rev ||
                !reference.policy) throw Error('Missing full reference')
            read=await reconstruct(docs,'full',reference.policy)
            receiptForReplay=read.receipt
          } else read=await restore(await sectionReader(docs,'full'),receiptForReplay)
        } else {
          read=await acquire(snapshot,docs)
          if (i && !read.reused) current.reread=summarize(read)
          if (i && read.reused) current.from=read.from
          if (read.restart) current.restarted=true
        }
        if (!i) {
          out.policy=arm==='reuse'?reference.policy:summarize(read)
          out.coldMs=arm==='reuse'?reference.coldMs:now()-start
          out.firstSourceMs=sourceMs
        }
        current.preparedMs=now()-checkpoint
        const adviceStart=now()
        const result=await advise(server,snapshot,read,arm==='full'?full.thread:continued?read.thread:undefined)
        current.adviceMs=now()-adviceStart
        current.durationMs=i?now()-checkpoint:current.adviceMs
        current.snapshot=result.delivery?.after??read.packet.snapshot
        if (result.delivery) current.delivery=result.delivery
        current.cost=result.cost
        current.rows=result.report.rows.map(({evidence,...row})=>row)
        current.available=result.available
        out.issues.push(current)
        if (continued && arm==='demand' && result.report.rows.some(r=>r.rejected)) {
          if (followup) acquire.discardQuestions()
          else acquire=policyBatch(server,'demand',{shareHistory:true})
        }
        if (!i) out.firstMs=arm==='reuse'?out.coldMs+current.durationMs:now()-start
      }
      out.beforeExitMs=now()-start
    },{model,timeout:240000})
  } catch (error) {
    out.failed=true
    out.error=String(error.message).slice(0,130)
  }
  out.wallMs=now()-start
  if (out.beforeExitMs!=null) out.exitMs=out.wallMs-out.beforeExitMs
  // Diagnostic uses exactly the full policy receipt. Its setup and replay
  // are separate from the projected single-process time and billed usage.
  out.totalMs=arm==='reuse'&&!out.failed ?
    out.coldMs+out.issues.reduce((sum,r)=>sum+r.durationMs,0)+out.exitMs:out.wallMs
  return out
}
export const measure=(root,row,arm,reference,continued=false,followup=false)=>
  trial(row,arm,i=>inputs(root,row,i),{reference,continued,followup})
