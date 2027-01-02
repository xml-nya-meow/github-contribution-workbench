import test from 'node:test'
import assert from 'node:assert/strict'
import {EventEmitter} from 'node:events'
import {PassThrough} from 'node:stream'
import {createInterface} from 'node:readline'
import {existsSync} from 'node:fs'
import {withCodex,confirmThread,usageDelta} from '../scripts/session.mjs'

const ready={model:'x',thread:{id:'t',ephemeral:true},isolatedDynamicTools:true,approvalPolicy:'never',sandbox:{type:'readOnly'}}
const counts=n=>({inputTokens:n*30,cachedInputTokens:n*20,outputTokens:n*3,reasoningOutputTokens:n})
function mock(mode) {
  let cwd,read,turn=0
  const sent=[]
  const launch=(name,args,options)=>{
    cwd=options.cwd
    assert.equal(name,'codex')
    assert.deepEqual(args.slice(0,2),['app-server','--stdio'])
    assert.ok(args.includes('hooks') && args.includes('shell_tool'))
    assert.ok(options.windowsHide)
    const c=Object.assign(new EventEmitter(),{stdin:new PassThrough(),stdout:new PassThrough()})
    const emit=m=>c.stdout.write(JSON.stringify(m)+'\n')
    const p=()=>({threadId:'t',turnId:'u'+turn})
    const finish=()=>{
      emit({method:'item/completed',params:{...p(),item:{type:'agentMessage',text:'{"action":"ok"}'}}})
      for (let i=0;i<2;i++) emit({method:'thread/tokenUsage/updated',params:{...p(),tokenUsage:{total:counts(turn)}}})
      emit({method:'turn/completed',params:{...p(),turn:{id:'u'+turn,status:'completed'}}})
    }
    const input=createInterface({input:c.stdin})
    input.on('line',line=>{
      const {id,method,params,result}=JSON.parse(line)
      sent.push({method,params})
      if (method==='initialize') emit({id,result:{}})
      if (method==='thread/start') {
        read=params.dynamicTools[0]
        assert.ok(params.isolatedDynamicTools && params.ephemeral)
        emit({id,result:mode==='unsafe'?{...ready,isolatedDynamicTools:false}:ready})
      }
      if (method==='turn/start') {
        turn++
        emit({id,result:{turn:{id:'u'+turn}}})
        if (mode==='hang') return
        if (mode==='tool') {
          emit({id:80,method:'item/commandExecution/requestApproval',params:{...p(),command:'not permitted'}})
        } else if (read) {
          emit({id:80,method:'item/tool/call',params:{...p(),callId:'k',tool:read.name,
            threadId:mode==='foreign'?'elsewhere':'t',arguments:{paragraphs:[2],sections:[]}}})
        } else finish()
      }
      if (result?.success) {
        assert.equal(result.contentItems[0].text,'p2')
        finish()
      }
    })
    c.kill=()=>{c.stdout.end();c.stdin.end()}
    input.once('close',()=>{c.stdout.end();c.emit('close',0)})
    return c
  }
  return {launch,sent,clean:()=>!existsSync(cwd)}
}
test('require explicit isolation, ephemeral state, exact model and no approvals',()=>{
  for (const delta of [{isolatedDynamicTools:false},{thread:{id:'t'}},{sandbox:{}},{approvalPolicy:'on-request'},{model:'y'}]) {
    assert.throws(()=>confirmThread({...ready,...delta},'x'))
  }
  assert.throws(()=>usageDelta(counts(2),counts(1)))
  assert.throws(()=>usageDelta(null,{...counts(2),cachedInputTokens:100}))
})
test('read from a bound local source only and report deltas across turns',async()=>{
  const m=mock()
  await withCodex(async server=>{
    const thread=await server.start(({paragraphs})=>'p'+paragraphs[0])
    for (let i=0;i<2;i++) {
      const r=await thread.ask('Read.',{})
      assert.equal(r.lookups,1)
      assert.equal(r.requests.length,1)
      assert.equal(r.tokens.input_tokens,30)
      assert.equal(r.tokens.cached_input_tokens,20)
      assert.equal(r.result.action,'ok')
    }
  },m)
  assert.ok(m.clean())
})
test('no material reaches an unconfirmed session, foreign tool calls and approvals fail closed',async()=>{
  for (const mode of ['unsafe','foreign','tool','hang']) {
    const m=mock(mode)
    await assert.rejects(withCodex(async server=>{
      const thread=await server.start(()=>assert.fail('unexpected access'))
      await thread.ask('private test text',{})
    },{...m,timeout:mode==='hang'?50:5000}),/confirm|Unexpected|timed out/)
    if (mode==='unsafe') assert.ok(m.sent.every(o=>o.method!=='turn/start'))
    assert.ok(m.clean())
  }
})
