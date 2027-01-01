import {test} from 'node:test'
import assert from 'node:assert/strict'
import {parseTarget,directories} from '../extension/core/target.mjs'
import {selectSources,sourceUrl} from '../extension/core/sources.mjs'

const target = path => parseTarget('https://github.com/'+path)
test('detect repository, issue and PR subpages without query parameters', () => {
  assert.equal(target('a/b/').kind,'repo')
  assert.equal(target('a/b/issues/2?private=1#x').url,'https://github.com/a/b/issues/2')
  assert.equal(target('a/b/pull/42/files').number,42)
  for (const path of ['a/b/issues/0','a/b/issues/4/files','a/b/pull','a/b/issues/new','settings/profile','a/b/tree/main','a/b/issues/9007199254740992']) assert.equal(target(path),null)
  assert.equal(parseTarget('https://github.com.example/a/b'),null)
  assert.equal(parseTarget('https://user@github.com/a/b'),null)
})
test('limit directory depth and reject traversal', () => {
  assert.deepEqual(directories('src/模块'),['','src','src/模块'])
  for (const s of ['../a','a//b','/root','x%2f..','a/b/c/d/e/f/g']) assert.throws(()=>directories(s))
})
const project = {repo:'a/b',rev:'abc',complete:true,files:['docs/Contributing.md','AGENTS.md','src/AGENTS.md','src/lib/AGENTS.md','other/AGENTS.md','README.md','.github/ISSUE_TEMPLATE/config.yml']}
const owner = {repo:'a/.github',rev:'def',complete:true,files:['LICENSE','AGENTS.md','CONTRIBUTING.md','docs/CODE_OF_CONDUCT.md','.github/ISSUE_TEMPLATE/bug.md','README.md','.github/PULL_REQUEST_TEMPLATE.md']}
test('select effective files by type, directory, revision and owner', () => {
  const files = selectSources(project,owner,'src/lib')
  assert.deepEqual(files.filter(f=>f.type==='agents').map(f=>f.scope),['','src','src/lib'])
  assert.deepEqual(files.filter(f=>f.inherited).map(f=>f.type),['conduct','pullTemplate'])
  assert.equal(sourceUrl(files.find(f=>f.type==='guide'),4,6),'https://github.com/a/b/blob/abc/docs/Contributing.md#L4-L6')
  assert.equal(selectSources({...project,files:[]},owner).find(f=>f.type==='guide').repo,owner.repo)
})
test('local precedence and listing failures', () => {
  const files = selectSources({...project,files:[...project.files,'.github/CONTRIBUTING.md','CONTRIBUTING.md']},owner)
  assert.deepEqual(files.filter(f=>f.type==='guide').map(f=>f.path),['.github/CONTRIBUTING.md'])
  assert.ok(!selectSources({...project,complete:false},owner).some(f=>f.inherited))
  assert.ok(!selectSources(project,{...owner,complete:false}).some(f=>f.inherited))
})
