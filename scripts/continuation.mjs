// A temporary thread can keep requesting public evidence after its first
// answer. Each task gets a fresh local reader, bound to the exact transcript.
// Neither the original policy result nor earlier task claims are extended.
import {sectionReader} from '../extension/core/sections.mjs'
import {runReader} from './reader.mjs'

export async function openContinuedReading(server,reader,start,restored) {
  if (restored) {
    const packet=await reader.packet()
    if (packet.snapshot!==restored.packet.snapshot || packet.snapshot!==restored.report.snapshot ||
        restored.rejected || restored.report.rejected.length || !restored.report.accepted.length) {
      throw Error('Cannot restart from an incomplete policy')
    }
  } else if (!reader.tool) return runReader(server,reader,start)
  let receive=restored?undefined:reader.read
  const send=args=>{
    if (!receive) throw Error('No active evidence request')
    return receive(args)
  }
  // A bad task response ends the thread. Start with just the revalidated
  // policy passages. Never copy an earlier question or generated rule.
  const first=restored?{...restored,thread:await server.start(reader.tool?send:null)}:
    await runReader(server,{...reader,read:send},start)
  if (!reader.tool) return first
  receive=undefined
  const original=first.packet.snapshot
  let digest=original,ledger=structuredClone(first.steps),failed=false

  async function prepareQuestion(docs,reading,thread) {
    if (failed || receive || thread!==first.thread || reading.packet.snapshot!==original) {
      throw Error('Unrelated or inactive reading')
    }
    const local=await sectionReader(docs,'demand')
    if (local.start.snapshot!==reader.start.snapshot) throw Error('Changed source set')
    for (const {sections,paragraphs} of ledger) local.read({sections,paragraphs})
    const before=await local.packet()
    if (before.snapshot!==digest || JSON.stringify(ledger)!==JSON.stringify(local.steps)) {
      throw Error('Inconsistent evidence history')
    }
    const offset=ledger.length
    let used=false
    return {
      left:local.lookupsLeft(),
      async ask(prompt,schema) {
        if (used || receive || failed || digest!==before.snapshot) throw Error('Stale question')
        used=true
        receive=local.read
        try {
          const reply=await thread.ask(prompt,schema)
          const added=local.steps.slice(offset)
          if (added.length!==reply.lookups) throw Error('Incomplete question receipt')
          const delivered=await local.packet()
          digest=delivered.snapshot
          ledger=structuredClone(local.steps)
          return {...reply,delivered,delivery:{before:before.snapshot,after:digest,
            steps:added,remaining:local.lookupsLeft(),coverage:[delivered.included,delivered.total]}}
        } catch (error) {
          failed=true
          throw error
        } finally {
          receive=undefined
        }
      }
    }
  }
  return {...first,prepareQuestion}
}
