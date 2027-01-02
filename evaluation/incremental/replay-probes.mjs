// Recheck the original response IDs, with no new model call or grading.
// Only the availability and location of the old citations are replayed.
import assert from 'node:assert/strict'
import {sources} from './source.mjs'
import sample from '../numbered/sample.json' with {type:'json'}
import record from './controls.json' with {type:'json'}
import {sectionReader} from '../../extension/core/sections.mjs'
import {resolveIds} from '../../extension/core/paragraphs.mjs'

const [root]=process.argv.slice(2)
if (!root) throw Error('Supply the earlier ten-repository corpus')
let located=0,original=0
for (const probe of record.controls.probes) {
  const spec=sample.find(s=>s.repo===probe.repo)
  const reader=await sectionReader(await sources(root,spec),'demand')
  assert.equal(reader.start.byId.size,probe.initial)
  let index=0
  for (const [j,turn] of probe.turns.entries()) {
    for (let n=0;n<turn.lookups;n++) {
      const {sections,paragraphs}=probe.lookups[index++]
      reader.read({sections,paragraphs})
    }
    const packet=await reader.packet()
    assert.deepEqual(reader.steps,probe.lookups.slice(0,index))
    assert.equal(packet.byId.size,turn.provided)
    const found=!!resolveIds(packet,turn.ids)
    if (turn.located) assert.ok(found)
    if (j===1) {
      original+=Number(turn.located)
      located+=Number(found)
      console.log(probe.repo,'old',turn.located,'replay',found)
    }
  }
  assert.equal(index,probe.lookups.length)
}
console.log({original,located,questions:record.controls.probes.length})
