'use strict'
const el=id=>document.getElementById(id)
const records=JSON.parse(el('records').textContent)
const create=(tag,text,style)=>{
  const item=document.createElement(tag)
  if (text!==undefined) item.textContent=text
  if (style) item.className=style
  return item
}
const fields={
  coding:'AI 编码',prose:'AI 文字',description:'PR 描述',posting:'代发消息',disclosure:'披露',
  review:'人工审阅',assignment:'指派',claim:'认领',discussion:'事先沟通',tests:'测试',label:'标签',
  access:'提交资格',issueLink:'关联 Issue'
}
const states={unknown:'未定',allow:'允许',forbid:'禁止',require:'要求',conditional:'有条件',
  caution:'提醒',free:'无需',conflict:'冲突',applies:'适用',depends:'视条件',exempt:'豁免'}
const gaps={actor:'对象',scope:'范围',timing:'时机',force:'强度',exception:'例外',steps:'步骤',evidence:'证据',other:'其他'}
const reasons={unavailable_id:'编号不可用',unintroduced_code:'缺少命令说明',duplicate_id:'编号重复',
  no_citation:'没有引用',nonempty_unknown:'未定仍有结论',shape:'格式',detail:'说明格式',unmatched:'定位失败',duplicate:'重复'}
const grade={supported:'有支持',partial:'不完整',contradicted:'与原文相反',unclear:'依据不清'}
const where={start:'首次提供',lookup:'规则补读',missing:'未提供',now:'本题补读',earlier:'前题补读'}
const role={rule:'规则',condition:'条件',exception:'例外'}
const periods={cold:'只算首次阅读规则',first:'首次阅读规则并判断第一题',later:'只算同仓第二题和第三题',total:'从启动到完成三题并退出'}
const lossName={support:'条件或证据未通过',category:'分类不再匹配',newJudgment:'未定变成了判断'}
const fmt=v=>v.toLocaleString('zh-CN')
const seconds=v=>(v/1000).toFixed(2)
const signed=n=>(n>0?'+':'')+n
const ratio=(a,b)=>a?signed((100*(b/a-1)).toFixed(1))+'%':'—'
let study,phase='total'
const pair=(a,b)=>a+' → '+b

