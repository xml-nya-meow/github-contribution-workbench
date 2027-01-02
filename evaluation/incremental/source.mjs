import {readFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {createHash} from 'node:crypto'
import {validRepo} from '../../extension/core/target.mjs'
export const sha=data=>createHash('sha256').update(data).digest('hex')

export async function sources(root,{repo,rev,files,digests,types={}}) {
  if (!validRepo(repo) || !/^[0-9a-f]{40}$/.test(rev)) throw Error('Invalid repository or pin')
  return Promise.all(files.map(async path=>{
    if (/[\\:\0]/.test(path) || path.split('/').some(p=>!p || p==='.' || p==='..')) throw Error('Invalid source path')
    const raw=await readFile(resolve(root,repo,path))
    if (sha(raw)!==digests[path]) throw Error('Changed source '+path)
    const type=types[path]??(/contributing/i.test(path)?'guide':/agents\.md$/i.test(path)?'agents':'policy')
    return {repo,rev,path,type,text:new TextDecoder().decode(raw)}
  }))
}
export const covers=(p,{path,line},packet)=>packet.files[p.file-1].path===path && p.line<=line && p.end>=line
export const contains=(packet,location)=>[...packet.byId.values()].some(p=>covers(p,location,packet))
