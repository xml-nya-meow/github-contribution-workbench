import test from 'node:test'
import assert from 'node:assert/strict'
import {accounts,groupCosts,pairedCosts} from '../evaluation/incremental/costs.mjs'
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
