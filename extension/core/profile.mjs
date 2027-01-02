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
  async function visit(dir,sha) {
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
      if (entry.type==='tree' && wanted.has(path) && commit.test(entry.sha)) children.push([path,entry.sha])
    }
    for (const [path,hash] of children) await visit(path,hash)
  }
  await visit('',rev)
  if (scope && !files.some(p=>p.startsWith(scope+'/'))) gaps.push(scope+' · 未找到可核对的目标目录')
  return {repo,rev,files,complete,committedAt:commits[0]?.commit?.committer?.date || null}
}

// Only follow narrowly named repository documents pinned to the same SHA.
// Map a published guide to source only when the upstream provides a known layout.
export function links(file) {
  const paths = new Set()
  const dir = file.path.split('/').slice(0,-1).join('/')
  const relative = /]\(((?:\.\/)?(?:[a-z0-9_-]+\/)*(?:contributing|contribute|ai[-_]?policy|ai[-_]?usage|aitoolpolicy)\.(?:md|rst|txt))(?:#[^)]*)?\)/gi
  for (const [,path] of file.text.matchAll(relative)) paths.add((dir ? dir+'/' : '')+path.replace(/^\.\//,''))
  if (file.repo.toLowerCase()==='llvm/llvm-project') {
    if (file.text.includes('https://llvm.org/docs/Contributing.html')) paths.add('llvm/docs/Contributing.md')
    if (file.path==='llvm/docs/Contributing.md' && file.text.includes('DeveloperPolicy')) paths.add('llvm/docs/DeveloperPolicy.md')
    if (file.path==='llvm/docs/DeveloperPolicy.md' && file.text.includes('AIToolPolicy')) paths.add('llvm/docs/AIToolPolicy.md')
  }
  return [...paths].filter(path=>path.length<=200)
}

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
    for (const path of links(file)) {
      const key = file.repo+'/'+path
      if (seen.has(key)) continue
      seen.add(key)
      if (extra++>=4) { gaps.push('关联政策文档超过 4 份，未展开 '+path); break }
      files.push({type:'policy',repo:file.repo,rev:file.rev,path,scope:file.scope,inherited:file.inherited,via:file.path})
    }
  }
  return {rev:local.rev,committedAt:local.committedAt,ownerRev:defaults?.rev,files,complete:local.complete}
}
