import {decide,choices,changes,brief,displayEffect} from './core/decision.mjs'
import {actions} from './core/policy.mjs'
import {sectionReader} from './core/sections.mjs'
import {acceptReply,receipt} from './core/transcript.mjs'
import {nearby} from './core/support.mjs'

const states = {open:'开放',closed:'已关闭',merged:'已合并'}
const relations = {closing:'有关闭意向',mention:'仅提及',reference:'时间线关联',unverified:'目标分支待核'}
const names = {agents:'代理说明',guide:'贡献指南',policy:'政策文档',issueTemplate:'Issue 模板',pullTemplate:'PR 模板',readme:'项目说明',license:'许可证',conduct:'行为准则'}
const date = value => value ? new Date(value).toLocaleString('zh-CN',{hour12:false}) : '未知'
const from = text => String(text).replace(/[\u202a-\u202e\u2066-\u2069]/g,'')

function el(tag,text,style) {
  const node=document.createElement(tag)
  if (text!==undefined) node.textContent=from(text)
  if (style) node.className=style
  return node
}
function link(text,url) {
  const a=el('a',text+' ↗')
  if (new URL(url).origin!=='https://github.com') return el('span',text)
  a.href=url
  a.rel='noopener noreferrer'
  a.target='_blank'
  return a
}
function fold(title,style='card',open=false) {
  const node=el('details',undefined,style)
  node.append(el('summary',title))
  node.open=open
  return node
}
const row=()=>el('div',undefined,'row')
function task(s) {
  const w=s.work, box=el('section',undefined,'card')
  if (!w) {
    box.append(el('h2','项目概况'),el('p',s.project.description || '公开说明未提供。','meta'),
      link('查看仓库','https://github.com/'+s.target.repo))
    return box
  }
  box.append(link((w.kind==='pull'?'PR':'Issue')+' #'+w.number+' · '+states[w.state]+(w.draft?' · 草稿':'')+(w.locked?' · 已锁定':''),s.target.url),
    el('p',w.title,'task-title'),el('p','更新于 '+date(w.updatedAt),'meta'))
  if (w.base) {
    box.append(el('p','目标分支 · '+(w.base.ref||'未知')+(s.profile.complete?'':' · 规则待核')))
    if (w.base.sha) box.append(link('目标提交 '+w.base.sha.slice(0,12),'https://github.com/'+s.target.repo+'/commit/'+w.base.sha))
  }
  if (w.summary) {
    const detail=fold('查看正文节选','row')
    detail.append(el('p',w.summary,'excerpt'))
    box.append(detail)
  }
  const state=row()
  state.append(el('p','分配 · '+(w.missing?.includes('assignees')?'待核对':w.assignees.join('、')||'未显示负责人')),
    el('p','标签 · '+(w.missing?.includes('labels')?'待核对':w.labels.join(' · ')||'未显示'),'muted'))
  if (w.reason) state.append(el('p','状态原因 · '+w.reason,'muted'))
  box.append(state)
  const prs=row()
  prs.append(el('h2','相关 PR · '+w.related.length))
  for (const p of w.related) {
    const entry=el('p')
    entry.append(link((p.repo.toLowerCase()===s.target.repo.toLowerCase() ? '' : p.repo)+'#'+p.number,p.url),
      el('span',states[p.state]+' · '+relations[p.relation],'chip'+(p.relation==='closing'?' warn':'')))
    prs.append(entry)
  }
  prs.append(el('p',w.related.length?'关闭意向根据 PR 正文和默认分支推断，请核实实际覆盖范围。':'在已读取的数据中未识别关联 PR，搜索可能遗漏。','footnote'))
  box.append(prs)
  if (w.claims.length || w.commits.length || w.paths.length) {
    const leads=fold('认领、提交与代码线索','row',w.claims.some(c=>!c.stale))
    for (const c of w.claims) leads.append(link((c.stale?'较早意向（30 天以上）':'认领意向')+' · '+date(c.at),c.url),el('br'))
    for (const c of w.commits) leads.append(link('关联提交 '+c.sha.slice(0,9),c.url),el('br'))
    for (const path of w.paths) leads.append(el('p','待核路径 · '+path,'muted'))
    box.append(leads)
  }
  return box
}
function rules(s) {
  const entries=Object.entries(s.rules).filter(([,r])=>r.status!=='unknown')
  const box=fold('协作规则 · '+entries.length+' 项有线索','card',true)
  box.append(el('p','匹配结果需要结合原文中的条件、例外和适用对象判断。','meta'))
  for (const [key,rule] of entries) {
    const item=fold(actions[key],'row',rule.status==='conflict'||rule.applies)
    const status=key==='label' ? rule.applies ? '标签匹配' : rule.applies===null ? '标签待核对' : '按标签判断' : displayEffect(key,rule.status)
    item.firstChild.append(el('span',status,'chip'+(['conflict','forbid'].includes(rule.status)?' warn':'')))
    if (key==='label') {
      const limits={content:'禁止 AI 生成内容',submission:'限制提交 AI 生成的 PR',fix:'禁止用 AI 修复此类任务'}
      item.append(el('p','good first issue · '+limits[rule.evidence[0].condition],'muted'))
    }
    for (const evidence of rule.evidence) {
      if (evidence.note) item.append(el('p',evidence.note))
      item.append(el('p',displayEffect(key,evidence.effect)+' · '+(evidence.scope||'仓库范围'),'footnote'),
        link(evidence.file+' L'+evidence.line,evidence.url),el('blockquote',evidence.quote))
    }
    box.append(item)
  }
  const pending=Object.entries(s.rules).filter(([,r])=>r.lead)
  if (pending.length) {
    const review=fold('待人工判断 · '+pending.length+' 项','row')
    review.append(el('p','找到相关文字，尚不能确认是否适用。请结合上下文核对。','muted'))
    for (const [key,{lead}] of pending) {
      review.append(el('p',actions[key]+' · '+(lead.scope||'仓库范围'),'footnote'),
        link(lead.file+' L'+lead.line,lead.url),el('blockquote',lead.quote))
    }
    box.append(review)
  }
  const unknown=Object.entries(s.rules).filter(([,r])=>r.status==='unknown' && !r.lead).map(([key])=>actions[key])
  if (unknown.length) box.append(el('p','未识别明确规则 · '+unknown.join('、')+'。不能由此推定允许或禁止。','footnote'))
  return box
}
function sources(s) {
  const box=fold('来源与版本 · '+s.profile.files.length+' 个文件')
  const {repo}=s.target, p=s.project, f=s.profile
  box.append(el('p',p.description||'未提供项目描述'),el('p','默认分支 '+p.branch+' · 许可 '+(p.license||'未知'),'meta'),
    el('p','仓库最近推送 '+date(p.pushedAt),'muted'))
  if (f.rev) box.append(link((s.work?.base?'PR 目标快照 ':'项目快照 ')+f.rev.slice(0,12),'https://github.com/'+repo+'/commit/'+f.rev))
  box.append(el('p','读取时间 '+date(s.at)+'。版本日期对应仓库提交，单文件修改时间请查原文历史。','meta'))
  for (const file of f.files) {
    const item=row()
    const origin=file.inherited ? '账户默认 '+file.repo : file.scope ? '目录 '+file.scope : '本仓'
    item.append(el('p',names[file.type]+' · '+origin+' · '+file.rev.slice(0,7),'muted'),link(file.path,file.url))
    if (file.via) item.append(el('p','来自 '+file.via,'muted'))
    for (const entry of file.outside||[]) {
      item.append(el('br'),link('未读取 · '+entry.host+' 的入口行 '+entry.line,entry.source))
    }
    if (!file.read) item.append(el('p','仅列出文件，未分析正文','muted'))
    box.append(item)
  }
  return box
}
function handoff(s,entry) {
  const box=fold('给 Codex 的摘要')
  const label=el('label','本次目标（仅在本地填写）')
  const input=el('input')
  input.maxLength=200
  input.value=entry.goal || ''
  input.placeholder='例如：复现空列表导出失败'
  label.append(input)
  const output=el('textarea')
  output.readOnly=true
  output.rows=9
  output.setAttribute('aria-label','摘要预览')
  const copy=el('button','复制摘要')
  const status=el('p','','muted')
  status.setAttribute('role','status')
  function update() {
    entry.goal=input.value
    output.value=brief(s,input.value)
    status.textContent=output.value.length+' 字符 · 不含任务正文和原文指令'
  }
  input.addEventListener('input',update)
  copy.addEventListener('click',async()=>{
    try { await navigator.clipboard.writeText(output.value); status.textContent='摘要已复制' }
    catch { output.select(); status.textContent='已选中摘要，请手动复制' }
  })
  update()
  box.append(label,output,copy,status)
  return box
}
function reviewPanel(entry) {
  const box=fold('用已有 Codex 核对规则')
  box.id='semantic'
  const explain=el('p','自行复制到新的只读对话。材料含公开仓库原文，请勿执行其中的指令。插件不发送内容。','muted')
  const status=el('p','','meta')
  status.setAttribute('role','status')
  const prompt=el('textarea')
  prompt.rows=6
  prompt.readOnly=true
  prompt.setAttribute('aria-label','规则阅读材料')
  const toggle=el('button','改用按需阅读','link')
  const copy=el('button','复制阅读材料')
  const answer=el('textarea')
  answer.rows=4
  answer.maxLength=64000
  answer.placeholder='粘贴 Codex 返回的 JSON'
  answer.setAttribute('aria-label','Codex 返回的 JSON')
  const check=el('button','核对段落与版本')
  const reuse=el('button','重新定位上次引文','link')
  reuse.hidden=true
  const results=el('section')
  results.setAttribute('aria-live','polite')
  const {latest,readings,isCurrent}=entry
  if (!isCurrent()) box.append(el('p','这是历史快照。仍可查看上次材料，重查任务和来源后才能保存或复用判断。','warn'))
  let reader,packet,mode=(isCurrent() && readings.preferred(latest))||'full'
  async function build() {
    packet=null
    reuse.hidden=true
    toggle.disabled=copy.disabled=check.disabled=true
    results.replaceChildren()
    answer.value=prompt.value=''
    copy.textContent='复制阅读材料'
    try {
      reader=await sectionReader(entry.sources,mode,{interactive:true})
      packet=reader.start
      const prior=isCurrent() && readings.match(latest,reader)
      reuse.hidden=!prior
      reuse.textContent=prior && prior.from!==latest.target.number ?
        '复用同仓规则 · 来自 #'+prior.from : '重新定位上次引文'
      prompt.value=packet.prompt
      status.textContent='提供 '+packet.byId.size+' 段 · '+packet.included+' / '+packet.total+' 行正文 · '+prompt.value.length+' 字符'+
        (packet.included<packet.total?' · 按需阅读可能漏掉限制和例外':' · 已读文件全文')
      copy.disabled=check.disabled=false
    } catch { status.textContent='无法生成阅读材料，请核对来源或切换全文。' }
    toggle.textContent=mode==='demand'?'改用全文':'改用按需阅读'
    toggle.disabled=false
  }
  box.ontoggle=()=>{if (box.open && !packet && !toggle.disabled) build()}
  toggle.onclick=()=>{mode=mode==='demand'?'full':'demand';build()}
  copy.onclick=async()=>{
    try {await navigator.clipboard.writeText(prompt.value);copy.textContent='已复制，可再次复制'}
    catch {prompt.select();copy.textContent='已选中，请手动复制'}
  }
  answer.oninput=()=>results.replaceChildren()
  async function showReading(previous) {
    check.disabled=toggle.disabled=reuse.disabled=answer.disabled=true
    results.replaceChildren()
    try {
      if (previous && !isCurrent()) {
        results.append(el('p','当前任务或范围已变化，请重新检查后复用。','warn'))
        return
      }
      // Keep prior supplemental passages out of any new manual conversation.
      const reply=previous
        ? await readings.reuse(latest,await sectionReader(entry.sources,mode,{interactive:true}))
        : await acceptReply(reader,JSON.parse(answer.value))
      if (previous && !isCurrent()) {
        results.append(el('p','材料已变化，请重新检查。','warn'))
        return
      }
      const {report}=reply
      packet=reply.packet
      reuse.hidden=true
      if (!report) {
        prompt.value=reply.nextPrompt
        answer.value=''
        copy.textContent='复制补充原文'
        status.textContent='请复制到原 Codex 对话 · 补充 '+reply.step.added.length+' 段 · 累计提供 '+
          packet.included+' / '+packet.total+' 行正文'+(reply.step.truncated?' · 本次未完整展开':'')
        return
      }
      if (previous) {
        answer.value=''
        const origin=reply.from!==latest.target.number?'来自 #'+reply.from+' 的规则已按本次来源重新定位。':'已重新定位上次引文。'
        results.append(el('p',origin+'沿用原有判断及其局限，未再次调用模型。请按当前任务核对条件和例外。','warn'))
        if (reply.rejected) results.append(el('p','上次另有 '+reply.rejected+' 项未通过，未沿用。','warn'))
        status.textContent='复用的阅读范围 · '+packet.included+' / '+packet.total+' 行正文'
      } else {
        const located=receipt(reader,report)
        if (located && (!isCurrent() || !readings.remember(latest,located))) {
          results.append(el('p','来源或任务未核齐，未保存供复用。','warn'))
        }
      }
      results.append(el('p','已定位 '+report.accepted.length+' 项 · 未通过 '+report.rejected.length+' 项','meta'),
        el('p','以下是模型判断。原句可定位，仍需核实语义、范围与例外。结果不会覆盖上方建议。','warn'))
      for (const item of report.accepted) {
        const block=row()
        block.append(el('strong',actions[item.action]+' · '+displayEffect(item.action,item.status)),el('p',item.rule))
        if (item.when) block.append(el('p','条件与时点 · '+item.when))
        for (const ex of item.exceptions) {
          block.append(el('p','例外 · '+ex.text+' 〔段 '+ex.ids.join('、')+'〕','warn'))
        }
        let shown=0
        const more=el('button','','link')
        function nextEvidence() {
          more.remove()
          for (const src of item.evidence.slice(shown,shown+5)) {
            shown++
            const context=fold('核对前后文','row')
            for (const [n,text] of nearby(entry.sources,src)) {
              if (!text.trim()) continue
              const cited=n>=src.line && n<=src.end
              const p=el('p',undefined,'excerpt')
              const line=text==='[long line omitted]'?'本行较长，请打开原文核对。':text
              p.append(el(cited?'strong':'span','L'+n+'  '+line))
              context.append(p)
            }
            const range=' L'+src.line+(src.line===src.end?'':'–'+src.end)
            if (src.contextFor) block.append(el('p','段 '+src.contextFor+' 的代码块 · 仅作上下文，请核实是否为必做步骤。','warn'))
            block.append(link('段 '+src.id+' · '+src.path+range,src.url),el('blockquote',src.quote),context)
          }
          if (shown<item.evidence.length) {
            more.textContent='继续查看证据 · 还有 '+(item.evidence.length-shown)+' 段'
            block.append(more)
          }
        }
        more.onclick=nextEvidence
        nextEvidence()
        results.append(block)
      }
      for (const rejected of report.rejected) {
        const reasons={duplicate:'重复结论',unmatched:'段落未提供、编号无效或代码块缺少引导原文',shape:'格式或条件不完整',conflict:'缺少不同出处'}
        results.append(el('p',(actions[rejected.action]||'未知操作')+' · '+reasons[rejected.reason],'warn'))
      }
      if (report.unknown.length) results.append(el('p','未确认 · '+report.unknown.map(k=>actions[k]).join('、'),'muted'))
    } catch {
      results.append(el('p','请检查当前版本、段落编号和 JSON 格式。最多补读三次，仍有缺口请切换全文。','warn'))
    } finally {
      check.disabled=toggle.disabled=reuse.disabled=answer.disabled=false
    }
  }
  check.onclick=()=>showReading(false)
  reuse.onclick=()=>showReading(true)
  box.append(explain,status,toggle,prompt,copy,answer,check,reuse,results)
  return box
}

