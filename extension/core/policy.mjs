import {authorship} from './assistance.mjs'
import {workflow} from './workflow.mjs'
import {passages} from './passages.mjs'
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

function* classify(s) {
  if (/\bnot (?:required|obliged) to\b/.test(s)) return
  if (/^do not use ai for: creating novel code/.test(s)) yield ['coding','conditional',undefined,'禁止生成新代码。测试范围及例外需核对原文。']
  if (/^how you may use ai: (?:for exploring the codebase|to automate mechanical tasks)/.test(s)) yield ['coding','conditional',undefined,'允许的辅助操作按清单列出，请检查适用范围。']
  if (/you may use llms and other tools to help you work/.test(s)) yield ['coding','conditional',undefined,'可使用模型辅助，请核对人工责任。']
  if (/good first issues?/.test(s) && /\b(?:ai|generative)\b.{0,35}must not be used (?:for any content generation|to fix)|using ai tools to fix.{0,80}is forbidden/.test(s)) {
    yield ['label','forbid',/any content generation/.test(s) ? 'content' : 'fix']
  } else if (!/recommend|unless|except|not forbidden|do not forbid|if you/.test(s)) {
    if (/ai[- ]generated code (?:is )?(?:not (?:accepted|permitted|allowed)|forbidden|prohibited)|(?:do not|must not|never) (?:submit ai[- ]generated code|use ai to (?:write|generate) code)|禁止使用\s*ai\s*(?:生成|编写)代码/.test(s)) yield ['coding','forbid']
    else if (/may use automated tools such as ai coding|ai tools can be used to assist contributions|can use whatever tools.{0,100}human in the loop|ai[- ]assisted code is allowed (?:if|when|provided)/.test(s)) yield ['coding','conditional']
    else if (/^(?:[- ]*)ai[- ]assisted code is allowed[.!]?$/.test(s)) yield ['coding','allow']
  }

}

export function policy(files, labels = []) {
  const rules = Object.fromEntries(Object.keys(actions).map(key=>[key,{status:'unknown',evidence:[]}]))
  for (const file of files) {
    if (!file.text || !['readme','guide','agents','pullTemplate','policy'].includes(file.type)) continue
    for (const passage of passages(file.text)) {
      const {line,end,text,quote}=passage
      for (const [key,effect,condition,note] of [...workflow(passage),...authorship(passage),...classify(text)]) {
        const list = rules[key].evidence
        if (list.some(e=>e.file===file.path && e.repo===file.repo && e.end>=line && e.effect===effect && (e.condition||null)===(condition||null) && (!note || e.note===note))) continue
        list.push({effect,condition,note,file:file.path,scope:file.scope,repo:file.repo,line,end,quote,url:sourceUrl(file,line,end)})
      }
    }
  }
  for (const rule of Object.values(rules)) {
    const seen = new Set(rule.evidence.map(e=>e.effect))
    if ((rule===rules.access || rule===rules.claim) && seen.has('conditional') && !seen.has('forbid') && !seen.has('free')) {
      rule.status='conditional'
      continue
    }
    if ((seen.has('free') && seen.has('require')) || (seen.has('forbid') && (seen.has('allow') || seen.has('conditional')) && rule!==rules.prose)) {
      rule.status = 'conflict'
    } else {
      rule.status = ['forbid','require','conditional','caution','allow','free'].find(e=>seen.has(e)) || 'unknown'
    }
  }
  rules.label.applies = !!rules.label.evidence.length && labels.some(label=>label.toLowerCase()==='good first issue')
  return rules
}
