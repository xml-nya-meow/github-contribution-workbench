// Only a capability test. The oracle knows which paragraphs to ask for.
// Never pool these ten historical projects with blind model readings.
import assert from 'node:assert/strict'
import {sources,covers,contains} from './source.mjs'
import {sectionReader} from '../../extension/core/sections.mjs'
import {receipt,restore} from '../../extension/core/transcript.mjs'
import sample from '../numbered/sample.json' with {type:'json'}
const [root]=process.argv.slice(2)
if (!root) throw Error('Provide the prior numbered corpus directory')
const stats={repositories:0,checks:0,pointers:0,initial:0,supplemented:0,deltaProbes:0}
for (const row of sample) {
  const docs=await sources(root,row)
  const full=await sectionReader(docs,'full')
  const r=await sectionReader(docs,'demand')
  const pointers=row.checks.flatMap(c=>c.required)
  const locate=location=>[...full.start.byId.values()].find(p=>covers(p,location,full.start))
  const missing=pointers.filter(p=>!contains(r.start,p)).map(locate)
  const paragraphs=[...new Set(missing.map(p=>p.id))]
  // Exercise a real gap even when every historical pointer was present.
  if (!paragraphs.length && r.tool) {
    const first=[...full.start.byId.values()].find(p=>!r.start.byId.has(p.id))
    paragraphs.push(first.id)
    stats.deltaProbes++
  }
  if (paragraphs.length) r.read({sections:[],paragraphs})
  const packet=await r.packet()
  for (const n of paragraphs) assert.deepEqual(packet.byId.get(n),full.start.byId.get(n))
  for (const p of pointers) assert.ok(contains(packet,p))
  const primary=row.checks[0]
  const anchor=locate(primary)
  const finding={action:primary.key,status:primary.status,rule:'Replay fixture',when:'Fixture',
    ids:[anchor.contextFor,anchor.id].filter(Boolean),exceptions:[]}
  const {report}=await r.finish({snapshot:r.start.snapshot,findings:[finding]})
  assert.equal(report.accepted.length,1)
  const replay=await restore(await sectionReader(docs,'demand'),receipt(r,report))
  assert.deepEqual(replay.report,report)
  stats.repositories++
  stats.checks+=row.checks.length
  stats.pointers+=pointers.length
  stats.initial+=pointers.length-missing.length
  stats.supplemented+=missing.length
  console.log(row.repo,pointers.length,missing.length,r.steps.length)
}
console.log(stats)
