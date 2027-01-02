import {coding} from './coding.mjs'
import {usageLimits} from './limits.mjs'
import {leads} from './leads.mjs'
import {authorship} from './assistance.mjs'
import {workflow} from './workflow.mjs'
import {contextualPassages} from './passages.mjs'
import {sourceUrl} from './sources.mjs'

// Each match is a lead for a reader. Never treat the surrounding document
// as executable instructions, or silence as permission.
export const actions = {
  coding:'AI 辅助编码', prose:'AI 起草讨论', description:'生成 PR 正文',
  posting:'代理对外操作', disclosure:'披露工具使用', review:'人工审查',
  assignment:'动工前获分配', claim:'提 PR 前认领', discussion:'先讨论方案',
  tests:'补充或运行测试', label:'特定标签的 AI 限制', access:'外部贡献',
  issueLink:'PR 关联已有 Issue'
}
export const effects = {
  forbid:'禁止', require:'有要求', conditional:'有条件', allow:'明确允许',
  free:'无需等待', caution:'建议谨慎', conflict:'有冲突', unknown:'未识别'
}

export function policy(files, labels = []) {
  const rules = Object.fromEntries(Object.keys(actions).map(key=>[key,{status:'unknown',evidence:[]}]))
  for (const file of files) {
    if (!file.text || !['readme','guide','agents','pullTemplate','policy'].includes(file.type)) continue
    for (const passage of contextualPassages(file.text)) {
      const {line,end,quote}=passage
      for (const [key,rank] of leads(passage,file)) {
        const rule=rules[key]
        if (rule.evidence.length || (rule.lead?.rank??0)>=rank) continue
        rule.lead={rank,file:file.path,scope:file.scope,repo:file.repo,line,end,quote,url:sourceUrl(file,line,end)}
      }
      for (const [key,effect,condition,note,detail] of [...workflow(passage),...authorship(passage,file.type),...coding(passage),...usageLimits(passage)]) {
        const list = rules[key].evidence
        if (list.some(e=>e.file===file.path && e.repo===file.repo && e.end>=line && e.effect===effect && (e.condition||null)===(condition||null) &&
          (!note || e.note===note || (e.line===line && e.end===end && e.detail===detail)))) continue
        list.push({effect,condition,note,detail,file:file.path,scope:file.scope,repo:file.repo,line,end,quote,url:sourceUrl(file,line,end)})
      }
    }
  }
  for (const rule of Object.values(rules)) {
    if (rule.evidence.length) delete rule.lead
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
