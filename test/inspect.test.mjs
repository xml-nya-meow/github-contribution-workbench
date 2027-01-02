import test from 'node:test'
import assert from 'node:assert/strict'
import {inspect} from '../evaluation/incremental/inspect.mjs'

const spec={repo:'demo/project',rev:'0'.repeat(40)}
const ref={checks:[],tasks:[{number:5,coding:{note:'A scoped exception.'}}]}
const original={path:'docs/guide file.md',line:2,end:4,id:2}
function answer(pointer) {
  const row={required:[{...original,...pointer}],citations:[['other.md',8,8]]}
  return {tasks:[[{...row,number:5,topic:'coding',want:'depends',fit:'unknown'}]],
    policy:{rows:[{...row,action:'tests',want:'require',status:'require'}]}}
}
test('inspect missing, recovered and uncited task evidence without the source corpus',()=>{
  const sample={full:answer({initial:true,selected:true,cited:true}),
    demand:answer({initial:false,atPolicy:true,selected:false}),reuse:answer({initial:true,selected:true,cited:false})}
  const result=inspect(spec,ref,sample,5,'coding')
  assert.match(result,/A scoped exception/)
  assert.match(result,/initial\/cited \| lookup\/omitted for task \| initial\/available/)
  assert.match(result,/github\.com\/demo\/project\/blob\/0{40}\/docs\/guide%20file\.md#L2-L4/)
  assert.match(result,/reuse additional citation .*other.md#L8/)
  sample.demand=answer({selected:false})
  assert.match(inspect(spec,ref,sample,'tests'),/initial\/cited \| unread/)
  assert.throws(()=>inspect(spec,ref,sample,9,'coding'),/Unknown/)
  sample.demand=answer({line:3})
  assert.throws(()=>inspect(spec,ref,sample,'tests'),/Changed/)
})
