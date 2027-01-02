import test from 'node:test'
import assert from 'node:assert/strict'
import {indexGuides,numberedPacket,resolveIds} from '../extension/core/paragraphs.mjs'
import {sectionReader} from '../extension/core/sections.mjs'

const file={repo:'project/example',rev:'a'.repeat(40),path:'guide.md'}
const block=t=>'~~~sh\n'+t+'\n~~~'
const intro='You must run tests before opening a pull request. Examples follow.'
const texts=[intro,block('make quick'),block('make all'),'A separate instruction.',block('check data'),
  '# Different topic',block('no instruction'),block('no instruction either')]
const docs=[{...file,text:texts.join('\n\n')},{...file,path:'other.md',text:block('other file')}]
const index=await indexGuides(docs)
const id=text=>index.rows.find(r=>r.text===text).id
const a=id(intro),b=id('make quick'),c=id('make all')
test('adjacent examples share their introduction without turning a command into a duty',async()=>{
  const packet=await numberedPacket(index,index.rows.map(p=>p.id),'Read')
  const rows=resolveIds(packet,[a,b,c])
  assert.deepEqual(rows.map(e=>e.contextFor),[undefined,a,a])
  assert.equal(resolveIds(packet,[a,c])[1].quote,'make all')
  for (const invalid of [[b,c],[c],[a,id('check data')],[a,id('no instruction')],
    [a,id('no instruction either')],[a,id('other file')],[a,c-1]]) assert.equal(resolveIds(packet,invalid),undefined)
  assert.equal(resolveIds(packet,[id('A separate instruction.'),id('check data')]).length,2)
})
test('select only the first example automatically, supply other commands once with their original prose',async()=>{
  const long=[{...docs[0],text:docs[0].text+'\n\n# History\n\n'+'An account of the past.\n\n'.repeat(400)}]
  const r=await sectionReader(long,'demand')
  assert.ok(r.start.byId.has(a) && r.start.byId.has(b) && !r.start.byId.has(c))
  r.read({sections:[],paragraphs:[c]})
  assert.deepEqual(r.steps[0].added,[c])
  assert.equal(resolveIds(await r.packet(),[a,b,c]).length,3)
})
