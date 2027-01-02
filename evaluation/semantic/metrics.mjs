import {summary,totals} from './score.mjs'

export function reviewed(samples,arm) {
  const base=summary(samples,arm)
  const values=samples.map(s=>s[arm])
  const rows=values.flatMap(t=>t.rows)
  const count=f=>rows.filter(f).length
  const strict=count(r=>r.anchored && r.grade==='supported')
  const reference=r=>r.want!=='unknown'
  const mismatched=r=>reference(r) && r.status!==r.want
  const grades={}
  for (const g of ['supported','partial','contradicted','unclear']) {
    grades[g]={all:count(r=>r.grade===g),anchored:count(r=>r.anchored && r.grade===g)}
  }
  const {input_tokens:input,output_tokens:output}=base.tokens
  return {...base,grades,strict,
    validRows:count(r=>r.status!=='unknown'),
    correctWithSupport:count(r=>reference(r) && r.status===r.want && r.grade==='supported'),
    errors:{
      primaryMissing:count(r=>mismatched(r) && !r.selected),
      presentButAbstained:count(r=>mismatched(r) && r.selected && r.raw==='unknown'),
      presentButWrongStatus:count(r=>mismatched(r) && r.selected && r.raw!=='unknown' && r.raw!==r.want),
      presentButLostToVerification:count(r=>mismatched(r) && r.selected && r.raw===r.want)
    },
    strictBans:count(r=>r.want==='forbid' && r.anchored && r.grade==='supported'),
    strictConsultation:count(r=>r.action==='discussion' && r.anchored && r.grade==='supported'),
    strictScoped:count(r=>r.want==='conditional' && r.anchored && r.grade==='supported'),
    eligibility:totals(rows.filter(r=>r.action==='access')),
    perSupportedAnchor:strict && input!==null?{
      input:input/strict,output:output/strict,all:(input+output)/strict,ms:base.ms/strict
    }:null
  }
}
export function compare(samples) {
  const pairs=samples.map(s=>{
    const full=reviewed([s],'full'),compact=reviewed([s],'compact')
    return {repo:s.repo,fullFirst:s.fullFirst,
      cut:s.compact.coverage[0]<s.compact.coverage[1],
      input:full.tokens.input_tokens===null || compact.tokens.input_tokens===null?null:
        compact.tokens.input_tokens-full.tokens.input_tokens,
      ms:compact.ms-full.ms,verified:compact.verified.exact-full.verified.exact,
      anchored:compact.anchored-full.anchored,strict:compact.strict-full.strict}
  })
  return {full:reviewed(samples,'full'),compact:reviewed(samples,'compact'),pairs}
}
