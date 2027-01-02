import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {test} from 'node:test'
import {advise} from '../scripts/advice.mjs'
import {inspectIssues,issueTargets} from '../scripts/batch.mjs'

const url=n=>'https://github.com/example/history/issues/'+n
const targets=(...numbers)=>issueTargets(numbers.map(url))
function example() {
  const chats=[]
  let seen=0
  const fetcher=async address=>{
    const path=new URL(address).pathname
    if (path==='/repos/example/history') return Response.json({private:false,full_name:'example/history',default_branch:'main'})
    if (path.endsWith('/.github/commits')) return new Response('',{status:404})
    if (path.endsWith('/commits')) return Response.json([{sha:(seen===5?'b':'a').repeat(40)}])
    if (path.includes('/git/trees/')) return Response.json({tree:[{type:'blob',path:'CONTRIBUTING.md'}]})
    if (path.endsWith('CONTRIBUTING.md')) return new Response('Add tests.\n\nOther section.\n\nA distant paragraph.')
    if (path.endsWith('/timeline')) return Response.json([])
    if (path.endsWith('/search/issues')) return seen===6?new Response('',{status:429}):Response.json({items:[]})
    if (path.includes('/issues/')) {
      seen=Number(path.split('/').pop())
      if (seen===7) return new Response('',{status:404})
      return Response.json({number:seen,state:seen===2?'closed':'open',title:'Case '+seen,labels:[],assignees:[]})
    }
    throw Error('Unexpected request')
  }
  const server={start:async read=>{
    assert.ok(!read)
    const history=[]
    chats.push(history)
    return {ask:async prompt=>{
      history.push(prompt)
      const num=prompt.match(/Current issue {"number":(\d+)/)?.[1]
      if (!num) return {lookups:0,result:{snapshot:prompt.match(/Snapshot (\w+)\./)[1],findings:[
        {action:'tests',status:'require',rule:'添加测试',when:'',ids:[1],exceptions:[]}
      ]}}
      const n=Number(num),empty={fit:'unknown',ids:[],detail:''}
      return {result:{number:n===3?2:n,discussion:empty,coding:empty,
        tests:{fit:'applies',detail:'测试',ids:[n===4?100:1]}}}
    }}
  }}
  return {server,chats,options:{fetcher,mode:'full',inspect:advise,shareHistory:true}}
}
test('full history sends only a new question on an unchanged scan, with access to the whole reading',async()=>{
  const {server,chats,options}=example()
  const rows=await inspectIssues(server,targets(1,2,1),options)
  assert.deepEqual(chats.map(c=>c.length),[4])
  assert.match(chats[0][0],/A distant paragraph/)
  assert.match(chats[0][2],/Case 2/)
  assert.doesNotMatch(chats[0][2],/Case 1|A distant paragraph/)
  assert.equal(rows[1].policy.from,1)
  assert.deepEqual(rows[1].advice.available,[1,2,3])
  assert.deepEqual(rows.map(r=>r.decision.choice),['research','hold','research'])
  assert.doesNotMatch(JSON.stringify(rows),/"thread"|"ask":/)
  const isolated=example()
  const other=await inspectIssues(isolated.server,targets(1,2),{...isolated.options,shareHistory:false})
  assert.deepEqual(isolated.chats.map(c=>c.length),[1,1,1])
  assert.deepEqual(other[1].advice.available,[1,2])
})
test('a changed tip, missing work, failed search or invalid answer prevents carrying old task history forward',async()=>{
  for (const n of [3,4,5,6,7]) {
    const {server,chats,options}=example()
    const rows=await inspectIssues(server,targets(1,n,2),options)
    if (n===3) assert.equal(rows[1].advice.unavailable,true)
    if (n===4) assert.equal(rows[1].advice.report.rows[2].rejected,true)
    if (n===5 || n===6) assert.equal(rows[1].policy.reused,false)
    if (n===7) assert.equal(rows[1].policy.unavailable,true)
    assert.equal(rows[2].policy.reused,n===4)
    assert.equal(chats.at(-1).length,n===4?1:2)
    assert.match(chats.at(-1)[0],/A distant paragraph/)
  }
})
test('restart the questions after a rejected citation without another static rule judgment',async()=>{
  const {server,chats,options}=example()
  const rows=await inspectIssues(server,targets(1,4,2,1),options)
  assert.equal(rows[1].advice.report.rows[2].reason,'unavailable_id')
  assert.deepEqual(chats.map(c=>c.length),[3,2])
  assert.equal(rows[2].policy.from,1)
  assert.equal(rows[2].policy.restarted,true)
  assert.equal(rows[2].policy.cost,null)
  assert.match(chats[1][0],/Case 2/)
  assert.match(chats[1][0],/A distant paragraph/)
  assert.doesNotMatch(chats[1][0],/Case 4|Case 1|添加测试|Snapshot /)
  assert.doesNotMatch(chats[1][1],/A distant paragraph|Case 4/)
  assert.equal(rows[3].policy.restarted,undefined)
})
test('the CLI requires an explicit reading mode and questions for sharing',async()=>{
  for (const args of [['--full'],['--demand'],['--advise']]) {
    const cli=spawnSync(process.execPath,['scripts/issues.mjs','--codex','--share-history',...args,url(2)],{encoding:'utf8'})
    assert.equal(cli.status,1)
    assert.match(cli.stderr,/Check arguments/)
  }
  await assert.rejects(inspectIssues(null,[],{shareHistory:true}),/questions/)
})
