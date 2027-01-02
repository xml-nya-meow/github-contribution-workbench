// Reconstruct public inputs only. A changed title cannot replace the one
// used for the study. Never keep a full issue response or execute a guide.
import {mkdir,realpath,writeFile} from 'node:fs/promises'
import {dirname,isAbsolute,relative,resolve} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {validRepo} from '../../extension/core/target.mjs'
import {publicFacts} from '../../extension/core/applicability.mjs'
import {fixture} from './fixtures.mjs'
import {sha} from './source.mjs'
import roster from './roster.json' with {type:'json'}
import {experiment} from './study.mjs'

export async function fetchInputs(folder,{rows=roster,fetcher=fetch}={}) {
  const root=await realpath(fileURLToPath(new URL('../../',import.meta.url)))
  const base=await realpath(resolve(folder,'..'))
  const path=relative(root,base)
  if (!isAbsolute(path) && path!=='..' && !path.startsWith('../') && !path.startsWith('..\\')) {
    throw Error('Choose a new directory outside the checkout')
  }
  await mkdir(folder)
  let files=0,issues=0
  async function read(url) {
    const response=await fetcher(url,{redirect:'error',credentials:'omit',signal:AbortSignal.timeout(20000)})
    if (!response.ok) throw Error('HTTP '+response.status+' '+url)
    return response
  }
  for (const row of rows) {
    const {repo,rev}=row
    if (!validRepo(repo) || !/^[0-9a-f]{40}$/.test(rev)) throw Error('Invalid repository or pin')
    const titles={}
    for (const issue of row.issues) {
      if (!Number.isSafeInteger(issue.number) || issue.number<1) throw Error('Invalid issue number')
      const url='https://api.github.com/repos/'+repo+'/issues/'+issue.number
      const {number,title,pull_request}=await (await read(url)).json()
      if (number!==issue.number || pull_request || typeof title!=='string' ||
        sha(JSON.stringify(publicFacts(fixture(row,issue,title))))!==issue.facts) {
        throw Error('Changed issue input '+repo+'#'+issue.number)
      }
      titles[number]=title.slice(0,300)
      issues++
    }
    for (const file of row.files) {
      if (!file.split('/').every(p=>/^[\w.-]+$/.test(p) && !/^\.+$/.test(p))) throw Error('Invalid path')
      const url='https://raw.githubusercontent.com/'+repo+'/'+rev+'/'+file
      const body=Buffer.from(await (await read(url)).arrayBuffer())
      if (sha(body)!==row.digests[file]) throw Error('Changed document '+url)
      const dest=resolve(folder,repo,file)
      await mkdir(dirname(dest),{recursive:true})
      await writeFile(dest,body,{flag:'wx'})
      files++
    }
    await writeFile(resolve(folder,repo,'titles.json'),JSON.stringify(titles),{flag:'wx'})
  }
  return {files,issues}
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url) {
  const {args:[folder,flag],roster:rows}=experiment()
  if (!folder || flag!=='--github') throw Error('Provide a new external corpus directory and --github')
  console.log(await fetchInputs(folder,{rows}))
}
