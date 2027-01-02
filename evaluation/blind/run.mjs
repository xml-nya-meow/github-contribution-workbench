// Run against a frozen engine tree with no need to switch branches.
// Source texts are read from a local cache if supplied, otherwise from pinned GitHub URLs.
import {readFileSync,existsSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'

const [round,root='.',cache]=process.argv.slice(2)
assert.match(round||'',/^[ABCDE]$/)
const data=name=>JSON.parse(readFileSync(new URL('./'+round+'/'+name+'.json',import.meta.url),'utf8'))
const core=name=>import(pathToFileURL(resolve(root,'extension/core/'+name+'.mjs')).href)
const {policy,actions}=await core('policy')
const {selectSources}=await core('sources')
const {links}=await core('profile')
const {analyzeWork}=await core('work')
const keys='coding prose description posting disclosure review assignment claim discussion tests access label'.split(' ')
assert.ok(keys.every(k=>actions[k]))
const metrics=()=>({exact:0,anchored:0,miss:0,wrong:0,unsupported:0,silent:0})
const summary={direct:metrics(),reachable:metrics(),model:metrics(),pairs:0,correctPairs:0}
summary.leads={anchored:0,elsewhere:0,unmarked:0}
const references=data('policies')
const readings=existsSync(new URL('./'+round+'/model.json',import.meta.url))?data('model'):null
if (readings) assert.deepEqual(readings.map(x=>x.repo).sort(),references.map(x=>x.repo).sort())
if (!readings) delete summary.model
const failures=[],predictions=[],routes=[]
function score(mode,repo,key,reference,rule) {
  const status=rule?.status||'unknown',want=reference?.status||'unknown'
  const category=status===want ? status==='unknown'?'silent':'exact' :
    status==='unknown'?'miss':want==='unknown'?'unsupported':'wrong'
  const m=summary[mode]
  m[category]++
  const lines=rule?.evidence || (rule?[{file:rule.path,line:rule.line,end:rule.line}]:[])
  const anchor=category==='exact' && lines.some(e=>e.file===reference.path &&
    e.line<=reference.line+2 && e.end>=reference.line-2 && (!e.effect || e.effect===want))
  if (anchor) m.anchored++
  if (mode==='reachable' && rule?.lead) {
    assert.equal(status,'unknown')
    const lead=rule.lead
    const nearby=reference && lead.file===reference.path && lead.line<=reference.line+2 && lead.end>=reference.line-2
    summary.leads[!reference?'unmarked':nearby?'anchored':'elsewhere']++
  }
  if (status!==want) failures.push({mode,repo,key,want,status,reference:reference?.line,actual:lines.map(e=>e.line)})
  if (mode==='direct' && status!=='unknown') predictions.push([repo,key,status,lines.map(e=>[e.file,e.line,e.end,e.effect])])
}
for (const sample of references) {
  const {repo,rev,files,checks,digests}=sample
  assert.match(repo,/^[\w.-]+\/[\w.-]+$/)
  assert.match(rev,/^[a-f0-9]{40}$/)
  const docs=[]
  const selected=selectSources({repo,rev,files,complete:true},null)
  for (const path of files) {
    assert.ok(!path.includes('..') && !/^[/\\]/.test(path))
    let bytes
    if (cache) bytes=readFileSync(resolve(cache,repo,path))
    else {
      const res=await fetch('https://raw.githubusercontent.com/'+repo+'/'+rev+'/'+path.split('/').map(encodeURIComponent).join('/'),{redirect:'error'})
      if (!res.ok) throw Error(repo+' '+path+' '+res.status)
      bytes=Buffer.from(await res.arrayBuffer())
    }
    assert.equal(createHash('sha256').update(bytes).digest('hex'),digests[path],repo+' '+path)
    const entry=selected.find(s=>s.path===path)
    docs.push({repo,rev,path,scope:'',type:entry?.type||'policy',text:bytes.toString('utf8')})
  }
  const model=readings?.find(row=>row.repo===repo)
  for (const labels of [checks,model?.checks??[]]) {
    assert.equal(new Set(labels.map(c=>c.key)).size,labels.length)
    for (const c of labels) {
      const doc=docs.find(d=>d.path===c.path)
      assert.ok(keys.includes(c.key) && doc && Number.isInteger(c.line) && c.line>0 && c.line<=doc.text.split('\n').length,JSON.stringify(c))
      assert.ok(['allow','require','conditional','caution','free','forbid','conflict'].includes(c.status))
    }
  }
  // The inventory is limited to the supplied documents, not a live full-tree scan.
  const reachable=new Set(selected.map(f=>f.path))
  let extras=0
  for (const path of reachable) {
    const file=docs.find(d=>d.path===path)
    if (!file) continue
    for (const linked of links(file,files)) if (!reachable.has(linked) && extras++<4) reachable.add(linked)
  }
  const hit=docs.filter(d=>reachable.has(d.path))
  routes.push({repo,files:files.length,unreached:files.filter(f=>!reachable.has(f))})
  const direct=policy(docs),limited=policy(hit)
  if (readings) assert.ok(model,repo)
  for (const key of keys) {
    const ref=checks.find(c=>c.key===key)
    score('direct',repo,key,ref,direct[key])
    score('reachable',repo,key,ref,limited[key])
    if (model) score('model',repo,key,ref,model.checks.find(c=>c.key===key))
  }
}
for (const pair of 'ABC'.includes(round)?data('pairs'):[]) {
  const {repo,issue,pr,branch,base,state,body,relation}=pair
  const pull={number:pr,body,base:{ref:base,repo:{full_name:repo}},state:state==='open'?'open':'closed',merged:state==='merged'}
  const row=analyzeWork({repo,branch,item:{number:issue,state:'open'},pulls:[pull]}).related[0]
  summary.pairs++
  if ((row?.relation||'none')===relation && (!row || row.state===state)) summary.correctPairs++
  else failures.push({mode:'pair',repo,issue,pr,want:relation,status:row?.relation||'none'})
}
console.log(JSON.stringify({summary,routes,failures,predictions},null,2))
