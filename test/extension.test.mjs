import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
const dir=new URL('../extension/',import.meta.url)
const read=path=>readFileSync(new URL(path,dir),'utf8')
test('manifest loads only local scripts with narrow host access',()=>{
  const manifest=JSON.parse(read('manifest.json'))
  assert.equal(manifest.manifest_version,3)
  for (const [size,file] of Object.entries(manifest.icons)) {
    const png=readFileSync(new URL(file,dir))
    assert.equal(png.readUInt32BE(16),Number(size))
    assert.equal(png.readUInt32BE(20),Number(size))
  }
  assert.deepEqual(manifest.permissions,['sidePanel'])
  assert.deepEqual(manifest.host_permissions,['https://github.com/*','https://api.github.com/*','https://raw.githubusercontent.com/*'])
  const html=read(manifest.side_panel.default_path)
  assert.match(read(manifest.background.service_worker),/openPanelOnActionClick:true/)
  for(const [,path] of html.matchAll(/(?:src|href)="([^"]+)"/g)){
    if (path.startsWith('https://github.com/')) continue
    assert.ok(existsSync(new URL(path,dir)))
  }
  assert.doesNotMatch(read('view.mjs')+read('panel.mjs'),/\.innerHTML|\.outerHTML|document\.write|insertAdjacentHTML|eval\(/)
})
