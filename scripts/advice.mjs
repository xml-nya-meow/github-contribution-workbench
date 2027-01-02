import {checkIssue,issueQuestion,issueSchema} from '../extension/core/applicability.mjs'

// Issue contexts are isolated by default. A full-history run keeps the
// verified reading thread and sends only the next question.
export async function advise(server,snapshot,reading,historyThread) {
  const start=performance.now()
  const continuation=historyThread && reading.prepareQuestion?
    await reading.prepareQuestion(reading,historyThread):null
  const q=issueQuestion(snapshot,reading,!!historyThread,continuation?.left)
  const ready=performance.now()
  const thread=continuation??historyThread??await server.start()
  const reply=await thread.ask(q.prompt,issueSchema)
  const returned=performance.now()
  if (continuation) q.packet=reply.delivered
  const report=checkIssue(q,reply.result)
  const end=performance.now()
  return {report,available:[...q.packet.byId.keys()],...(continuation?{delivery:reply.delivery}:{}),
    cost:{model:reply.model,tokens:reply.tokens,
    ...(continuation?{lookups:reply.lookups,addedChars:reply.delivery.steps.reduce((n,s)=>n+s.chars,0)}:{}),
    requests:reply.requests,promptChars:q.prompt.length,prepareMs:ready-start,modelMs:returned-ready,
    verifyMs:end-returned,totalMs:end-start}}
}
