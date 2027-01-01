import {sourceUrl} from './sources.mjs'

// Each match is a lead for a reader. Never treat the surrounding document
// as executable instructions, or silence as permission.
export const actions = {
  coding:'AI 辅助编码', prose:'AI 起草讨论', description:'生成 PR 正文',
  posting:'代理对外操作', disclosure:'披露工具使用', review:'人工审查',
  assignment:'动工前获分配', claim:'提 PR 前认领', discussion:'先讨论方案',
  tests:'补充或运行测试', label:'特定标签的 AI 限制', access:'外部贡献'
}
export const effects = {
  forbid:'禁止', require:'有要求', conditional:'有条件', allow:'明确允许',
  free:'无需等待', caution:'建议谨慎', conflict:'有冲突', unknown:'未识别'
}

// Split wrapped list items and prose into bounded two- or three-line windows.
// Quoted examples and bibliography titles are common sources of false bans.
function* passages(text) {
  const lines = text.replace(/<!--[\s\S]*?(?:-->|$)/g, m=>m.replace(/[^\n]/g,' ')).split(/\r?\n/)
  let fence = '', skip = false
  const usable = []
  for (const raw of lines) {
    const line = raw.trim()
    const mark = line.match(/^(\x60{3,}|~{3,})/)?.[1]
    if (mark && (!fence || fence[0] === mark[0] && mark.length >= fence.length)) fence = fence ? '' : mark
    if (!fence && /^#{1,6}\s/.test(line)) skip = /^#+\s+(references|examples|bibliography)\b/i.test(line)
    usable.push(mark || fence || skip || /^(>|\[.+?\]:|#{1,6}\s)/.test(line) ? '' : line.slice(0,600))
  }
  let lead=null
  for (let i=0;i<usable.length;i++) {
    if (/^#{1,6}\s/.test(lines[i].trim())) lead=null
    if (!usable[i]) continue
    if (i>0 && /(?:\bnot|\bnever|\bdon't|\bnot required to|\bno need to|\bnot necessary to)\s*$/i.test(usable[i-1])
      && !/^(?:[-+*]|\d+\.)\s/.test(usable[i])) continue
    const plain=usable[i].replace(/[*_\x60]/g,'')
    if (/^(do not use ai for|how you may use ai):$/i.test(plain)) lead={i,plain}
    else if (!/^(?:[-+]|\d+\.)\s/.test(plain)) lead=null
    let section = usable[i]
    let end = i
    while (end < i+2 && usable[end+1] && !/^(?:[-+*]|\d+\.)\s/.test(usable[end+1]) && !/[.!?。]$/.test(section)) {
      section += ' '+usable[++end]
    }
    yield {line:i+1,end:end+1,text:section.replace(/[\x60*]/g,'').toLowerCase(),quote:section.slice(0,360)}
    if (lead && lead.i<i && i-lead.i<=8) {
      const item=section.replace(/^(?:[-+*]|\d+\.)\s+/,'')
      yield {line:lead.i+1,end:end+1,text:(lead.plain+' '+item).toLowerCase(),quote:lead.plain+' … '+item.slice(0,280)}
    }
  }
}

function* classify(s) {
  if (/^do not use ai for: creating novel code/.test(s)) yield ['coding','conditional',undefined,'禁止生成新代码。测试范围及例外需核对原文。']
  if (/^how you may use ai: (?:for exploring the codebase|to automate mechanical tasks)/.test(s)) yield ['coding','conditional',undefined,'允许的辅助操作按清单列出，请检查适用范围。']
  if (/write pr descriptions and comments by hand/.test(s)) {
    yield ['description','forbid',undefined,'正文应由人撰写，引用例外请核对原文。']
    yield ['prose','forbid',undefined,'评论需手写。少量带标记的引用另有条件。']
  }
  if (/always declare tool usage.{0,100}\bai\b|disclose ai usage\./.test(s)) yield ['disclosure','require',undefined,'按原文要求披露工具及用途。']
  if (/significant way.{0,70}check in with us first/.test(s)) yield ['discussion','caution',undefined,'大量使用模型前建议先联系项目方。']
  if (/you may use llms and other tools to help you work/.test(s)) yield ['coding','conditional',undefined,'可使用模型辅助，请核对人工责任。']
  if (/every issue and pull request must be submitted.{0,60}by a human/.test(s)) yield ['posting','forbid',undefined,'Issue 与 PR 由人提交并跟进。']
  if (/all issues and pr descriptions must be human written/.test(s)) yield ['description','forbid',undefined,'Issue 与 PR 描述都须由人编写。']
  if (/open an issue and get.{0,40}agreement before.{0,100}new feature/.test(s)) yield ['discussion','conditional',undefined,'新功能等改动需要先开 Issue 并达成一致，请核实适用范围与关联要求。']
  if (/bug fixes.{0,100}without prior discussion.{0,50}verified/.test(s)) yield ['discussion','conditional',undefined,'本人遇到且已验证的明确修复可免预先讨论。']
  if (/bug fix must come with a reproducer/.test(s)) yield ['tests','require',undefined,'修复需附复现步骤或失败测试。']
  if (/\bnot (?:required|obliged) to\b|\b(?:do not|don't|never) (?:wait|get assigned|discuss|disclose|claim)\b/.test(s)) return
  if (/llm to generate the explanation is not acceptable/.test(s)) yield ['prose','forbid',undefined,'限制生成代码原理的解释，其他文字辅助请查原文。']
  if (/must not.{0,40}use ai to speak|do not use ai to speak|llm to generate the explanation is not acceptable|ai[- ](?:generated|written) (?:replies|comments|responses) (?:are )?(?:not allowed|forbidden)|禁止.{0,9}ai.{0,6}(?:代写|回复)/.test(s)) yield ['prose','forbid']
  if (/text must be clearly marked and not mixed|translation and grammar editing are an explicit exception/.test(s)) yield ['prose','conditional']
  if (/(?:pull request|pr) descriptions? must be (?:fully )?human[- ]written|(?:do not|never) use ai to (?:draft|write) (?:a |the )?pr description/.test(s)) yield ['description','forbid']
  if (/recommend.{0,100}do not use.{0,90}pr descriptions/.test(s)) yield ['description','caution']
  if (/never perform.{0,110}(?:issue|pull.request).{0,100}on behalf|(?:forbidden|not acceptable).{0,35}agent to.{0,60}autonomous|agents? (?:must not|cannot|may not) (?:post|push|open|reply)|禁止代理.{0,10}(推送|发布)/.test(s)) yield ['posting','forbid']
  if (/bans agents.{0,100}without human approval/.test(s)) yield ['posting','conditional']
  if (/good first issues?/.test(s) && /\b(?:ai|generative)\b.{0,35}must not be used (?:for any content generation|to fix)|using ai tools to fix.{0,80}is forbidden/.test(s)) {
    yield ['label','forbid',/any content generation/.test(s) ? 'content' : 'fix']
  } else if (!/recommend|unless|except|not forbidden|do not forbid|if you/.test(s)) {
    if (/ai[- ]generated code (?:is )?(?:not (?:accepted|permitted|allowed)|forbidden|prohibited)|(?:do not|must not|never) (?:submit ai[- ]generated code|use ai to (?:write|generate) code)|禁止使用\s*ai\s*(?:生成|编写)代码/.test(s)) yield ['coding','forbid']
    else if (/may use automated tools such as ai coding|ai tools can be used to assist contributions|can use whatever tools.{0,100}human in the loop|ai[- ]assisted code is allowed (?:if|when|provided)/.test(s)) yield ['coding','conditional']
    else if (/^(?:[- ]*)ai[- ]assisted code is allowed[.!]?$/.test(s)) yield ['coding','allow']
  }
  if (/(?:must|required to|please) disclose.{0,80}(ai|automated tool|agent|llm)|(?:ai usage|use of (?:ai|generative)).{0,165}must be disclosed|必须披露.{0,5}ai/.test(s)) yield ['disclosure','require']
  if (/must (?:fully |read and )?review (?:and modify )?(?:the result of the automated tool|all ai-generated)|fully reviewed and understood all code|human in the loop.{0,70}reviews all ai|必须人工审查/.test(s)) yield ['review','require']
  if (/wait for (?:the )?issue to be assigned.{0,35}before|(?:get|be) assigned before you start|must be assigned before|动工前.{0,6}(?:获|被)分配/.test(s)) yield ['assignment','require']
  if (/unassigned issues are free to pick up|no assignment (?:is )?required before/.test(s)) yield ['assignment','free']
  if (/before opening a pull request,? claim|pull request must be linked to an issue that is assigned to you/.test(s)) yield ['claim','require']
  if (/talk first when|(?:please |must )?discuss .{0,55}before (?:starting|implementing|working)|先讨论再/.test(s)) yield ['discussion','conditional']
  if (!/do not (?:add|run)|no tests|tests? (?:are |is )?(?:optional|not required)/.test(s) &&
    /(?:^|\s)(?:add (?:regression |unit )?tests for|ensure you have appropriate tests|must (?:include|run|add) (?:new |the |unit )?tests|run .{0,75}test.{0,12}before you (?:push|submit))|必须.{0,10}测试/.test(s)) yield ['tests','require']
  if (/successfully passes the ci tests|must pass (?:all )?ci (?:checks|tests)/.test(s)) yield ['tests','require']
  if (/^(?:we (?:do not|don't)|(?:this (?:project|repository)|the [\w -]+ project) does not) accept (?:external |outside )?(?:contributions|pull requests)[.!]?$|^this is a read-only (?:repository|tracker)[.!]?$|^不接受外部贡献。?$/.test(s)) yield ['access','forbid']
}

export function policy(files, labels = []) {
  const rules = Object.fromEntries(Object.keys(actions).map(key=>[key,{status:'unknown',evidence:[]}]))
  for (const file of files) {
    if (!file.text || !['readme','guide','agents','pullTemplate','policy'].includes(file.type)) continue
    for (const {line,end,text,quote} of passages(file.text)) {
      for (const [key,effect,condition,note] of classify(text)) {
        const list = rules[key].evidence
        if (list.some(e=>e.file===file.path && e.repo===file.repo && e.end>=line && e.effect===effect && (e.condition||null)===(condition||null) && (!note || e.note===note))) continue
        list.push({effect,condition,note,file:file.path,scope:file.scope,repo:file.repo,line,end,quote,url:sourceUrl(file,line,end)})
      }
    }
  }
  for (const rule of Object.values(rules)) {
    const seen = new Set(rule.evidence.map(e=>e.effect))
    if ((seen.has('free') && seen.has('require')) || (seen.has('forbid') && (seen.has('allow') || seen.has('conditional')) && rule!==rules.prose)) {
      rule.status = 'conflict'
    } else {
      rule.status = ['forbid','require','conditional','caution','allow','free'].find(e=>seen.has(e)) || 'unknown'
    }
  }
  rules.label.applies = !!rules.label.evidence.length && labels.some(label=>label.toLowerCase()==='good first issue')
  return rules
}
