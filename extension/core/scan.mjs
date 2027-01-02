import {parseTarget,directories} from './target.mjs'
import {publicClient} from './client.mjs'
import {getProfile} from './profile.mjs'
import {policy} from './policy.mjs'
import {analyzeWork,candidates} from './work.mjs'

async function getWork(client, target, branch, now) {
  const {read,check,gaps} = client
  const {repo,number,kind} = target
  const root = 'repos/'+repo
  const issue = root+'/issues/'+number
  const item = await read(kind==='issue' ? issue : root+'/pulls/'+number)
  if (item.number!==number || kind==='issue' && item.pull_request) throw new Error('编号与页面类型不符，请打开原始页面')
  const missing=[]
  if (!Array.isArray(item.assignees)) { gaps.push('分配信息缺失'); missing.push('assignees') }
  if (!Array.isArray(item.labels)) { gaps.push('标签信息缺失'); missing.push('labels') }
  const timeline = await check('时间线与认领评论',async()=>{
    const events = await read(issue+'/timeline?per_page=100')
    if (!Array.isArray(events)) throw new Error('响应缺失')
    if (events.length>=100) gaps.push('时间线仅核对前 100 项，近期认领和提交可能缺失')
    return events
  },[])
  let search=[]
  if (kind==='issue') {
    const q = encodeURIComponent('repo:'+repo+' is:pr in:body "#'+number+'"')
    search = await check('PR 正文检索',async()=>{
      const result=await read('search/issues?q='+q+'&per_page=20')
      if (!Array.isArray(result.items)) throw new Error('响应缺失')
      if (result.incomplete_results || result.total_count>result.items.length) gaps.push('PR 搜索结果不完整，最多读取前 20 项')
      return result.items
    },[])
  }
  const ids = candidates(repo,timeline,search)
    .filter(p=>p.repo.toLowerCase()===repo.toLowerCase() && p.number!==number)
  if (ids.length>4) gaps.push('关联候选较多，仅核对前 4 个同仓 PR 的目标分支与状态')
  const pulls=[]
  for (const id of ids.slice(0,4)) {
    const pr = await check('关联 PR #'+id.number,()=>read(root+'/pulls/'+id.number))
    if (pr) pulls.push(pr)
  }
  const work = analyzeWork({repo,branch,item,timeline,search,pulls,now})
  if (kind==='pull') {
    const {ref,sha}=item.base || {}
    work.base={ref:typeof ref==='string' && ref.length ? ref : null,sha:/^[a-f0-9]{40}$/.test(sha) ? sha : null}
  }
  work.missing=missing
  if (work.kind!==kind) throw new Error('页面类型不一致')
  for (const pr of work.related) {
    if (pr.repo.toLowerCase()===repo.toLowerCase() && !pulls.some(row=>row.number===pr.number && row.base?.ref)) {
      pr.relation='unverified'
    }
  }
  work.summary = (item.body || '').replace(/<!--[\s\S]*?(?:-->|$)/g,'').trim().slice(0,650)
  return work
}

// No global cache. A caller may reuse an in-memory cache of pinned resources
// within a panel session. Rechecks always start from the live public repository.
export async function scan(url,{scope='',cache,fetcher,signal,onSources}={}) {
  const target = parseTarget(url)
  if (!target) throw new Error('请打开 GitHub 仓库首页、Issue 或 PR')
  directories(scope)
  const client = publicClient({fetcher,cache,signal})
  const {repo} = target
  const started = Date.now()
  const meta = await client.read('repos/'+repo)
  if (meta.private!==false || meta.full_name?.toLowerCase()!==repo.toLowerCase()) throw new Error('未能确认公开仓库')
  const project = {
    description:meta.description || '',branch:meta.default_branch,archived:!!meta.archived,
    license:meta.license?.spdx_id || null,pushedAt:meta.pushed_at || null
  }
  const work = target.number ? await client.check('当前任务',()=>getWork(client,target,project.branch,new Date().toISOString())) : null
  const isPR=target.kind==='pull'
  const pin=work?.base?.sha
  const beforeProfile=client.gaps.length
  let profile={files:[],complete:false}
  if (isPR && (!pin || !work.base.ref)) {
    client.gaps.push('PR 目标分支或提交缺失，未使用默认分支的规则')
  } else {
    profile=await client.check(isPR?'PR 目标文件':'仓库文件',()=>getProfile(client,repo,scope,pin),profile)
  }
  if (isPR && !profile.complete) client.gaps.push('PR 目标版本未能完整核对')
  const rules = policy(profile.files,work?.labels)
  if (target.number && (!work || work.missing.includes('labels'))) rules.label.applies=null
  const files = profile.files.map(({text,...file})=>({...file,read:typeof text==='string'}))
  signal?.throwIfAborted()
  onSources?.(profile.files.filter(f=>typeof f.text==='string' && f.text.trim())
    .map(({repo,rev,path,scope,type,text})=>({repo,rev,path,scope,type,text})))
  // A missing task timeline must not obscure successfully verified sources.
  // A missing default guide, truncated tree or unread policy must block reuse.
  const verified=profile.complete===true && beforeProfile===client.gaps.length
  return {version:2,target,scope,project,work,profile:{...profile,files,verified},rules,
    gaps:[...new Set(client.gaps)],metrics:{...client.metrics,ms:Date.now()-started},at:new Date().toISOString()}
}
