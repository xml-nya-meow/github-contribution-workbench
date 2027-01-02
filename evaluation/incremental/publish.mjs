import {writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {rebuild,readJson} from './rebuild.mjs'
import {distribute} from './grading.mjs'
import {checkObservation} from './observations.mjs'
import roster from './roster.json' with {type:'json'}
import reference from './reference.json' with {type:'json'}

const [root,runs,grades,output]=process.argv.slice(2)
if (!root || !runs || !grades || !output) throw Error('Supply corpus, run folder, grading folder and a new output file')
const lines=[]
for (const [i,spec] of roster.entries()) {
  const {packet,sample}=await rebuild(root,runs,i)
  const evaluation=await readJson(resolve(grades,i+'.json'))
  distribute(packet,evaluation)
  checkObservation(sample,spec,reference[i])
  lines.push(JSON.stringify(sample))
}
await writeFile(output,lines.join('\n')+'\n',{flag:'wx'})
console.log('Verified and exported',lines.length,'public observations')
