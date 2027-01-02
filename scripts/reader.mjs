import {sectionReader} from '../extension/core/sections.mjs'
import {receipt} from '../extension/core/transcript.mjs'
import {judgmentSchema} from '../extension/core/judgment.mjs'
import {reviewRequest,reviewResults,reviewSchema} from '../extension/core/support.mjs'

export async function readPolicy(server,docs,mode='full') {
  const start=performance.now()
  const reader=await sectionReader(docs,mode)
  return runReader(server,reader,start)
}

export async function runReader(server,reader,start=performance.now()) {
  const ready=performance.now()
  const thread=await server.start(reader.tool?reader.read:null)
  const reply=await thread.ask(reader.start.prompt,judgmentSchema)
  const returned=performance.now()
  const reading=await reader.finish(reply.result)
  if (reader.steps.length!==reply.lookups) throw Error('Incomplete evidence receipt')
  const end=performance.now()
  return {...reading,thread,receipt:receipt(reader,reading.report),mode:reader.mode,cost:{
    model:reply.model,tokens:reply.tokens,requests:reply.requests,turns:1,lookups:reply.lookups,
    initialChars:reader.start.prompt.length,addedChars:reading.steps.reduce((n,s)=>n+s.chars,0),
    prepareMs:ready-start,modelMs:returned-ready,verifyMs:end-returned,totalMs:end-start
  }}
}

// A review gets a fresh thread, never the reader's prior deliberation or
// tools. Reconstruct the delivered paragraphs before building the request.
export async function reviewPolicy(server,docs,reading) {
  const start=performance.now()
  const reader=await sectionReader(docs,reading.mode)
  for (const {sections,paragraphs} of reading.steps) reader.read({sections,paragraphs})
  const packet=await reader.packet()
  if (packet.snapshot!==reading.packet.snapshot) throw Error('Changed review input')
  const {report}=await reader.finish({...reading.result,snapshot:reader.start.snapshot})
  if (!report.accepted.length) return {reviews:[],cost:null}
  const prompt=reviewRequest(docs,report)
  const thread=await server.start()
  const reply=await thread.ask(prompt,reviewSchema)
  const reviews=reviewResults(report,reply.result)
  return {reviews,cost:{model:reply.model,tokens:reply.tokens,requests:reply.requests,
    promptChars:prompt.length,totalMs:performance.now()-start}}
}
