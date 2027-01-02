import test from 'node:test'
import assert from 'node:assert/strict'
import {checkEvidence} from '../evaluation/incremental/observations.mjs'

const files=['guide.md','notes.md']
const primary={id:5,kind:'rule',path:files[0],line:7,end:8,initial:true,selected:true,cited:false}
const except={id:6,kind:'exception',path:files[0],line:9,end:9,initial:false,selected:true,cited:true,explicit:true}
const base={action:'coding',want:'conditional',status:'conditional',ids:[6],exceptionIds:[6],
  required:[primary,except],anchored:true,selected:true,citations:[[files[0],9,9]]}
const gold={primary:5,rules:[5],conditions:[],exceptions:[6]}

test('recompute policy anchor tolerance and exact exception IDs from published locations',()=>{
  const verify=(row=base,refs=gold)=>checkEvidence(row,refs,files,new Map())
  verify()
  for (const change of [{anchored:false},{ids:[]},{status:'unknown'}, {citations:[[files[1],9,9]]},
    {exceptionIds:[]},{required:[primary]},{required:[primary,{...except,selected:false}]}]) {
    assert.throws(()=>verify({...base,...change}))
  }
  assert.throws(()=>verify(base,{...gold,rules:[7]}))
})
test('a task requires an exact reference ID and cannot move evidence across methods',()=>{
  const positions=new Map()
  checkEvidence(base,gold,files,positions)
  const row={topic:'coding',want:'applies',fit:'applies',ids:[6],required:[{id:5,atPolicy:true,
    path:files[0],line:7,end:8,initial:true,selected:false,cited:false}],anchored:false,citations:base.citations}
  const verify=r=>checkEvidence(r,{ids:[5]},files,positions)
  verify(row)
  assert.throws(()=>verify({...row,anchored:true}))
  assert.throws(()=>verify({...row,citations:[[files[0],10,10]]}))
  assert.throws(()=>verify({...row,required:[{...row.required[0],atPolicy:false}]}))
})
