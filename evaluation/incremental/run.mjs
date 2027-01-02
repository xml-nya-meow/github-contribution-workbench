// Opt-in. Write predictions and metadata only outside the checkout.
import {mkdir,realpath,writeFile,readFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {isAbsolute,relative,resolve} from 'node:path'
import {measure,sequence} from './trial.mjs'
import {inputs} from './fixtures.mjs'
import roster from './roster.json' with {type:'json'}

const [root,folder,flag]=process.argv.slice(2)
if (!root || !folder || flag!=='--codex') throw Error('Supply corpus, a new output folder outside the checkout and --codex')
const checkout=await realpath(fileURLToPath(new URL('../../',import.meta.url)))
const parent=await realpath(resolve(folder,'..'))
const path=relative(checkout,parent)
if (!isAbsolute(path) && path!=='..' && !path.startsWith('../') && !path.startsWith('..\\')) throw Error('Choose external output')
for (const row of roster) for (const i of row.issues.keys()) await inputs(root,row,i)
await mkdir(folder)
for (const [i,row] of roster.entries()) {
  for (const arm of sequence(i)) {
    const output=resolve(folder,i+'-'+arm+'.json')
    const reference=arm==='reuse'?JSON.parse(await readFile(resolve(folder,i+'-full.json'))):undefined
    const result=await measure(root,row,arm,reference)
    await writeFile(output,JSON.stringify(result),{flag:'wx'})
    console.log(i,row.repo,arm,result.failed?'FAILED':'complete',result.issues.length,Math.round(result.wallMs))
  }
}
