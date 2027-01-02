import assert from 'node:assert/strict'
import test from 'node:test'
import {selectLines} from '../extension/core/excerpts.mjs'

const guide=text=>({path:'CONTRIBUTING.md',type:'guide',text})
const filler='## Setup\n'+Array.from({length:80},(_,i)=>'- Install package '+i).join('\n')

test('short input is preserved exactly, including CRLF and empty lines',()=>{
  const docs=[guide('你好 🌿\r\n\r\nEnd\r\n'),guide(''),guide('ok')]
  const budget=docs.reduce((sum,d)=>sum+d.text.length,0)
  assert.deepEqual(selectLines(docs,{budget}),[[1,2,3,4],[],[1]])
  assert.deepEqual(selectLines(docs,{budget:0}),[[],[],[]])
  assert.deepEqual(selectLines([]),[])
})

test('one budget covers all files with unique, ordered original line numbers',()=>{
  const docs=[guide('## FAQ\r\n禁止 AI 生成代码。🌻\r\n'+filler),
    guide(filler+'\n# Process\nClaim an issue before starting.\n')]
  for (const budget of [0,3,40,110,550,2000]) {
    const picks=selectLines(docs,{budget})
    assert.deepEqual(picks,selectLines(docs,{budget}))
    let cost=0
    for (const [j,ids] of picks.entries()) {
      const lines=docs[j].text.split('\n')
      assert.deepEqual(ids,[...new Set(ids)].sort((a,b)=>a-b))
      for (const n of ids) cost+=lines[n-1].length+Number(n<lines.length)
    }
    assert.ok(cost<=budget)
    if (budget>=110) {
      assert.ok(picks[0].includes(2))
      assert.ok(picks[1].includes(83))
    }
  }
})

test('wrapped text and nearby safeguards survive either paragraph order',()=>{
  const a='AI coding tools are welcome.'
  const b='You must review and understand\nall code you submit.'
  for (const order of [[a,b],[b,a]]) {
    const text='## Tools\n'+order.join('\n\n')+'\n'+filler
    const [ids]=selectLines([guide(text)],{budget:110})
    assert.deepEqual(ids.filter(n=>n<6),order[0]===a?[1,2,4,5]:[1,2,3,5])
  }
})

test('keep scoped exceptions, list items and the context of an adopted quote',()=>{
  const text=['# AI policy','## Communication','We adopt these rules:','',
    '> Do not post automatically.','> A translation is an exception.',
    '## Code','- Disclose assistance.','- You must understand each change.','',filler].join('\n')
  const [ids]=selectLines([guide(text)],{budget:210})
  assert.deepEqual(ids.filter(n=>n<11),[1,2,3,5,6,7,8,9])
})

test('visible policy outranks examples and HTML comments in a long file',()=>{
  const text=['<!--','AI tools must never be used.','-->','~~~','AI tools are required.',
    '~~~','Testing','=======','Add tests for your changes.',filler].join('\n')
  const [ids]=selectLines([guide(text)],{budget:65})
  assert.deepEqual(ids.filter(n=>n<10),[7,8,9])
})

test('repetitive guidance cannot crowd out unrelated sections and files',()=>{
  const docs=[guide('# Workflow\n'+'- You must review AI contributions.\n'.repeat(600)+
    '## First steps\nBeginners should discuss issues first.'),
    guide('## Tests\nYou must run all tests.')]
  const [first,second]=selectLines(docs,{budget:155})
  assert.ok(first.includes(2) && first.includes(603))
  assert.deepEqual(second,[1,2])
})

test('a standalone policy heading can carry evidence, and no line is clipped',()=>{
  const docs=[guide('# No AI patches\n'+filler)]
  assert.deepEqual(selectLines(docs,{budget:16}),[[1]])
  const oversized=guide('# '+ 'Title '.repeat(40)+'\nNo AI.\n'+filler)
  assert.deepEqual(selectLines([oversized],{budget:7}),[[2]])
  assert.deepEqual(selectLines([oversized],{budget:6}),[[]])
})
