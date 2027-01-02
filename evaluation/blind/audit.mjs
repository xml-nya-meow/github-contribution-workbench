import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'

const read=file=>JSON.parse(readFileSync(new URL(file+'.json',import.meta.url),'utf8'))
const engine=process.argv[2] || '.'
const corpus=process.argv[3]
const expected=read('matrix')
const owners=new Set()
const totals={repos:0,files:0,marked:0,cells:0,pairs:0,correctPairs:0}
const runner=fileURLToPath(new URL('run.mjs',import.meta.url))
const unique=repo=>{
  const owner=repo.split('/')[0].toLowerCase()
  assert.ok(!owners.has(owner),repo+' overlaps a previous owner')
  owners.add(owner)
}
const selected=process.argv[4] || '1633125'
for (const round of 'ABCDE') {
  const samples=read(round+'/policies')
  const pairs='ABC'.includes(round)?read(round+'/pairs'):[]
  for (const repo of new Set(pairs.map(p=>p.repo))) unique(repo)
  for (const {repo,files,checks} of samples) {
    unique(repo)
    totals.repos++
    totals.files+=files.length
    totals.marked+=checks.length
    totals.cells+=12
  }
  const args=[runner,round,engine]
  if (corpus) args.push(resolve(corpus,round+'-cache'))
  const {summary,routes}=JSON.parse(execFileSync(process.execPath,args,{encoding:'utf8'}))
  const row=expected.find(r=>r.round===round)
  assert.equal(row.repos,samples.length)
  assert.equal(row.files,samples.reduce((sum,r)=>sum+r.files.length,0))
  assert.equal(row.refs,samples.reduce((sum,r)=>sum+r.checks.length,0))
  const wanted=row.engines[selected]
  assert.ok(wanted,'Unknown recorded revision')
  assert.deepEqual(summary.direct,wanted.direct,round+' direct score changed')
  assert.deepEqual(summary.reachable,wanted.reachable,round+' reachable score changed')
  assert.deepEqual(summary.model,row.model)
  assert.deepEqual(summary.leads,wanted.leads)
  assert.deepEqual(routes.flatMap(r=>r.unreached.map(path=>r.repo+'/'+path)),wanted.unreached)
  assert.equal(summary.pairs,row.pairs)
  assert.equal(summary.correctPairs,wanted.correctPairs)
  totals.pairs+=summary.pairs
  totals.correctPairs+=summary.correctPairs
  console.log(round,summary.direct.exact+'/'+row.refs,'matched',selected)
}
console.log(totals)
