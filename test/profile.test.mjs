import test from 'node:test'
import assert from 'node:assert/strict'
import {publicClient} from '../extension/core/client.mjs'
import {getProfile,links} from '../extension/core/profile.mjs'

const sha='a'.repeat(40)
const org='b'.repeat(40)
const mock = (cache, truncated=false) => publicClient({cache,fetcher:async(url,opts)=>{
  assert.equal(opts.credentials,'omit')
  assert.equal(opts.method,'GET')
  assert.equal(opts.redirect,'error')
  if (url.includes('commits?')) return Response.json([{sha:url.includes('/.github/') ? org : sha}])
  if (url.endsWith('trees/'+sha)) return Response.json({truncated,tree:[{type:'blob',path:'AGENTS.md'}]})
  if (url.endsWith('trees/'+org)) return Response.json({tree:[{type:'blob',path:'CONTRIBUTING.md'}]})
  if (url.includes('raw.githubusercontent.com/')) return new Response('Read the guide')
  throw new Error('unexpected request')
}})
test('only committed trees and files can hit the shared cache',async()=>{
  const cache = new Map()
  for (let i=0;i<2;i++) {
    const c=mock(cache)
    const result=await getProfile(c,'team/repo','')
    assert.equal(result.files[1].rev,org)
    assert.equal(result.files[1].inherited,true)
    assert.equal(c.metrics.api,i ? 2 : 4)
    assert.equal(c.metrics.raw,i ? 0 : 2)
    assert.equal(c.metrics.reused,i ? 4 : 0)
  }
})
test('truncated local trees retain positive evidence but block inheritance',async()=>{
  const c=mock(new Map(),true)
  const profile=await getProfile(c,'team/repo','')
  assert.equal(profile.files.length,1)
  assert.match(c.gaps[0],/截断/)
})
test('restrict policy expansion to specific relative file names',()=>{
  const file={repo:'a/b',path:'AGENTS.md',text:'[ok](docs/contributing.rst#ai) [no](https://unknown.invalid/AI.md) [skip](../AI-policy.md) [no](other.txt)'}
  assert.deepEqual(links(file),['docs/contributing.rst'])
  assert.deepEqual(links({...file,text:'[Source](doc/development/contribute.md)'}),['doc/development/contribute.md'])
  assert.deepEqual(links({...file,repo:'llvm/llvm-project',text:'https://llvm.org/docs/Contributing.html'}),['llvm/docs/Contributing.md'])
})
test('preserve a clear reason for limits, large documents and cancellation',async()=>{
  const c=publicClient({fetcher:async()=>new Response('',{status:403,headers:{'x-ratelimit-remaining':'0'}})})
  await c.check('A',()=>c.read('repos/a/b'))
  await c.check('B',()=>c.read('repos/a/b'))
  assert.match(c.gaps[0],/403/)
  assert.match(c.gaps[1],/额度/)
  assert.equal(c.metrics.api,1)
  const big=publicClient({fetcher:async()=>new Response('x'.repeat(270000))})
  await assert.rejects(()=>big.read('file',{file:true}),/上限/)
  const signal=AbortSignal.abort()
  const stop=publicClient({signal})
  await assert.rejects(()=>stop.check('X',()=>stop.read('repos/a/b')), {name:'AbortError'})
})
