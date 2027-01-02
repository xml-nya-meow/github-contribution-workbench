// Rehydrate the frozen corpus outside the checkout. Never execute its contents.
import {mkdir,writeFile,readFile} from 'node:fs/promises'
import {dirname,resolve} from 'node:path'
import {createHash} from 'node:crypto'
import {setTimeout as wait} from 'node:timers/promises'
import assert from 'node:assert/strict'

const [folder,study]=process.argv.slice(2)
if (!folder) throw Error('Supply a new corpus directory')
if (study && study!=='--numbered') throw Error('Unknown study')
const manifest=study?'../numbered/sample.json':'./sample.json'
const sample=JSON.parse(await readFile(new URL(manifest,import.meta.url),'utf8'))
await mkdir(folder)
const start=performance.now()
let count=0
for (const {repo,rev,files,digests} of sample) {
  assert.match(repo,/^[\w-]+\/[\w-][\w.-]*$/)
  assert.match(rev,/^[a-f0-9]{40}$/)
  for (const path of files) {
    assert.ok(path.split('/').every(p=>/^[\w.-]+$/.test(p) && !/^\.+$/.test(p)))
    const url='https://raw.githubusercontent.com/'+repo+'/'+rev+'/'+path
    let bytes
    for (let i=0;i<3;i++) {
      try {
        const res=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(20000)})
        if (!res.ok) throw Error('HTTP '+res.status)
        bytes=Buffer.from(await res.arrayBuffer())
        break
      } catch (e) {
        if (i===2) throw e
        await wait(1000*(i+1))
      }
    }
    assert.equal(createHash('sha256').update(bytes).digest('hex'),digests[path],url)
    const dest=resolve(folder,repo,path)
    await mkdir(dirname(dest),{recursive:true})
    await writeFile(dest,bytes,{flag:'wx'})
    count++
  }
}
console.log('Pinned documents',count,'elapsed ms',Math.round(performance.now()-start))
