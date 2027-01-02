import test from 'node:test'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'

const cli=fileURLToPath(new URL('../scripts/semantic.mjs',import.meta.url))
const preload=new URL('fixtures/manual-sources.mjs',import.meta.url).href
function run(replies,suffix='') {
  const args=['--import',preload,cli,'https://github.com/demo/project','--demand']
  if (replies) args.push('--verify')
  return spawnSync(process.execPath,args,{encoding:'utf8',windowsHide:true,timeout:10000,
    input:replies?JSON.stringify(replies):undefined,env:{...process.env,WORKBENCH_TEST_SUFFIX:suffix}})
}
test('manual CLI prints only the new evidence, rejects unseen or changed paragraphs and closes a valid transcript',()=>{
  const preview=run()
  assert.equal(preview.status,0,preview.stderr)
  const snapshot=preview.stdout.match(/Snapshot (\w+)\./)[1]
  assert.doesNotMatch(preview.stdout,/Norwegian|Proof is optional/)
  const request={snapshot,sections:[1],paragraphs:[]}
  const answer={snapshot,findings:[{action:'access',status:'conditional',rule:'Language gate',
    when:'before entry',ids:[2],exceptions:[{text:'No certificate required',ids:[3]}]}]}
  const ask=run(request)
  assert.equal(ask.status,0,ask.stderr)
  const {step,nextPrompt}=JSON.parse(ask.stdout)
  assert.deepEqual(step.added,[2,3])
  assert.match(nextPrompt,/Norwegian/)
  assert.doesNotMatch(nextPrompt,/farm|History|# Audience/)
  assert.equal(JSON.parse(run(answer).stdout).rejected[0].reason,'unmatched')
  const final=run([request,answer])
  assert.equal(final.status,0,final.stderr)
  const result=JSON.parse(final.stdout)
  assert.equal(result.accepted[0].evidence.length,2)
  assert.ok(result.accepted[0].evidence[1].url.endsWith('#L5'))
  assert.notEqual(result.snapshot,snapshot)
  for (const invalid of [run([answer,request]),run([request,answer],'Changed omitted text.'),
    run({...request,snapshot:'stale'}),run({...request,path:'new.md'}),run(Array(5).fill(request))]) {
    assert.equal(invalid.status,1)
    assert.equal(invalid.stdout,'')
  }
})