function measures(target,m,rows) {
  const grid=create('div',undefined,'grid')
  grid.append(create('span','指标','small'),create('strong','全文','a'),create('strong','按需','b'),create('span','变化','small'))
  for (const [label,key,format=fmt,absolute=false] of rows) {
    grid.append(create('span',label,'metric'))
    const values=[m.full,m.demand].map(a=>typeof key==='string'?a[key]:key(a))
    for (const [i,n] of values.entries()) {
      const cell=create('strong',n==null?'—':format(n),'metric '+(i?'b':'a'))
      if (target==='measures') {
        const bar=create('span',undefined,'bar')
        bar.style.width=(n/Math.max(1,...values)*100)+'%'
        cell.append(bar)
      }
      grid.append(cell)
    }
    const [a,b]=values
    const change=a==null||b==null?'—':absolute?signed(b-a):ratio(a,b)
    grid.append(create('span',change))
  }
  el(target).replaceChildren(grid)
}
function showJoint({saved,retained,uncached,complete}) {
  el('jointTitle').textContent=saved?
    '同时省输入和时间的有 '+saved+' 个仓库，其中 '+retained+' 个保住了已有判断':
    '本阶段没有仓库同时节省累计输入和时间'
  el('jointCounts').textContent=retained?
    '再要求未缓存输入下降，有 '+uncached+' 个仓库符合。继续要求每项都严格命中、未定项不加推断，有 '+complete+' 个符合。':
    '同一个仓库须同时减少累计输入和耗时，再逐项核对全文组已答对的内容。'
  const links=el('both')
  links.replaceChildren()
  for (const [i,p] of study.projects.entries()) {
    const {retention:t}=p.windows[phase]
    if (!t.saved) continue
    const label=t.retained?'保留':t.losses.length?'丢失 '+t.losses.length+' 项':'全文无严格命中'
    const b=create('button',p.repo+' · '+label)
    b.onclick=()=>{
      el('repo').value=String(i)
      updateRepo()
      el('repo').focus({preventScroll:true})
      el('cases').scrollIntoView({block:'start'})
    }
    links.append(b)
  }
}
function update() {
  for (const b of el('phases').children) b.setAttribute('aria-pressed',b.value===phase)
  const m=study.windows[phase]
  el('scope').textContent=periods[phase]+'。'+study.projects.length+' 个仓库中，按需组用时更短的有 '+m.faster+' 个。'
  showJoint(m.joint)
  const of=n=>n+' / '+m.count
  measures('measures',m,[['累计输入','input'],['未缓存输入','uncached'],['合计秒数','ms',seconds],
    ['分类一致','exact',of,true],['严格命中','strict',of,true],['仅该组命中','solo',fmt,true]])
  const start=phase==='later'?[]:[['首次请求输入','firstRequest'],['规则首读追加输入','furtherInput']]
  measures('costs',m,[...start,['缓存输入','cached'],['单次输入峰值','peak'],['输出','output'],['其中推理','reasoning'],
    ['推理请求','requests',fmt,true],['补读次数','lookups',fmt,true],['参考未定仍判断','additional',fmt,true],
    ['每命中用时（秒）',x=>x.strict?x.ms/x.strict:null,seconds],
    ['每命中未缓存输入',x=>x.strict?x.uncached/x.strict:null,v=>fmt(Math.round(v))]])
  updateRepo()
}
function choose(i) {
  study=records[i]
  for (const b of el('studies').children) b.setAttribute('aria-pressed',Number(b.value)===i)
  el('design').textContent=study.followup?
    '最后一批使用新版提示。按需组可在单题引文出错后重开会话，并重新提供核实过的原文。19 个候选中只有 3 个符合标准。各批仓库不同，请在同一批内比较。':
    study.continued?
    '这批专选可缩短首读的长指南。按需组在同一会话里继续补读，校验失败引起的重读全部计时。':
    '这批有 4 个仓库缩短首读，其余 8 个首读全文。按需组每题另开会话，只带已核实位置的原文和邻近段落。'
  el('repo').replaceChildren(...study.projects.map((p,j)=>new Option(p.repo,j)))
  update()
}
function outcome(row,item) {
  const state=states[item.value]
  if (item.strict) return state+' ✓'
  if (item.rejected) return '退回 · '+(reasons[item.rejected]??'校验失败')
  if (row.want==='unknown') return state+(item.value==='unknown'?'':' · 额外判断')
  if (item.value!==row.want) return state+' · 未命中'
  if (!item.anchor) return state+' · 定位偏差'
  return state+' · '+(gaps[item.gap]??grade[item.grade]??'未通过')
}
function trace(project,r) {
  const details=create('details')
  const summary=create('summary')
  const line=create('span',undefined,'cell')
  line.append(create('strong',fields[r.key]),create('span','参考 '+states[r.want]))
  for (const [which,name] of [['full','全文'],['demand','按需']]) {
    const item=r[which]
    const warn=!item.strict && (r.want!=='unknown'||item.value!=='unknown')
    line.append(create('span',name+' '+outcome(r,item),warn?'warn':''))
  }
  summary.append(line)
  details.append(summary)
  if (r.note) {
    const note=create('p',r.note,'note')
    note.lang='en'
    details.append(note)
  }
  const links=[...r.required]
  for (const id of new Set([...r.full.ids,...r.demand.ids])) {
    if (!r.required.some(x=>x.id===id)) links.push({id,extra:true})
  }
  for (const {id,kind,phase,omitted,extra} of links) {
    const p=project.places[id]
    const group=create('div',undefined,'links small')
    const link=create('a',p.path+' · L'+p.line+(p.line!==p.end?'–'+p.end:''))
    link.href=p.url
    link.rel='noreferrer noopener'
    link.target='_blank'
    const cited=[r.full,r.demand].map(x=>x.ids.includes(id)?'已引':'未引')
    const stage=extra?'额外证据':(role[kind]??'题目依据')+' · 按需'+(omitted?'题中省略':where[phase])
    group.append(link,create('span',stage),create('span','全文'+cited[0]+' / 按需'+cited[1]))
    details.append(group)
  }
  if (!links.length) details.append(create('p','参考未确定规则，两组均无可核对的引用。'))
  return details
}
function turn(p,step) {
  if (!step) return '按需组首次补读 '+p.lookups+' 次'
  const c=p.steps[step-1]
  const mode=c.reread?'重新判断规则，补读 '+c.policyLookups+' 次':
    c.from?(c.restarted?'重开会话，恢复 #':'复用 #')+c.from+' 的规则原文':'首次使用本仓规则'
  return '按需组'+mode+'，本题另补读 '+c.issueLookups+' 次'
}
function updateRepo() {
  const p=study.projects[Number(el('repo').value)]
  const m=p.windows[phase],a=m.full,b=m.demand
  el('caseSummary').textContent=(p.cut?'按需首读节选':'两组首读全文')+'。全文 → 按需，输入 '+pair(fmt(a.input),fmt(b.input))+
    '，未缓存输入 '+pair(fmt(a.uncached),fmt(b.uncached))+'，用时 '+pair(seconds(a.ms),seconds(b.ms))+' 秒，严格命中 '+pair(a.strict,b.strict)+'，共 '+m.count+' 项可判定。'
  const {retained,losses}=m.retention
  el('comparisonNote').textContent=retained?'按需组保留了全文组已答对的分类和严格命中。':
    losses.length?'按需组有 '+losses.length+' 项未保留。选一项查看参考条件和原文。':'全文组没有严格命中，无法比较保留情况。'
  el('losses').replaceChildren()
  const panel=el('detail')
  panel.replaceChildren()
  let step
  for (const r of p.rows) {
    if (phase==='cold'&&r.step || phase==='later'&&r.step<2 || phase==='first'&&r.step>1) continue
    if (step!==r.step) {
      step=r.step
      const h=create('h3',step?'第 '+step+' 题　':'仓库规则')
      if (step) {
        const link=create('a','#'+r.number)
        link.href='https://github.com/'+p.repo+'/issues/'+r.number
        link.target='_blank'
        link.rel='noreferrer noopener'
        h.append(link)
      }
      panel.append(h,create('p',turn(p,step),'small'))
    }
    const row=trace(p,r)
    panel.append(row)
    const lost=losses.find(x=>x.step===step && x.key===r.key)
    if (lost) {
      const b=create('button',(r.number?'#'+r.number:'规则')+' · '+fields[r.key]+' · '+lossName[lost.loss])
      b.onclick=()=>{
        row.open=true
        row.querySelector('summary').focus({preventScroll:true})
        row.scrollIntoView({block:'start'})
      }
      el('losses').append(b)
    }
  }
}
for (const [i,s] of records.entries()) {
  const b=create('button',s.projects.length+' 个仓库 · '+(s.followup?'新版同会话':s.continued?'同会话补读':'每题独立'))
  b.value=i
  b.onclick=()=>choose(i)
  el('studies').append(b)
}
for (const b of el('phases').children) b.onclick=()=>{ phase=b.value; update() }
el('repo').onchange=updateRepo
choose(records.length-1)
