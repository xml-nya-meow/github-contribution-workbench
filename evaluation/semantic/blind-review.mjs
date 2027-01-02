// Create shuffled evidence cards for a reader who does not know the arm.
// Never commit local cards, raw answers or the assignment map.
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {resolve} from 'node:path'
import {randomInt,randomUUID} from 'node:crypto'
import {arms} from './score.mjs'
import assert from 'node:assert/strict'
const [folder,group]=process.argv.slice(2)
assert.match(group||'',/^[1-3]$/)
const samples=JSON.parse(await readFile(new URL('./sample.json',import.meta.url),'utf8'))
const cards=[],key={}
for (let i=4*(group-1);i<4*group;i++) {
  const {repo,checks,files}=samples[i]
  for (const arm of arms) {
    const trial=JSON.parse(await readFile(resolve(folder,i+'-'+arm+'.json'),'utf8'))
    assert.equal(trial.repo,repo)
    for (const f of trial.report.accepted) {
      const reference=checks.find(c=>c.key===f.action)
      const id=randomUUID().slice(0,12)
      assert.ok(!key[id])
      key[id]=[i,arm,f.action]
      const cites=f.evidence.map(e=>({path:e.path,line:e.line,end:e.end,quote:e.quote}))
      cards.push({id,repo,files,action:f.action,verdict:f.status,condition:f.condition,cites,reference})
    }
  }
}
for (let i=cards.length-1;i>0;i--) {
  const j=randomInt(i+1)
  const swap=cards[j]
  cards[j]=cards[i]
  cards[i]=swap
}
const target=resolve(folder,'../review-'+group)
await mkdir(target)
await writeFile(resolve(target,'cards.json'),JSON.stringify(cards,null,2))
await writeFile(resolve(folder,'map-'+group+'.json'),JSON.stringify(key))
console.log('Ready',group,cards.length)
