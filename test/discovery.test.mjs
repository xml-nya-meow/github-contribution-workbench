import assert from 'node:assert/strict'
import test from 'node:test'
import {compareDiscovery} from '../evaluation/incremental/discovery.mjs'
import {sha} from '../evaluation/incremental/source.mjs'
import record from '../evaluation/followup/discovery.json' with {type:'json'}
import roster from '../evaluation/followup/roster.json' with {type:'json'}

test('live file counts and the unchecked external route stay distinct from the fixed experiment',()=>{
  const spec=roster.find(s=>s.repo===record.repo)
  const list=record.samples
  assert.deepEqual(list.map(s=>s.number),[0,2,0].map(i=>spec.issues[i].number))
  assert.deepEqual(list.map(s=>s.requests.api),[12,6,6])
  assert.deepEqual(list.map(s=>s.requests.raw),[5,0,0])
  for (const row of list) {
    assert.ok(row.taskChecked && row.rev===spec.rev && row.samePin)
    assert.equal(row.requests.search,1)
    assert.equal(row.changed.length+row.missing.length,0)
    assert.deepEqual(row.extra.map(f=>f.path),['AI_POLICY.md','README.md'])
    assert.ok(row.extra.every(f=>f.repo===spec.repo && f.rev===spec.rev && !spec.files.includes(f.path)))
    assert.equal(row.verified,false)
    assert.equal(row.external.length,1)
    assert.equal(row.gaps,1)
  }
})

test('a linked policy can reach the real prompt while a separate external route still blocks reuse',async()=>{
  const first='1'.repeat(40),second='2'.repeat(40)
  const repo='example/sample'
  const guide='Read the [AI policy](AI_POLICY.md).\n\n[Contribution guide](https://example.org/contributing)'
  const changed='A different policy after a branch update.'
  let count=0
  const fetcher=async url=>{
    const u=new URL(url)
    const p=u.pathname
    if (u.hostname==='raw.githubusercontent.com') {
      if (p.endsWith('/CONTRIBUTING.md')) return new Response(count===3?changed:guide)
      if (p.endsWith('/AI_POLICY.md')) return new Response('Do not publish the raw file in the results.')
    }
    assert.equal(u.hostname,'api.github.com')
    if (p==='/repos/'+repo) {
      count++
      return Response.json({full_name:repo,private:false,default_branch:'main'})
    }
    if (p.endsWith('/.github/commits')) return new Response(null,{status:404})
    if (p.endsWith('/commits')) return Response.json([{sha:count===3?second:first}])
    if (p.includes('/git/trees/')) return Response.json({tree:[{type:'blob',path:'CONTRIBUTING.md'},
      {type:'blob',path:'AI_POLICY.md'}]})
    if (p.endsWith('/timeline')) return Response.json([])
    if (p.endsWith('/search/issues')) return Response.json({items:[]})
    if (p.includes('/issues/')) return Response.json({number:Number(p.split('/').pop()),
      state:'open',title:'Synthetic case title',labels:[],assignees:[]})
    throw Error('Unexpected path')
  }
  const spec={repo,rev:first,files:['CONTRIBUTING.md'],digests:{'CONTRIBUTING.md':sha(guide)},
    issues:[{number:1},{number:2},{number:3}]}
  const {samples}=await compareDiscovery(spec,{fetcher})
  assert.deepEqual(samples.map(s=>s.number),[1,3,1])
  assert.deepEqual(samples.map(s=>s.samePin),[true,true,false])
  assert.deepEqual(samples.map(s=>s.requests.raw),[2,0,2])
  assert.deepEqual(samples.map(s=>s.changed),[[],[],['CONTRIBUTING.md']])
  assert.deepEqual(samples[0].extra,[{repo,path:'AI_POLICY.md',rev:first}])
  assert.equal(samples[1].verified,false)
  assert.equal(samples[1].external[0].host,'example.org')
  assert.doesNotMatch(JSON.stringify(samples),/Synthetic case title|Do not publish|different policy/)
})
