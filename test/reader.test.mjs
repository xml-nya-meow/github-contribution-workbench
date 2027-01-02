import test from 'node:test'
import assert from 'node:assert/strict'
import {readPolicy,reviewPolicy} from '../scripts/reader.mjs'
const docs=[{repo:'sample/book',rev:'2'.repeat(40),path:'guide.md',
  text:'# Ownership\n\nContact the team first.\n\n# Introduction\n\n'+('Old anecdote.\n\n').repeat(400)}]
test('incremental reading uses one bound turn, revalidates additions and separates review',async()=>{
  const calls=[]
  const server={
    start:async read=>{
      calls.push(!!read)
      return {ask:async prompt=>{
        if (!read) {
          const {snapshot}=JSON.parse(prompt.split('\n').at(-1))
          assert.match(prompt,/Contact the team/)
          return {result:{snapshot,reviews:[{index:0,outcome:'supported',reason:'需先联系'}]}}
        }
        assert.doesNotMatch(prompt,/Contact the team/)
        const delta=read({sections:[1],paragraphs:[]})
        assert.match(delta,/Contact the team/)
        const snapshot=prompt.match(/Snapshot (\w+)\./)[1]
        return {lookups:1,result:{snapshot,findings:[{
          action:'discussion',status:'require',rule:'联系团队',when:'开始前',ids:[2],exceptions:[]
        }]}}
      }}
    }
  }
  const reading=await readPolicy(server,docs,'demand')
  assert.equal(reading.cost.turns,1)
  assert.equal(reading.cost.lookups,1)
  assert.ok(reading.cost.addedChars>0)
  assert.equal(reading.report.accepted[0].evidence[0].line,3)
  assert.equal((await reviewPolicy(server,docs,reading)).reviews[0].action,'discussion')
  assert.deepEqual(calls,[true,false])
  await assert.rejects(reviewPolicy(server,[{...docs[0],text:docs[0].text+'new'}],reading),/Changed/)
})