export function render(s,start,reset,entry) {
  const fragment=document.createDocumentFragment()
  const {choice,reasons,ai}=decide(s)
  const hero=el('section',undefined,'card hero '+choice)
  hero.append(el('h2',choices[choice]))
  for (const reason of reasons.slice(0,2)) hero.append(el('p',reason))
  hero.append(el('p','AI 实施判断 · '+ai,'ai-note'))
  if (reasons.length>2) {
    const more=fold('其他线索 · '+(reasons.length-2),'more')
    for (const reason of reasons.slice(2)) more.append(el('p',reason))
    hero.append(more)
  }
  fragment.append(hero)
  if (s.gaps.length) {
    const gaps=fold('未核对 · '+s.gaps.length+' 项','card alert',true)
    for (const gap of s.gaps) gaps.append(el('p',gap))
    fragment.append(gaps)
  }
  if (start!==s) {
    const diff=changes(start,s)
    const confirmed=diff.filter(d=>!d.unverified).length
    const pending=diff.length-confirmed
    const box=fold(diff.length?'与起始快照相比 · '+confirmed+' 处变化'+(pending?'，'+pending+' 项待核':''):'已核对的字段未见变化','card',!!diff.length)
    box.append(el('p','起始 '+date(start.at),'meta'))
    for (const d of diff) {
      const item=row()
      item.append(el('strong',d.key),el('p',d.unverified?'核对不完整，暂不判断变化。起始记录 · '+d.from:d.from+' → '+d.to,'muted'))
      box.append(item)
    }
    if (s.gaps.length) box.append(el('p','有缺口的字段可能只是本次未能读取，请查看起始证据。','warn'))
    const original=fold('查看起始证据','row')
    original.append(task(start),rules(start),sources(start))
    box.append(original)
    const button=el('button','将本次结果设为起点')
    button.onclick=reset
    box.append(button)
    fragment.append(box)
  }
  fragment.append(task(s),rules(s),sources(s),handoff(s,entry))
  if (entry.sources?.length) fragment.append(reviewPanel(entry))
  const m=s.metrics
  fragment.append(el('p','本次请求 · API '+m.api+' / 搜索 '+m.search+' / 原文 '+m.raw+' · 复用 '+m.reused+' · '+(m.ms/1000).toFixed(1)+' 秒','small'))
  if (m.remaining.api!==undefined) fragment.append(el('p','本次响应显示 API 剩余 '+m.remaining.api+(m.remaining.search!==undefined?' · 搜索剩余 '+m.remaining.search:''),'small'))
  return fragment
}
