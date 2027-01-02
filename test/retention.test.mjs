import test from 'node:test'
import assert from 'node:assert/strict'
import {comparison} from '../evaluation/comparison/prepare.mjs'
import {retainedResults,jointCounts} from '../evaluation/comparison/retention.mjs'

const good={value:'require',strict:true}
const partial={value:'require',strict:false}
const unknown={value:'unknown',strict:false}
const metrics={
  full:{ms:1001.5,input:10,uncached:5,strict:1},
  demand:{ms:1001.4,input:9,uncached:4,strict:1,additional:0},
  count:2
}
const row=(key,full,demand,want='require')=>({step:0,key,full,demand,want})

test('a gain on another requirement cannot substitute for a lost category, condition or abstention',()=>{
  const shifted=[row('review',good,partial),row('assignment',partial,good),
    row('coding',partial,unknown),row('prose',unknown,partial,'unknown')]
  const result=retainedResults(shifted,{...metrics,count:3})
  assert.equal(result.saved,true)
  assert.equal(result.retained,false)
  assert.deepEqual(result.losses.map(x=>[x.key,x.loss]),
    [['review','support'],['coding','category'],['prose','newJudgment']])
  assert.equal(result.complete,false)
})

test('both costs must fall in the same pair, even when displayed seconds tie',()=>{
  const rows=[row('tests',good,good),row('review',partial,partial)]
  const inspect=changes=>retainedResults(rows,{...metrics,demand:{...metrics.demand,...changes}})
  const sameInput=inspect({input:10}),sameTime=inspect({ms:1001.5}),sameCache=inspect({uncached:5})
  assert.equal(sameInput.saved,false)
  assert.equal(sameTime.saved,false)
  assert.equal(sameCache.saved,true)
  assert.equal(sameCache.retained,true)
  const noBaseline=retainedResults([row('tests',unknown,unknown,'unknown')],
    {...metrics,count:0,full:{...metrics.full,strict:0},demand:{...metrics.demand,strict:0}})
  assert.equal(noBaseline.retained,false)
  assert.equal(noBaseline.complete,false)
  assert.deepEqual(jointCounts([sameInput,sameTime,sameCache,noBaseline,inspect({})]),
    {projects:5,saved:3,retained:2,uncached:1,complete:0})
})

test('an extra judgment can coexist with preserved results without satisfying the full reference',()=>{
  const report=retainedResults([row('tests',good,good),row('access',partial,partial,'unknown')],
    {...metrics,count:1,demand:{...metrics.demand,additional:1}})
  assert.equal(report.retained,true)
  assert.equal(report.complete,false)
})

test('measure each study and window separately, including the full-opening fallback',async()=>{
  const primary=await comparison(false)
  const long=await comparison(true)
  const final=await comparison('followup')
  for (const s of [primary,long,final]) {
    assert.equal(s.windows.cold.joint.saved,0)
    assert.equal(s.windows.later.joint.uncached,0)
    for (const p of s.projects) {
      const w=p.windows
      assert.deepEqual(w.total.retention.losses,[...w.first.retention.losses,...w.later.retention.losses])
      assert.ok(w.total.full.solo<=w.total.retention.losses.length)
      if (p.cut) assert.ok(!w.total.retention.saved || !w.total.retention.retained)
    }
  }
  const counts=s=>Object.values(s.windows).map(({joint:j})=>[j.saved,j.retained,j.uncached,j.complete])
  const none=[0,0,0,0]
  assert.deepEqual(counts(primary),[none,[3,1,1,1],[5,3,0,0],[5,1,1,1]])
  assert.deepEqual(counts(long),[none,none,[2,1,0,0],none])
  assert.deepEqual(counts(final),[none,none,[1,0,0,0],none])
})
