import test from 'node:test'
import assert from 'node:assert/strict'
import {accounts,groupCosts,pairedCosts,openingCosts} from '../evaluation/incremental/costs.mjs'
import {batchUsage,usage} from '../scripts/usage.mjs'
const cost=(a,b,c,d)=>{
  const tokens={input_tokens:a,cached_input_tokens:b,output_tokens:c,reasoning_output_tokens:d}
  return {tokens,model:'m',requests:[{...tokens}]}
}
function example() {
  const first=cost(130,20,40,10)
  first.lookups=1
  first.requests=[cost(30,0,10,5).tokens,cost(100,20,30,5).tokens]
  return {model:'m',policy:{cost:first},coldMs:50,firstMs:60,totalMs:103,
    issues:[{durationMs:10,cost:cost(20,0,10,0)},{durationMs:20,cost:cost(40,20,10,5)},
      {durationMs:20,reread:{cost:cost(60,10,15,0)},cost:cost(30,10,10,0)}]}
}
test('show first input separately from repeated input without inferring request latency',()=>{
  const a=example().policy.cost
  const b=cost(50,0,3,1)
  const {first,later}=openingCosts([a,b])
  assert.deepEqual([first.requests,first.uncached,first.tokens.input_tokens],[2,80,80])
  assert.deepEqual([later.requests,later.uncached,later.tokens.input_tokens],[1,80,100])
  assert.equal(first.ms,undefined)
  assert.throws(()=>openingCosts([]))
  a.tokens.input_tokens++
  assert.throws(()=>openingCosts([a]),/Inconsistent/)
})
test('costs include local deltas, fresh readings, cached subsets and exit without double-counting',()=>{
  const parts=accounts(example())
  assert.equal(parts.cold.peak,100)
  assert.equal(parts.cold.lookups,1)
  assert.equal(parts.first.tokens.input_tokens,150)
  assert.equal(parts.later.tokens.input_tokens,130)
  assert.equal(parts.total.requests,6)
  assert.equal(parts.total.uncached,220)
  assert.equal(parts.total.tokens.output_tokens,85)
  assert.equal(parts.total.ms,103)
  assert.equal(groupCosts([parts.total,parts.total],2).cost.all,365)
  assert.deepEqual(pairedCosts([[parts.cold,parts.total],[parts.cold,parts.cold]]).ms,
    {lower:0,equal:1,higher:1,medianDelta:26.5})
})
test('usage changes, negative subsets and failed cases cannot produce fictitious savings',()=>{
  const sample=example()
  sample.issues[0].cost.tokens.input_tokens++
  assert.throws(()=>accounts(sample),/usage total/)
  sample.issues[0].cost=cost(10,15,6,0)
  assert.throws(()=>accounts(sample),/subsets/)
  assert.throws(()=>accounts({...example(),failed:true}),/Incomplete/)
})
test('user batch totals separate saved rules from new issue calls and expose incomplete telemetry',()=>{
  const first={policy:{cost:cost(100,0,20,0)},advice:{cost:cost(30,10,20,2)},totalMs:50}
  const second={policy:{reused:true,cost:null},advice:{cost:cost(25,5,12,0)},totalMs:20}
  const batch=batchUsage([first,second],85,10)
  assert.equal(batch.first.ms,60)
  assert.equal(batch.later.ms,20)
  assert.equal(batch.total.ms,85)
  assert.equal(batch.total.tokens.input_tokens,155)
  assert.equal(batch.total.uncached,140)
  assert.equal(batch.later.requests,1)
  assert.equal(batch.reused,1)
  assert.equal(batch.unavailable,0)
  const noCall=batchUsage([first,{...second,advice:undefined}],85,10)
  assert.equal(noCall.later.tokens.input_tokens,0)
  const bad=batchUsage([first,{...second,advice:{unavailable:true,usageIncomplete:true}}],85,10)
  assert.equal(bad.unavailable,1)
  assert.equal(bad.total.incomplete,true)
  assert.equal(bad.total.tokens,null)
  assert.equal(bad.total.observed.tokens.input_tokens,130)
  assert.equal(usage(10,[first.policy.cost,null],true).tokens,null)
})
