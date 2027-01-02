// Separate, untimed inference on pinned public evidence. Keep reasons and
// raw predictions outside the repository. Each assessment can be replayed.
import {mkdir,writeFile,realpath} from 'node:fs/promises'
import {resolve,relative,isAbsolute} from 'node:path'
import {fileURLToPath} from 'node:url'
import {withCodex} from '../../scripts/session.mjs'
import {model} from './trial.mjs'
import {gradingSchema,distribute} from './grading.mjs'
import {rebuild} from './rebuild.mjs'
import roster from './roster.json' with {type:'json'}
const [root,runs,out,flag]=process.argv.slice(2)
if (!root || !runs || !out || flag!=='--codex') throw Error('Supply corpus, raw results, new review folder and --codex')
const path=relative(await realpath(fileURLToPath(new URL('../../',import.meta.url))),await realpath(resolve(out,'..')))
if (!isAbsolute(path) && path!=='..' && !path.startsWith('../') && !path.startsWith('..\\')) throw Error('Choose external output')
await mkdir(out)
for (const i of roster.keys()) {
  const {packet,sample}=await rebuild(root,runs,i)
  const started=performance.now()
  try {
    const {result,tokens}=await withCodex(async server=>(await server.start()).ask(packet.prompt,gradingSchema),
      {model,timeout:240000})
    const grade={hash:packet.hash,result,tokens,totalMs:performance.now()-started}
    await writeFile(resolve(out,i+'.json'),JSON.stringify(grade),{flag:'wx'})
    distribute(packet,grade)
    console.log(i,sample.repo,'graded',result.reviews.length)
  } catch (error) {
    console.log(i,sample.repo,'grading failed',error.message)
    process.exitCode=1
  }
}
