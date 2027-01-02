// These repositories were identified before both evaluation rounds.
import assert from 'node:assert/strict'
import {references} from '../extension/core/documents.mjs'
import {policy} from '../extension/core/policy.mjs'
import {brief} from '../extension/core/decision.mjs'
async function doc(repo,rev,path) {
  const res=await fetch('https://raw.githubusercontent.com/'+repo+'/'+rev+'/'+path,{redirect:'error',credentials:'omit'})
  if (!res.ok) throw Error(repo+' '+res.status)
  return {type:path==='AGENTS.md'?'agents':'guide',repo,rev,path,text:await res.text()}
}
for (const [repo,rev,entry,target] of [
  ['luanti-org/luanti','a7d047342d84dd4d967d74b44c89b1c4d3f77625','.github/CONTRIBUTING.md','doc/developing/ai_policy.md'],
  ['qemu/qemu','a8576ec53c3204c6335270e7b71270da272bf56a','AGENTS.md','docs/devel/llm-usage.rst']
]) {
  const source=await doc(repo,rev,entry)
  assert.ok(references(source).paths.includes(target))
  const rules=policy([source,await doc(repo,rev,target)])
  assert.equal(rules.coding.status,'conditional')
  assert.equal(rules.prose.status,'forbid')
  assert.equal(rules.disclosure.status,'require')
  console.log(repo,'resolved',entry,'to',target)
}
const entry=await doc('godotengine/godot','b729a56c899680fdc5093270d727c5c8f31479a9','CONTRIBUTING.md')
const {outside,paths}=references(entry)
assert.ok(outside.some(e=>e.line===6 && e.host==='contributing.godotengine.org'))
assert.ok(!outside.some(e=>e.line===10))
assert.equal(paths.length,0)
assert.equal(policy([entry]).posting.status,'unknown')
// Supply the separately identified documentation source explicitly. The extension does not crawl it.
const official=await doc('godotengine/godot-contributing-docs','1d17bf86dba057a39989c168aee5eed18b67d2ac','development/contribution_rules.rst')
const rules=policy([official])
for (const [name,line] of [['prose',135],['posting',140],['review',150],['disclosure',110]]) {
  assert.ok(rules[name].evidence.some(e=>e.line<=line && e.end>=line),name)
}
assert.equal(rules.posting.status,'forbid')
assert.equal(rules.prose.status,'forbid')
assert.ok(rules.prose.evidence.some(e=>e.condition==='language' && e.line===138))
assert.ok(rules.review.evidence.every(e=>e.line<157))
assert.equal(rules.coding.status,'conditional')
assert.ok(rules.coding.evidence.some(e=>e.detail==='limited-ban'))
assert.ok(rules.coding.evidence.some(e=>e.detail==='completion'))
const summary=brief({rules,project:{},at:'replay',target:{url:'https://github.com/'+official.repo},profile:{rev:official.rev},gaps:[]})
assert.match(summary,/补全/)
assert.match(summary,/翻译/)
assert.match(summary,/禁止/)
console.log('Godot external route stayed unscanned and the separate document retained exceptions')
