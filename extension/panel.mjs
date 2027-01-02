import {scan} from './core/scan.mjs'
import {parseTarget} from './core/target.mjs'
import {render} from './view.mjs'

const $=id=>document.getElementById(id)
const cache=new Map(), history=new Map()
const labels={issue:'ISSUE',pull:'PULL REQUEST',repo:'REPOSITORY'}
let current='', sequence=0, controller, lastTab, query=0
const key=()=>current+' '+$('scope').value.trim()

function status(message,error=false) {
  $('status').textContent=message
  $('status').className=error?'error':''
}

function show() {
  const s=history.get(key())
  $('result').replaceChildren()
  $('run').className=''
  $('run').textContent=s?'提交前重查':'检查贡献条件'
  if (s) {
    status('读取于 '+new Date(s.latest.at).toLocaleString('zh-CN')+(s.start===s.latest?' · 起始快照':' · 复查结果'))
    const entry=render(s.latest,s.start,()=>{s.start=s.latest;show()},s)
    $('result').append(entry)
  } else status(current?'点击后才会读取 GitHub 公开数据。':'打开 GitHub 仓库、Issue 或 PR，也可以手动指定链接。')
}

function stop() {
  sequence++
  controller?.abort()
  controller=null
}

function select(value,manual=false) {
  stop()
  const t=parseTarget(value)
  current=t?.url||''
  $('url').value=current
  $('type').textContent=t ? labels[t.kind]+(t.number?' · #'+t.number:'') : '当前页面'
  $('repo').textContent=t?.repo||'选择公开项目'
  if (!manual) $('scope').value=[...history.values()].reverse().find(h=>h.latest.target.url===current)?.latest.scope || ''
  $('scopeLabel').textContent=$('scope').value.trim()?'目录 · '+$('scope').value.trim():'指定链接或代码目录'
  $('options').open=!current
  show()
}

async function follow(force) {
  const n=++query
  const [tab]=await chrome.tabs.query({active:true,currentWindow:true})
  if (n!==query) return
  const url=parseTarget(tab?.url)?.url||''
  const signature=tab?.id+' '+url
  if (!force && signature===lastTab) return
  lastTab=signature
  select(url)
}
$('follow').onclick=()=>follow(true)
$('run').addEventListener('click',e=>{
  if (controller) {
    e.preventDefault()
    stop()
    show()
    status('已停止检查，未替换历史结果。')
  }
})
$('target').onsubmit=async e=>{
  e.preventDefault()
  const t=parseTarget($('url').value.trim())
  if (!t) {
    $('options').open=true
    status('需要完整的 GitHub 仓库、Issue 或 PR 链接。',true)
    return
  }
  select(t.url,true)
  const k=key(), id=sequence
  controller=new AbortController()
  $('run').textContent='正在检查 · 点击停止'
  $('run').className='busy'
  status('正在核对任务和项目文件。已有结果尚未刷新。')
  try {
    let sources=[]
    const result=await scan(current,{scope:$('scope').value.trim(),cache,signal:controller.signal,onSources:docs=>{sources=docs}})
    if (sequence!==id) return
    const previous=history.get(k)
    history.delete(k)
    if (history.size>=8) history.delete(history.keys().next().value)
    const prior=previous?.latest
    const sameBase=prior?.profile.complete && result.profile.complete &&
      prior.profile.rev===result.profile.rev && prior.project.branch===result.project.branch &&
      prior.work?.base?.ref===result.work?.base?.ref && prior.work?.base?.sha===result.work?.base?.sha
    history.set(k,{start:previous?.start||result,latest:result,goal:previous?.goal,sources,
      previousReading:sameBase?previous?.previousReading:undefined})
    show()
  } catch(error) {
    if (sequence!==id) return
    show()
    status('本次未完成 · '+error.message+(history.has(k)?'。下方为上次读取的旧结果。':''),true)
    $('options').open=true
  } finally {
    if (sequence===id) controller=null
  }
}
chrome.tabs.onActivated.addListener(()=>follow(false))
chrome.tabs.onUpdated.addListener((id,change,tab)=>{
  if (tab.active && (change.url || change.status==='complete')) follow(false)
})
await follow(true)
