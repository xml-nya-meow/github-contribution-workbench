import test from 'node:test'
import assert from 'node:assert/strict'
import {compareLive} from '../evaluation/incremental/live.mjs'

const urls=[4,5,6].map(n=>'https://github.com/example/package/issues/'+n)
function fixture(change) {
  let arm=0
  const host=async (fn,{model})=>{
    arm++
    const tokens={input_tokens:20,cached_input_tokens:0,output_tokens:10,reasoning_output_tokens:1}
    return fn({start:async()=>({ask:async prompt=>{
      const number=prompt.match(/Current issue {"number":(\d+)/)?.[1]
      const empty={fit:'unknown',ids:[],detail:''}
      const result=number?{number:Number(number),coding:empty,tests:empty,discussion:empty}:
        {snapshot:prompt.match(/Snapshot (\w+)\./)[1],findings:[
          {action:'tests',status:'require',rule:'执行测试',when:'',ids:[1],exceptions:[]}
        ]}
      return {model,requests:[tokens],tokens,result,lookups:0}
    }})})
  }
  const fetcher=async url=>{
    const path=new URL(url).pathname
    if (path==='/repos/example/package') return Response.json({full_name:'example/package',private:false,default_branch:'main'})
    if (path.endsWith('/.github/commits')) return new Response('',{status:404})
    if (path.endsWith('/commits')) return Response.json([{sha:'c'.repeat(40)}])
    if (path.includes('/git/trees/')) return Response.json({tree:[{type:'blob',path:'CONTRIBUTING.md'}]})
    if (path.endsWith('CONTRIBUTING.md')) return new Response(arm===2 && change==='version'?'New guidance':'Test first.')
    if (path.endsWith('/timeline')) return Response.json([])
    if (path.endsWith('/search/issues')) return change==='limit'?new Response('',{status:429}):Response.json({items:[]})
    if (path.includes('/issues/')) return Response.json({number:Number(path.split('/').pop()),title:'Never publish',
      state:change==='state'&&arm===2?'closed':'open',labels:[],assignees:[{login:'redacted-person'}]})
    throw Error('Unexpected request')
  }
  return {host,fetcher}
}
test('a live comparison requires matching sources and issue facts, rechecks work and reports no titles',async()=>{
  const out=await compareLive(urls,fixture())
  assert.equal(out.comparable,true)
  assert.equal(out.demand.reuses,2)
  assert.deepEqual(out.full.checks.map(c=>c.metrics.raw),[1,0,0])
  assert.deepEqual(out.demand.checks.map(c=>c.metrics.search),[1,1,1])
  assert.doesNotMatch(JSON.stringify(out),/Never publish|redacted-person|Test first/)
  for(const change of ['version','state','limit']) {
    const result=await compareLive(urls,fixture(change))
    assert.equal(result.comparable,false)
    assert.equal(result.demand?.costs,undefined)
  }
  await assert.rejects(compareLive([urls[0],urls[1],urls[0]],fixture()))
})
