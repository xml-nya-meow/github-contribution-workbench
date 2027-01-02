import test from 'node:test'
import assert from 'node:assert/strict'
import {decode,options} from '../scripts/codex.mjs'

const usage={input_tokens:7020,cached_input_tokens:4096,output_tokens:99,reasoning_output_tokens:12}
const done={type:'turn.completed',usage}
const answer={type:'item.completed',item:{type:'agent_message',phase:'final_answer',text:'{"findings":[]}'}}
const lines=(...events)=>events.map(v=>JSON.stringify(v)).join('\n')
test('read final JSON and count cached tokens separately',()=>{
  assert.deepEqual(decode(lines({type:'thread.started'},answer,done)),{result:{findings:[]},tokens:usage})
  for(const extra of [{type:'turn.failed'},done,{type:'item.started',item:{type:'command_execution'}}]) {
    assert.throws(()=>decode(lines(extra,answer,done)))
  }
  assert.throws(()=>decode(lines(answer)))
  assert.throws(()=>decode(lines(answer,{...done,usage:{}})))
})
test('fixed command has no repository text, resumed session or shell',()=>{
  const args=options('sample-model')
  assert.equal(args.at(-1),'-')
  for(const arg of ['read-only','--ephemeral','--ignore-user-config','--no-read-memories','--no-subagents','--output-schema']) assert.ok(args.includes(arg))
  assert.throws(()=>options('bad model'))
})
