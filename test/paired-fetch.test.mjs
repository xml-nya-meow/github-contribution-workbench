import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtemp,readFile,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fetchInputs} from '../evaluation/incremental/fetch.mjs'
import {sha} from '../evaluation/incremental/source.mjs'
import {fixture,inputs} from '../evaluation/incremental/fixtures.mjs'
import {publicFacts} from '../extension/core/applicability.mjs'

function sample() {
  const file='.github/CONTRIBUTING.md'
  const issue={number:7,state:'open',labels:[],assigned:false}
  const row={repo:'org/my-tool',rev:'1'.repeat(40),branch:'main',files:[file],digests:{[file]:sha('guide')},issues:[issue]}
  issue.facts=sha(JSON.stringify(publicFacts(fixture(row,issue,'Build time'))))
  return row
}
function source(change) {
  return async (url,{redirect,credentials})=>{
    assert.equal(redirect,'error')
    assert.equal(credentials,'omit')
    if (change==='limit') return new Response('',{status:403})
    if (url==='https://api.github.com/repos/org/my-tool/issues/7') return Response.json({
      title:change==='title'?'New title':'Build time',number:7,pull_request:change==='pr'?{}:undefined,
      state:'closed',user:{login:'ignore'},body:'ignore'
    })
    assert.equal(url,'https://raw.githubusercontent.com/org/my-tool/'+'1'.repeat(40)+'/.github/CONTRIBUTING.md')
    return new Response(change==='file'?'changed':'guide')
  }
}
test('rehydrate only matching GitHub inputs and apply frozen metadata',async t=>{
  const tmp=await mkdtemp(join(tmpdir(),'guide-fetch-'))
  t.after(()=>rm(tmp,{recursive:true,force:true}))
  const row=sample(),root=join(tmp,'pinned')
  const restore=()=>fetchInputs(root,{rows:[row],fetcher:source()})
  assert.deepEqual(await restore(),{files:1,issues:1})
  const {snapshot,docs}=await inputs(root,row,0)
  assert.equal(snapshot.work.state,'open')
  assert.equal(docs[0].text,'guide')
  assert.equal(await readFile(join(root,row.repo,'titles.json'),'utf8'),'{"7":"Build time"}')
  await assert.rejects(restore(),{code:'EEXIST'})
  for (const [change,pattern] of [['title',/issue input/],['pr',/issue input/],['file',/document/],['limit',/HTTP 403/]]) {
    await assert.rejects(fetchInputs(join(tmp,change),{rows:[row],fetcher:source(change)}),pattern)
  }
  const invalid={...row,files:['../bad']}
  await assert.rejects(fetchInputs(join(tmp,'path'),{rows:[invalid],fetcher:source()}),/Invalid path/)
  await assert.rejects(fetchInputs('test/invalid',{rows:[]}),/outside/)
})
