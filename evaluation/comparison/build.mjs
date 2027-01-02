import {readFile,writeFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import {comparison} from './prepare.mjs'

export async function render(studies) {
  const file=name=>readFile(new URL(name,import.meta.url),'utf8')
  const [page,css,js]=await Promise.all(['page.html','style.css','view.js'].map(file))
  const slots={css,js,data:JSON.stringify(studies).replaceAll('<','\\u003c')}
  return page.replace(/\{\{(css|js|data)\}\}/g,(_,key)=>slots[key])
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url) {
  const [path,flag,...extra]=process.argv.slice(2)
  if (!path?.endsWith('.html') || extra.length || flag && !['--both','--all'].includes(flag)) {
    throw Error('Provide a new .html path and optionally --both or --all')
  }
  const groups=flag==='--all'?[false,true,'followup']:flag?[false,true]:[false]
  const studies=await Promise.all(groups.map(comparison))
  await writeFile(path,await render(studies),{flag:'wx'})
}
