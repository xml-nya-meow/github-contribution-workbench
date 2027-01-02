// Separate, untimed inference on pinned public evidence. Keep reasons and
// raw predictions outside the repository. Each assessment can be replayed.
import {mkdir,writeFile,realpath} from 'node:fs/promises'
import {resolve,relative,isAbsolute} from 'node:path'
import {fileURLToPath} from 'node:url'
import {withCodex} from '../../scripts/session.mjs'
import {model} from './trial.mjs'
import {gradingSchema,distribute} from './grading.mjs'
import {rebuild} from './rebuild.mjs'
import {pendingReviews} from './pending.mjs'
import {reviewStudy} from './study.mjs'
const {args:[root,runs,out,flag,resume,...other],roster,params}=await reviewStudy()
if (!root || !runs || !out || flag!=='--codex' || resume && resume!=='--resume-missing' || other.length) {
  throw Error('Supply corpus, raw results, review folder, --codex and optionally --resume-missing')
}
const path=relative(await realpath(fileURLToPath(new URL('../../',import.meta.url))),await realpath(resume?out:resolve(out,'..')))
if (!isAbsolute(path) && path!=='..' && !path.startsWith('../') && !path.startsWith('..\\')) throw Error('Choose external output')
let pending=[...roster.keys()]
if (resume) {
  const items=[]
  for (const i of pending) items.push({i,packet:(await rebuild(root,runs,...params(i))).packet})
  pending=await pendingReviews(out,items)
  console.log('Missing review indices',pending)
} else await mkdir(out)
for (const i of pending) {
  const {packet,sample}=await rebuild(root,runs,...params(i))
  const started=performance.now()
  try {
    const {result,tokens}=await withCodex(async server=>(await server.start()).ask(packet.prompt,gradingSchema),
      {model,timeout:240000})
    const grade={hash:packet.hash,result,tokens,totalMs:performance.now()-started}
    await writeFile(resolve(out,i+'.json'),JSON.stringify(grade),{flag:'wx'})
    distribute(packet,grade)
    console.log(i,sample.repo,'graded',result.reviews.length)
  } catch (error) {
    console.log(i,sample.repo,'grading failed after',Math.round(performance.now()-started),'ms',error.message)
    process.exitCode=1
  }
}
