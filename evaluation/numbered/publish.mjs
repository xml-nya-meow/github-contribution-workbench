// Join all three blind reviews before writing anything. Inspect the short
// English reviewer notes for accidental quotations before sharing results.
import assert from 'node:assert/strict'
import {writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {dimensions} from '../../extension/core/semantic.mjs'
import {judgmentSchema} from '../../extension/core/judgment.mjs'
import {card,groups,modes,reader,readSamples,readTrial} from './cards.mjs'

const statuses=['unknown',...judgmentSchema.properties.findings.items.properties.status.enum]
const numeric=n=>Number.isFinite(n) && n>=0

function publicCost(cost) {
  const {totalMs,turns,promptChars,prepareMs,modelMs,verifyMs,expanded}=cost
  assert.ok([totalMs,turns,promptChars].every(numeric))
  assert.ok([prepareMs,modelMs,verifyMs].every(n=>n==null || numeric(n)))
  assert.equal(typeof expanded,'boolean')
  const tokens=cost.tokens?{}:null
  if (tokens) {
    for (const key of ['input_tokens','cached_input_tokens','output_tokens','reasoning_output_tokens']) {
      const n=cost.tokens[key]
      assert.ok(n==null || Number.isSafeInteger(n) && n>=0)
      tokens[key]=n??null
    }
  }
  return {tokens,totalMs,turns,promptChars,prepareMs,modelMs,verifyMs,expanded}
}

async function readReviews(read,group,seen) {
  const mapping=await read('map-'+group+'.json')
  const cards=await read('../review-'+group+'/cards.json')
  const grades=await read('../review-'+group+'/grades.json')
  const ids=Object.keys(mapping).sort()
  for (const list of [cards,grades]) assert.deepEqual(list.map(v=>v.id).sort(),ids)
  const reviews=new Map()
  for (const {id,grade,note,exception} of grades) {
    const key=JSON.stringify(mapping[id])
    assert.ok(!seen.has(id) && !reviews.has(key))
    seen.add(id)
    assert.ok(['supported','partial','unclear','contradicted'].includes(grade))
    assert.ok(['complete','incomplete','na'].includes(exception))
    assert.ok(typeof note==='string' && note.trim() && note.length<=600)
    reviews.set(key,{original:cards.find(c=>c.id===id),result:{grade,note,exception}})
  }
  return reviews
}

function publicTrial(sample,i,trial,reviews) {
  const {mode,failed,coverage,report}=trial
  assert.equal(typeof failed,'boolean')
  assert.ok(coverage.length===2 && coverage.every(numeric) && coverage[0]<=coverage[1])
  assert.deepEqual(trial.rows.map(r=>r.action),dimensions)
  assert.deepEqual(report.accepted.map(f=>f.action).sort(),
    trial.rows.filter(r=>r.status!=='unknown').map(r=>r.action).sort())
  const rows=trial.rows.map(row=>{
    const {action,want,raw,status,citations,selected,rejected,anchored}=row
    const check=sample.checks.find(c=>c.key===action)
    const finding=report.accepted.find(f=>f.action===action)
    assert.equal(want,check?.status??'unknown')
    assert.equal(status,finding?.status??'unknown')
    assert.ok(statuses.includes(raw) && statuses.includes(status))
    assert.ok(check?typeof selected==='boolean':selected===null)
    assert.ok(rejected==null || ['shape','unmatched','conflict','duplicate'].includes(rejected))
    assert.deepEqual(citations,(finding?.evidence??[]).map(e=>[e.path,e.line,e.end]))
    for (const [path,start,end] of citations) {
      assert.ok(sample.files.includes(path) && Number.isSafeInteger(start) && start>0 &&
        Number.isSafeInteger(end) && end>=start)
    }
    assert.equal(anchored,!!(check && status===want &&
      citations.some(([p,a,b])=>p===check.path && a<=check.line+2 && b>=check.line-2)))
    const pointers=check?.required??[]
    assert.equal(row.required.length,pointers.length)
    const required=row.required.map(({path,line,kind,selected,cited},j)=>{
      const p=pointers[j]
      assert.deepEqual([path,line,kind],[p.path,p.line,p.kind])
      assert.equal(typeof selected,'boolean')
      assert.equal(cited,citations.some(([p,a,b])=>p===path && a<=line && b>=line))
      return {path,line,kind,selected,cited}
    })
    const key=JSON.stringify([i,mode,action])
    const review=reviews.get(key)
    assert.equal(!!review,!!finding)
    if (review) {
      // Catch stale assignments, swapped cards and changed answers.
      assert.deepEqual(review.original,card(review.original.id,sample,finding))
      reviews.delete(key)
    }
    return {action,want,raw,status,citations,required,selected,rejected,anchored,...review?.result}
  })
  return {failed,coverage,cost:publicCost(trial.cost),rows}
}

export async function publish(samples,read) {
  assert.equal(samples.length,10)
  const pairs=[],seen=new Set()
  for (const [index,indices] of groups.entries()) {
    const reviews=await readReviews(read,index+1,seen)
    for (const i of indices) {
      const pair={repo:samples[i].repo,fullFirst:[0,3].includes(i%4)}
      for (const mode of modes) {
        const trial=await readTrial(read,samples[i],i,mode)
        pair[mode]=publicTrial(samples[i],i,trial,reviews)
      }
      pairs.push(pair)
    }
    assert.equal(reviews.size,0)
  }
  return pairs
}

if (process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  const [folder,dest]=process.argv.slice(2)
  if (!folder || !dest) throw Error('Specify the local results directory and a new output file')
  const pairs=await publish(await readSamples(),reader(folder))
  await writeFile(dest,JSON.stringify(pairs,null,2)+'\n',{flag:'wx'})
}
