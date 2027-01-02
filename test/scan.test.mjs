import test from 'node:test'
import assert from 'node:assert/strict'
import {scan} from '../extension/core/scan.mjs'
import {changes} from '../extension/core/decision.mjs'

const sha='b'.repeat(40)
const url='https://github.com/a/b/issues/4'
const meta={full_name:'a/b',private:false,default_branch:'main'}
const item={number:4,title:'A test',state:'open',labels:[],assignees:[]}
test('missing assignment and label fields do not imply confirmed removals',async()=>{
  const base=server()
  const check=fields=>scan(url,{fetcher:(path,opts)=>path.endsWith('/issues/4')?Response.json({...item,...fields}):base(path,opts)})
  const a=await check({assignees:[{login:'dev'}],labels:['good first issue']})
  const b=await check({assignees:null,labels:undefined})
  assert.equal(b.rules.label.applies,null)
  for (const key of ['标签','分配']) assert.equal(changes(a,b).find(d=>d.key===key).unverified,true)
})
test('unavailable PR details do not turn closing evidence into a mere mention',async()=>{
  const base=server()
  const s=await scan(url,{fetcher:async(path,opts)=>{
    if (path.includes('/pulls/7')) return new Response('',{status:429})
    if (path.includes('/search/')) return Response.json({items:[{number:7,pull_request:{},state:'open',body:'Fixes #4'}]})
    return base(path,opts)
  }})
  assert.equal(s.work.related[0].relation,'unverified')
  assert.match(s.gaps[0],/#7.*429/)
})
function server({limited=false,hidden=false,page=0}={}) {
  return async (path,opts)=>{
    const p=new URL(path).pathname
    assert.equal(opts.method,'GET')
    if (p==='/repos/a/b') return Response.json({...meta,private:hidden})
    if (p.endsWith('/issues/4')) return Response.json({...item,state:page ? 'closed' : 'open'})
    if (p.endsWith('/timeline')) return Response.json([])
    if (p==='/search/issues') return limited ? new Response('',{status:429}) : Response.json({items:[{number:7,pull_request:{},state:'open'}]})
    if (p.endsWith('/pulls/7')) return Response.json({...item,number:7,base:{ref:'main'},body:'Closes #4',state:page?'closed':'open',merged:!!page})
    if (p==='/repos/a/.github/commits') return new Response('',{status:404})
    if (p.endsWith('/commits')) return Response.json([{sha}])
    if (p.includes('/git/trees/')) return Response.json({tree:[{path:'AGENTS.md',type:'blob'}]})
    if (p.endsWith('AGENTS.md')) return new Response('Agents must not post comments.')
    throw new Error('Unexpected '+path)
  }
}
test('fresh work and PR details on every scan, immutable files reused',async()=>{
  const cache=new Map()
  for (const page of [0,1]) {
    const s=await scan(url,{cache,fetcher:server({page})})
    assert.deepEqual(s.gaps,[])
    assert.equal(s.rules.posting.status,'forbid')
    assert.equal(s.work.related[0].state,page ? 'merged':'open')
    assert.equal(s.work.state,page ? 'closed':'open')
    assert.equal(s.metrics.raw,page ? 0 : 1)
    assert.equal(s.metrics.search,1)
    assert.equal(s.profile.files[0].text,undefined)
  }
})
test('optional semantic input only exposes pinned public files',async()=>{
  let docs
  const snapshot=await scan(url,{fetcher:server(),onSources:files=>{docs=files}})
  assert.equal(docs[0].text,'Agents must not post comments.')
  assert.equal(docs[0].rev,sha)
  assert.equal(snapshot.profile.files[0].text,undefined)
  assert.doesNotMatch(JSON.stringify(docs),/A test|Closes #4/)
})
test('limited search preserves positive evidence and exposes the missing check',async()=>{
  const s=await scan(url,{fetcher:server({limited:true})})
  assert.equal(s.profile.verified,true)
  assert.equal(s.work.state,'open')
  assert.equal(s.rules.posting.status,'forbid')
  assert.match(s.gaps[0],/PR 正文检索.*429/)
})
test('complete local trees cannot certify a failed guide or default policy read',async()=>{
  const base=server()
  for (const part of ['AGENTS.md','/.github/commits']) {
    const s=await scan(url,{fetcher:(path,opts)=>path.includes(part)?new Response('',{status:429}):base(path,opts)})
    assert.equal(s.profile.complete,true)
    assert.equal(s.profile.verified,false)
    assert.match(s.gaps[0],/429/)
  }
})
test('reject unsupported or non-public targets before further access',async()=>{
  await assert.rejects(()=>scan('https://other.invalid/a/b'),/GitHub/)
  await assert.rejects(()=>scan(url,{fetcher:server({hidden:true})}),/公开仓库/)
  const s=await scan('https://github.com/a/b/pull/7',{fetcher:server()})
  assert.equal(s.work.kind,'pull')
  assert.equal(s.metrics.search,0)
  assert.equal(s.work.related.length,0)
})
