import {readFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {publicFacts} from '../../extension/core/applicability.mjs'
import {parseTarget} from '../../extension/core/target.mjs'
import {sources,sha} from './source.mjs'

// Immutable paired input. Profile verification covers the named files only.
// The public search sample did not check live timelines or related PRs.
export function fixture(row,issue,title) {
  const target=parseTarget('https://github.com/'+row.repo+'/issues/'+issue.number)
  if (!target || typeof title!=='string' || !title.trim()) throw Error('Missing public case')
  const {number,labels,state,assigned}=issue
  const missing=[]
  if (labels==null) missing.push('labels')
  if (assigned==null) missing.push('assignees')
  const work={kind:'issue',number,title,labels:labels??[],assignees:assigned?[true]:[],state,
    missing,locked:null,claims:[],related:[]}
  return {target,scope:'',project:{branch:row.branch,archived:null},work,
    profile:{rev:row.rev,complete:true,verified:true},gaps:['timeline','related work']}
}

export async function inputs(root,row,index) {
  const docs=await sources(root,row)
  const titles=JSON.parse(await readFile(resolve(root,row.repo,'titles.json'),'utf8'))
  const issue=row.issues[index]
  const snapshot=fixture(row,issue,titles[issue.number])
  if (sha(JSON.stringify(publicFacts(snapshot)))!==issue.facts) throw Error('Changed issue facts')
  return {snapshot,docs}
}
