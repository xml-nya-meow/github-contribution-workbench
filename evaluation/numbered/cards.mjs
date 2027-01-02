// Local only. Keep the assignment maps, trial files and review directories
// outside the checkout. The reviewer receives cards.json alone.
import assert from 'node:assert/strict'
import {randomInt,randomUUID} from 'node:crypto'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {fileURLToPath} from 'node:url'

export const groups=[[0,1,2,3],[4,5,6],[7,8,9]]
export const modes=['full','demand']
export const readSamples=async()=>JSON.parse(await readFile(new URL('./sample.json',import.meta.url),'utf8'))
export const reader=folder=>async path=>JSON.parse(await readFile(resolve(folder,path),'utf8'))

export async function readTrial(read,sample,i,mode) {
  const trial=await read(i+'-'+mode+'.json')
  assert.equal(trial.repo,sample.repo)
  assert.equal(trial.mode,mode)
  assert.equal(trial.model,'gpt-6.3-astra')
  const actions=trial.report.accepted.map(f=>f.action)
  assert.equal(new Set(actions).size,actions.length)
  return trial
}

export function card(id,{repo,checks},finding) {
  const {action,status:verdict,rule,when,evidence,ids,exceptions}=finding
  const cite=n=>{
    const {path,line,end,quote}=evidence.find(e=>e.id===n)
    return {path,line,end,quote}
  }
  const check=checks.find(c=>c.key===action)
  const reference=check?{
    key:action,status:check.status,path:check.path,line:check.line,note:check.note??null,
    required:(check.required??[]).map(({path,line,kind})=>({path,line,kind}))
  }:null
  return {id,repo,action,verdict,rule,when,cites:ids.map(cite),
    exceptions:exceptions.map(e=>({text:e.text,cites:e.ids.map(cite)})),reference}
}

export async function makeCards(samples,group,read) {
  assert.equal(samples.length,10)
  const cards=[],mapping={}
  for (const i of groups[group-1]) {
    for (const mode of modes) {
      const trial=await readTrial(read,samples[i],i,mode)
      for (const f of trial.report.accepted) {
        const id=randomUUID()
        mapping[id]=[i,mode,f.action]
        cards.push(card(id,samples[i],f))
      }
    }
  }
  for (let i=cards.length-1;i>0;i--) {
    const j=randomInt(i+1)
    const swap=cards[j]
    cards[j]=cards[i]
    cards[i]=swap
  }
  return {cards,mapping}
}

if (process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  const [folder,group]=process.argv.slice(2)
  assert.match(group||'',/^[1-3]$/)
  const {cards,mapping}=await makeCards(await readSamples(),group,reader(folder))
  const target=resolve(folder,'../review-'+group)
  await mkdir(target)
  await writeFile(resolve(folder,'map-'+group+'.json'),JSON.stringify(mapping),{flag:'wx'})
  await writeFile(resolve(target,'cards.json'),JSON.stringify(cards,null,2)+'\n',{flag:'wx'})
  console.log('Ready',group,cards.length)
}
