import {relevance} from './excerpts.mjs'
import {indexGuides,numberedPacket} from './paragraphs.mjs'
import {judgmentSchema,instructions,checkJudgment} from './judgment.mjs'

export const readingSchema={...judgmentSchema,required:['snapshot','expand','findings'],
  properties:{snapshot:judgmentSchema.properties.snapshot,expand:{type:'boolean'},findings:judgmentSchema.properties.findings}}
const prompt=instructions+
  '\nAlso include top-level "expand":false. When paragraphs are missing, headings remain and gaps in IDs mark omissions. If a missing section or continuation could change a relevant decision, request all originals with "expand":true and empty findings. Do not guess. If all paragraphs are supplied, return findings with "expand":false.'

// Open complete policy sections and the context around individual leads.
// Keep the outline so the reader can request the rest in one bounded step.
export function initialIds(index) {
  const {rows,files}=index
  const all=rows.map(p=>p.id)
  if (rows.reduce((n,p)=>n+p.text.length,0)<=5000) return all
  const picked=new Set()
  const strong=new Set()
  const weights=rows.map(p=>p.code?0:relevance(p.text))
  for (const [i,p] of rows.entries()) {
    if (p.section && (weights[i]>=9 || p.heading && weights[i]>=4)) strong.add(p.section)
  }
  for (const [i,p] of rows.entries()) {
    if (p.code) continue
    if (p.heading || strong.has(p.section) || files[p.file-1].type==='policy' ||
        weights[i]>0 || rows[i-1]?.file!==p.file) picked.add(p.id)
    if (weights[i]>=4) {
      for (const neighbor of [rows[i-1],rows[i+1]]) {
        if (neighbor?.file===p.file && !neighbor.code) picked.add(neighbor.id)
      }
    }
  }
  return picked.size?all.filter(id=>picked.has(id)):all
}

export async function makeReading(docs,mode='full') {
  if (!['full','demand'].includes(mode)) throw Error('Unknown reading mode')
  const index=await indexGuides(docs)
  const ids=mode==='full'?index.rows.map(p=>p.id):initialIds(index)
  return numberedPacket(index,ids,prompt)
}

export function inspect(packet,result) {
  if (typeof result?.expand!=='boolean' || result.snapshot!==packet.snapshot) throw Error('Snapshot mismatch')
  const {expand,...answer}=result
  const report=checkJudgment(packet,answer)
  if (!expand) return report
  if (packet.included===packet.total || result.findings.length) throw Error('Invalid expansion')
  return null
}

// Charge every turn. A failed expansion never publishes a partial decision.
export async function readGuides(docs,mode,ask) {
  const start=performance.now()
  const cost={tokens:null,turns:0,expanded:false,promptChars:0,prepareMs:0,modelMs:0,verifyMs:0}
  let packet
  try {
    for (;;) {
      const t=performance.now()
      packet=await makeReading(docs,cost.expanded?'full':mode)
      cost.prepareMs+=performance.now()-t
      cost.promptChars+=packet.prompt.length
      cost.turns++
      const asked=performance.now()
      let reply
      try {reply=await ask(packet.prompt,readingSchema)}
      catch (e) {cost.tokens=null;throw e}
      finally {cost.modelMs+=performance.now()-asked}
      const {result,tokens}=reply
      const checking=performance.now()
      for (const [k,v] of Object.entries(tokens)) {
        cost.tokens??={}
        cost.tokens[k]=(cost.tokens[k]??0)+v
      }
      const report=inspect(packet,result)
      cost.verifyMs+=performance.now()-checking
      if (report) return {packet,result,report,cost:{...cost,totalMs:performance.now()-start}}
      cost.expanded=true
    }
  } catch (e) {
    e.cost={...cost,totalMs:performance.now()-start}
    e.packet=packet
    throw e
  }
}
