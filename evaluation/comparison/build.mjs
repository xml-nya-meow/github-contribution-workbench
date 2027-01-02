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
  if (!path?.endsWith('.html') || extra.length || flag && flag!=='--both') {
    throw Error('Provide a new .html path and optionally --both')
  }
  const studies=await Promise.all((flag?[false,true]:[false]).map(comparison))
  await writeFile(path,await render(studies),{flag:'wx'})
}
