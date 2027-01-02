import {selectLines} from './excerpts.mjs'
import {prepare,verify} from './semantic.mjs'

// Preserve short guides in full. Longer documents share a single budget.
export function budgetFor(chars) {
  return Math.max(4800,Math.min(9000,Math.ceil(chars*0.48)))
}

export async function reading(docs,mode='compact') {
  if (!['full','compact'].includes(mode)) throw Error('Unknown reading mode')
  const chars=docs.reduce((n,d)=>n+d.text.length,0)
  const ids=mode==='full'?null:selectLines(docs,{budget:budgetFor(chars)})
  // No ranked text available is a coverage failure, never a negative decision.
  return prepare(docs,ids)
}

export async function analyze(docs,mode,ask) {
  const start=performance.now()
  const packet=await reading(docs,mode)
  const ready=performance.now()
  const {result,tokens}=await ask(packet.prompt)
  const returned=performance.now()
  const report=verify(packet,result)
  const end=performance.now()
  return {packet,result,report,cost:{tokens,promptChars:packet.prompt.length,
    prepareMs:ready-start,modelMs:returned-ready,verifyMs:end-returned,totalMs:end-start}}
}
