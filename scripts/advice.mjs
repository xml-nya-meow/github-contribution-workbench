import {checkIssue,issueQuestion,issueSchema} from '../extension/core/applicability.mjs'

// A new thread for each issue is deliberate. A reference run may keep a
// full-text conversation alive and send only the next question.
export async function advise(server,snapshot,reading,historyThread) {
  const start=performance.now()
  const q=issueQuestion(snapshot,reading,!!historyThread)
  const ready=performance.now()
  const thread=historyThread??await server.start()
  const reply=await thread.ask(q.prompt,issueSchema)
  const returned=performance.now()
  const report=checkIssue(q,reply.result)
  const end=performance.now()
  return {report,available:[...q.packet.byId.keys()],cost:{model:reply.model,tokens:reply.tokens,
    requests:reply.requests,promptChars:q.prompt.length,prepareMs:ready-start,modelMs:returned-ready,
    verifyMs:end-returned,totalMs:end-start}}
}
