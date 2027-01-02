import test from 'node:test'
import assert from 'node:assert/strict'
import {publicClient} from '../extension/core/client.mjs'
import {getProfile,links} from '../extension/core/profile.mjs'
import {references} from '../extension/core/documents.mjs'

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
  assert.deepEqual(links({...file,text:'[Policy](docs/AI_USAGE_POLICY.md) [Guide](llm-use-guidelines.rst) [Skip](ai-usage-examples.md)'}),['docs/AI_USAGE_POLICY.md','llm-use-guidelines.rst'])
  assert.deepEqual(links({...file,repo:'example/library',text:'https://example.org/docs/Contributing.html'}),['example/docs/Contributing.md'])
})
test('resolve visible local routes and report public external entry points without following them',()=>{
  const file={repo:'team/repo',path:'.github/CONTRIBUTING.md',text:[
    '[Rules](https://github.com/team/repo/blob/master/doc/AI_POLICY.md)',
    'Read `docs/devel/llm-usage.rst`',
    '[Contributing guide](https://docs.example.org/index.html)',
    '<!-- [hidden](https://hidden.invalid/contributing.html) -->',
    '~~~','[example](../AI.md)','~~~',
    '[Cross](https://github.com/other/other/blob/main/doc/AI_POLICY.md)',
    '[escape](../../contributing.md)'
  ].join('\n')}
  assert.deepEqual(links(file),['doc/AI_POLICY.md','docs/devel/llm-usage.rst'])
  assert.deepEqual(references(file).outside,[{host:'docs.example.org',line:3},{host:'github.com',line:8}])
  const rst={...file,path:'docs/development/index.rst',text:'.. toctree::\n\n    submitting-patches\n    releases'}
  assert.deepEqual(links(rst),['docs/development/submitting-patches.rst'])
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
test('published routes locate pinned local sources without reading the website',async()=>{
  const cache=new Map()
  const page='[Contribution guide](https://docs.widget.example/latest/contribute/contributing.html)'
  const hidden='doc/contribute/contributing.md'
  const other='doc/contribute/ai-policy.md'
  const blob=path=>({type:'blob',path})
  const tree=(path,sha)=>({type:'tree',path,sha})
  const section='c'.repeat(40)
  const fetcher=async url=>{
    if (url.includes('/.github/commits?')) return new Response('',{status:404})
    if (url.endsWith('trees/'+sha)) return Response.json({tree:[tree('doc',org),blob('CONTRIBUTING.md')]})
    if (url.endsWith('trees/'+org)) return Response.json({tree:[tree('contribute',section)]})
    if (url.endsWith('trees/'+section)) return Response.json({tree:[blob('contributing.md'),blob('ai-policy.md')]})
    if (url.endsWith(sha+'/CONTRIBUTING.md')) return new Response(page)
    if (url.endsWith(sha+'/'+hidden)) return new Response('[Policy](ai-policy.md)')
    if (url.endsWith(sha+'/'+other)) return new Response('AI-assisted code is prohibited.')
    throw Error('unplanned request')
  }
  for (const pass of [0,1]) {
    const c=publicClient({cache,fetcher})
    const profile=await getProfile(c,'group/widget','',sha)
    assert.deepEqual(profile.files.map(f=>f.path),['CONTRIBUTING.md',hidden,other])
    assert.equal(c.metrics.api,pass?1:4)
    assert.equal(c.metrics.raw,pass?0:3)
    assert.equal(c.gaps.length,1)
    assert.match(c.gaps[0],/未读取站外/)
  }
  const file={type:'guide',repo:'group/widget',path:'CONTRIBUTING.md',text:page}
  assert.deepEqual(links({...file,text:page.replace('widget','unknown')},[hidden]),[])
  assert.deepEqual(links(file,['examples/'+hidden,other]),[])
  const badge='[![Contributing](https://images.example/badge.svg)](https://widget.org/devel/index.html)'
  assert.deepEqual(references({...file,text:badge}).outside,[{host:'widget.org',line:1}])
})
