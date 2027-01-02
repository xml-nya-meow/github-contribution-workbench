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
