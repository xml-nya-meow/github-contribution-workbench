import assert from 'node:assert/strict'
import test from 'node:test'
import {inspectIssues,issueTargets} from '../scripts/batch.mjs'

const base='https://github.com/scope/guide'
const issue=n=>base+'/issues/'+n

test('reject cross-repository, PR, ambiguous input and invalid scope before dispatch',()=>{
  for (const list of [[],[base],[issue(1),base+'/pull/4'],['bad'],[issue(1),issue(2).replace('guide','book')]]) {
    assert.throws(()=>issueTargets(list))
  }
  assert.throws(()=>issueTargets([issue(2)],'../outside'))
})
test('failed metadata checks do not fabricate a work state or send sources',async()=>{
  const rows=await inspectIssues(null,issueTargets([issue(1),issue(2)]),{fetcher:async()=>{throw Error('offline')}})
  for (const row of rows) {
    assert.equal(row.policy.unavailable,true)
    assert.equal(row.decision,undefined)
  }
  await assert.rejects(inspectIssues(null,issueTargets([issue(2)]),{signal:AbortSignal.abort()}))
})
test('fresh issue checks and live pins in a shared batch, including a failed issue and changed policy',async()=>{
  let revision='a',reads=0,model=0,raw=0
  const fetcher=async url=>{
    const path=new URL(url).pathname
    if (path==='/repos/scope/guide') return Response.json({private:false,full_name:'scope/guide',default_branch:'main'})
    if (path.endsWith('/timeline')) return Response.json([])
    if (path.endsWith('/search/issues')) return Response.json({items:[]})
    if (path.includes('/issues/')) {
      const n=Number(path.split('/').pop())
      reads++
      if (n===3) return new Response('',{status:429})
      if (n===4) revision='b'
      return Response.json({number:n,title:'Do not send this',body:'Or this',state:n===2?'closed':'open',
        assignees:reads===3?[{login:'a'}]:[],labels:['help wanted']})
    }
    if (path.endsWith('/.github/commits')) return new Response('',{status:404})
    if (path.endsWith('/commits')) return Response.json([{sha:revision.repeat(40)}])
    if (path.includes('/git/trees/')) return Response.json({tree:[{path:'CONTRIBUTING.md',type:'blob'}]})
    if (path.endsWith('CONTRIBUTING.md')) {raw++;return new Response('Contributors must add tests.')}
    throw Error('Unexpected path')
  }
  const server={start:async()=>({ask:async text=>{
    model++
    assert.doesNotMatch(text,/Do not send this|Or this/)
    return {lookups:0,result:{snapshot:text.match(/Snapshot (\w+)\./)[1],findings:[
      {action:'tests',rule:'测试',status:'require',when:'',ids:[1],exceptions:[]}
    ]}}
  }})}
  const list=await inspectIssues(server,issueTargets([1,2,1,3,4].map(issue)),{fetcher,mode:'demand'})
  assert.deepEqual([reads,raw,model],[5,2,2])
  assert.deepEqual(list.map(s=>s.policy.reused),[false,true,true,undefined,false])
  assert.deepEqual(list.slice(0,3).map(s=>s.decision.choice),['start','hold','ask'])
  assert.equal(list[1].policy.from,1)
  assert.equal(list[1].policy.report,undefined)
  assert.equal(list[1].policy.snapshot,list[0].policy.snapshot)
  assert.equal(list[3].policy.unavailable,true)
  assert.notEqual(list[0].policy.snapshot,list[4].policy.snapshot)
  assert.equal(list[2].metrics.search,1)
  const seen=[]
  const interrupted=await inspectIssues(server,issueTargets([1,2,1].map(issue)),{fetcher,inspect:async (host,s)=>{
    seen.push(s.target.number)
    if (s.target.number===2) throw Error('Untrusted diagnostic')
    return {number:s.target.number}
  }})
  assert.deepEqual(seen,[1,2,1])
  assert.equal(interrupted[0].policy.report.accepted.length,1)
  assert.equal(interrupted[1].policy.from,1)
  assert.equal(interrupted[1].decision.choice,'hold')
  assert.equal(interrupted[1].advice.usageIncomplete,true)
  assert.equal(interrupted[1].advice.unavailable,true)
  assert.doesNotMatch(JSON.stringify(interrupted),/Untrusted diagnostic/)
  assert.equal(interrupted[2].advice.number,1)
  const broken={start:async()=>{throw Error('Session unavailable')}}
  const [row]=await inspectIssues(broken,issueTargets([issue(2)]),{fetcher})
  assert.equal(row.policy.unavailable,true)
  assert.equal(row.decision.choice,'hold')
  assert.ok(row.gaps.length)
})
