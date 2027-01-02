import test from 'node:test'
import assert from 'node:assert/strict'
import {scan} from '../extension/core/scan.mjs'
import {changes,brief} from '../extension/core/decision.mjs'

const main='a'.repeat(40), release='b'.repeat(40)
const target='https://github.com/team/project/pull/42'
const item={number:42,state:'open',assignees:[],labels:[],updated_at:'2027-01-01T00:00:00Z'}
function check(ref,sha,fail=false) {
  const fetcher=async url=>{
    const path=new URL(url).pathname
    if (path==='/repos/team/project') return Response.json({full_name:'team/project',private:false,default_branch:'main'})
    if (path.endsWith('/pulls/42')) return Response.json({...item,base:{ref,sha}})
    if (path.endsWith('/timeline')) return Response.json([])
    if (path.includes('/.github/commits')) return new Response('',{status:404})
    if (path.endsWith('/commits')) return Response.json([{sha:main}])
    if (path.includes('/git/trees/')) return fail ? new Response('',{status:429}) : Response.json({tree:[{type:'blob',path:'CONTRIBUTING.md'}]})
    if (path.endsWith('CONTRIBUTING.md')) return new Response(path.includes(release)?'AI-generated code is prohibited.':'AI-assisted code is allowed.')
    throw Error(path)
  }
  return scan(target,{fetcher})
}
test('PR policy uses the target SHA even on a different release branch',async()=>{
  const a=await check('main',main),b=await check('release/1',release)
  assert.equal(a.rules.coding.status,'allow')
  assert.equal(b.rules.coding.status,'forbid')
  assert.equal(b.profile.rev,release)
  assert.ok(b.rules.coding.evidence[0].url.includes('/'+release+'/'))
  assert.match(brief(b),/release\/1/)
  const diff=changes(a,b)
  assert.ok(diff.some(d=>d.key==='PR 目标提交'))
  assert.ok(changes(a,await check('another',main)).some(d=>d.key==='PR 目标分支'))
})
test('unreadable PR policy does not fall back to a permissive main branch',async()=>{
  for (const next of [await check('release/1',release,true),await check('release/1',null)]) {
    assert.equal(next.rules.coding.status,'unknown')
    assert.ok(next.gaps.length)
    assert.notEqual(next.profile.rev,main)
    assert.match(brief(next),/规则待核/)
  }
  const diff=changes(await check('main',main),await check('release/1',release,true))
  assert.equal(diff.find(d=>d.key==='PR 目标分支').unverified,false)
})
