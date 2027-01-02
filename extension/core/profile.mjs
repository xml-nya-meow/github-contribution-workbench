import {references} from './documents.mjs'
import {inheritable,selectSources,sourceUrl} from './sources.mjs'
import {directories} from './target.mjs'

const commit = /^[0-9a-f]{40}$/
const folders = ['.github','docs','.github/ISSUE_TEMPLATE','.github/PULL_REQUEST_TEMPLATE','PULL_REQUEST_TEMPLATE','docs/PULL_REQUEST_TEMPLATE']
async function inventory(client,repo,scope,owner=false,pin) {
  const {read,check,gaps} = client
  const prefix = 'repos/'+repo+'/'
  const commits = pin ? [{sha:pin}] : await read(prefix+'commits?per_page=1',{optional:owner})
  if (!commits && owner) return null
  const rev = commits[0]?.sha
  if (!commit.test(rev)) throw new Error('无法确认默认分支版本')
  const files = []
  let complete = true
  const wanted = new Set([...folders,...directories(scope)])
  const trees=new Map(),visited=new Set()
  async function visit(dir,sha) {
    visited.add(dir)
    const name = repo+'/'+dir
    const listing = await check(name,()=>read(prefix+'git/trees/'+sha,{immutable:true}))
    if (!listing || !Array.isArray(listing.tree)) {
      if (listing) gaps.push(name+' · 目录格式未知')
      complete=false
      return
    }
    if (listing.truncated) {
      gaps.push(name+' · 目录被截断，无法确认覆盖关系')
      complete=false
    }
    const children = []
    for (const entry of listing.tree) {
      if (/[\/\\\0]/.test(entry.path) || /^\.{1,2}$/.test(entry.path)) continue
      const path = (dir ? dir+'/' : '')+entry.path
      if (entry.type==='blob' && entry.mode!=='120000') files.push(path)
      if (entry.type==='tree' && commit.test(entry.sha)) {
        trees.set(path,entry.sha)
        if (wanted.has(path)) children.push([path,entry.sha])
      }
    }
    for (const [path,hash] of children) await visit(path,hash)
  }
  await visit('',rev)
  if (scope && !files.some(p=>p.startsWith(scope+'/'))) gaps.push(scope+' · 未找到可核对的目标目录')
  let remaining=3
  async function inspect(sections) {
    for (const dir of ['doc','docs', 'doc/src','docs/src','doc/source','docs/source']) {
      for (const path of [dir,...sections.map(section=>dir+'/'+section)]) {
        if (!trees.has(path) || visited.has(path)) continue
        if (!remaining) { gaps.push('文档目录预算已用完，未核对 '+path); return }
        remaining--
        await visit(path,trees.get(path))
      }
    }
  }
  return {repo,rev,files,get complete(){return complete},inspect,committedAt:commits[0]?.commit?.committer?.date || null}
}

export const links=(file,inventory)=>references(file,inventory).paths

export async function getProfile(client,repo,scope,pin) {
  const {check,read,gaps}=client
  const local = await inventory(client,repo,scope,false,pin)
  const own = selectSources(local,null,scope)
  let defaults = null
  const account = repo.split('/')[0]+'/.github'
  if (local.complete && account.toLowerCase()!==repo.toLowerCase() && inheritable.some(type=>!own.some(f=>f.type===type))) {
    defaults = await check(account+' 账户默认文件',()=>inventory(client,account,'',true))
  }
  const files = selectSources(local,defaults,scope)
  const seen = new Set(files.map(f=>f.repo+'/'+f.path))
  let extra=0
  // Templates and license files remain clickable even when their text is not needed.
  for (const file of files) {
    file.url = sourceUrl(file)
    if (!['readme','guide','agents','pullTemplate','policy'].includes(file.type)) continue
    const rawPath = file.repo+'/'+file.rev+'/'+file.path.split('/').map(encodeURIComponent).join('/')
    if (files.indexOf(file)>=32) {
      gaps.push('来源超过 32 个，后续文件只列路径')
      continue
    }
    file.text = await check(file.path,()=>read(rawPath,{file:true,immutable:true}))
    if (!file.text) continue
    const refs=references(file)
    if (refs.sections.length) await local.inspect(refs.sections)
    const {paths,outside}=refs.sections.length?references(file,local.files):refs
    if (outside.length) {
      file.outside=outside.map(({host,line})=>({host,line,source:sourceUrl(file,line)}))
      for (const {host,line} of outside) gaps.push(file.path+' L'+line+' · 未读取站外贡献说明 '+host)
    }
    for (const path of paths) {
      const key = file.repo+'/'+path
      if (seen.has(key)) continue
      seen.add(key)
      if (extra++>=4) { gaps.push('关联政策文档超过 4 份，未展开 '+path); break }
      files.push({type:'policy',repo:file.repo,rev:file.rev,path,scope:file.scope,inherited:file.inherited,via:file.path})
    }
  }
  return {rev:local.rev,committedAt:local.committedAt,ownerRev:defaults?.rev,files,complete:local.complete}
}
