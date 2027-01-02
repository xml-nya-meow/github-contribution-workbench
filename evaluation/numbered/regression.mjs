import sample from '../semantic/sample.json' with {type:'json'}
import {makeReading} from '../../extension/core/demand.mjs'
import {resolveIds} from '../../extension/core/paragraphs.mjs'
import {readFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'

const folder=process.argv[2]
let total=0,selected=0,located=0
for (const {repo,rev,files,digests,checks} of sample) {
  const docs=await Promise.all(files.map(async path=>{
    const raw=await readFile(resolve(folder,repo,path))
    assert.equal(createHash('sha256').update(raw).digest('hex'),digests[path])
    return {repo,rev,path,type:/contributing/i.test(path)?'guide':/agents\.md$/i.test(path)?'agents':'policy',
      text:new TextDecoder().decode(raw)}
  }))
  const full=await makeReading(docs)
  const first=await makeReading(docs,'demand')
  for (const c of checks) {
    total++
    const p=[...full.byId.values()].find(p=>docs[p.file-1].path===c.path && p.line<=c.line && c.line<=p.end)
    if (!p || p.code) continue
    const [ref]=resolveIds(full,[p.id])
    assert.equal(ref.path,c.path)
    assert.ok(ref.url.includes(rev))
    located++
    if (first.byId.has(p.id)) {
      assert.deepEqual(resolveIds(first,[p.id]),[ref])
      selected++
    }
  }
}
console.log({repos:sample.length,total,located,selected})
