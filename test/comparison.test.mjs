import assert from 'node:assert/strict'
import test from 'node:test'
import {comparison} from '../evaluation/comparison/prepare.mjs'
import {render} from '../evaluation/comparison/build.mjs'

test('compare the first visit, later pair and full run without double-counting',async()=>{
  const {projects,windows:w}=await comparison(false)
  assert.equal(projects.length,12)
  assert.equal(projects.filter(p=>p.cut).length,4)
  assert.deepEqual([w.cold.count,w.total.count,w.later.faster],[101,198,5])
  assert.deepEqual([w.total.full.strict,w.total.demand.strict],[131,143])
  assert.equal(w.later.full.uncached,17442)
  assert.equal(w.later.demand.firstRequest,undefined)
  assert.equal(w.total.demand.firstRequest,62824)
  assert.equal(w.total.demand.firstRequest+w.total.demand.furtherInput,w.cold.demand.input)
  for (const phase of Object.values(w)) for (const k of ['full','demand']) {
    assert.equal(phase[k].input-phase[k].cached,phase[k].uncached)
    assert.equal(phase[k].strict-phase[k].solo,phase.full.strict-phase.full.solo)
  }
  for (const p of projects) {
    for (const r of p.rows) {
      for (const id of [...r.required.map(x=>x.id),...r.full.ids,...r.demand.ids]) {
        assert.ok(p.places[id].url.startsWith('https://github.com/'+p.repo+'/blob/'))
        assert.match(p.places[id].url,/\/[a-f0-9]{40}\/.+#L\d+/)
      }
    }
    for (const k of ['full','demand']) {
      for (const field of ['input','uncached','requests','strict','exact','solo']) {
        assert.equal(p.windows.first[k][field]+p.windows.later[k][field],p.windows.total[k][field])
      }
    }
  }
})

test('offline report only interprets its scripts, even with markup in the data',async()=>{
  const data=[{note:'</script><script>untrusted()</script> {{js}} $&'}]
  const html=await render(data)
  const value=html.match(/<script type="application\/json" id="records">(.+?)<\/script>/s)[1]
  assert.deepEqual(JSON.parse(value),data)
  assert.ok(!value.includes('<'))
  assert.doesNotMatch(html,/innerHTML|src=|<script>untrusted/)
  assert.match(html,/default-src 'none'/)
})

test('the third group shows task-time coverage without combining different experiments',async()=>{
  const last=await comparison('followup')
  assert.equal(last.projects.length,3)
  assert.equal(last.followup,true)
  assert.equal(last.windows.total.count,36)
  const p=last.projects.find(s=>s.steps.some(t=>t.issueLookups))
  assert.ok(p)
  assert.equal(p.steps[0].issueLookups,1)
  const later=p.rows.find(r=>r.step===1 && r.key==='tests')
  const added=later.required.filter(r=>r.phase==='now')
  assert.equal(added.length,5)
  const policy=p.rows.find(r=>r.step===0 && r.key==='tests')
  assert.ok(added.every(a=>policy.required.some(r=>r.id===a.id && r.phase==='missing')))
  assert.equal(later.demand.strict,false)
  assert.equal(later.demand.grade,'supported')
})
