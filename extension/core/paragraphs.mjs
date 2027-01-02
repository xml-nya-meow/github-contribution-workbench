import {source} from './semantic.mjs'
import {sourceUrl} from './sources.mjs'

const digest=async data=>{
  const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(data)))
  return [...new Uint8Array(bytes).slice(0,12)].map(n=>n.toString(16).padStart(2,'0')).join('')
}

// Number before selecting. Repeated text and changes outside selected
// passages must remain distinguishable.
export async function indexGuides(docs) {
  if (!docs.length) throw Error('Missing sources')
  const originals=docs.map(source)
  const rows=[]
  const files=originals.map(({lines,...file},i)=>{
    const visible=lines.join('\n').replace(/<!--[\s\S]*?(?:-->|$)/g,x=>x.replace(/[^\n]/g,' ')).split('\n')
    let section=0,fence='',block,introduction,continuation
    for (let j=0;j<visible.length;j++) {
      const raw=visible[j],text=raw.trim()
      if (!text) {block=null;continue}
      const mark=text.match(/^(\x60{3,}|~{3,})/)?.[0]
      const under=!fence && !mark && /^([=\-~^'"])\1{2,}$/.test(visible[j+1]?.trim()||'') &&
        (!visible[j+1].trim().startsWith('~') || !visible[j+2]?.trim())
      const title=!fence && !mark && (under || /^#{1,6}\s/.test(text))
      const code=!!(mark || fence)
      if (mark) {
        if (!fence) {
          fence=mark
          const last=rows.at(-1)
          // Adjacent examples often illustrate the same instruction. A
          // closing fence and blank lines do not introduce a new rule.
          continuation=last?.file===i+1 && last.code
          if (last?.file!==i+1 || last.heading) introduction=undefined
          else if (!last.code) introduction=last.id
        }
        else if (mark.startsWith(fence)) fence=''
      }
      const boundary=!block || title || mark || block.heading || block.code!==code ||
        !code && /^(?:[-+*]|\d+[.)]|#\.)\s/.test(text) ||
        block.text.length+raw.length>1200 || j+1-block.line>=16
      if (boundary) {
        const id=rows.length+1
        if (title) section=id
        block={id,file:i+1,line:j+1,end:j+1,text:raw,heading:!!title,section,code}
        if (code && !mark && introduction) {
          block.contextFor=introduction
          if (continuation) block.continuation=true
        }
        rows.push(block)
      } else {
        block.text+='\n'+raw
        block.end=j+1
      }
      if (under) {block.text+='\n'+visible[++j];block.end++}
      if (mark) block=null
    }
    return {...file,visible}
  })
  if (!rows.length) throw Error('No visible paragraphs')
  return {files,rows,version:await digest(originals)}
}

// Only local data can supply links, text, revision and ranges.
export function resolveIds(packet,ids) {
  if (!Array.isArray(ids) || !ids.length || ids.length>packet.byId.size || new Set(ids).size!==ids.length) return
  const evidence=[]
  for (const id of ids) {
    const p=Number.isSafeInteger(id) && packet.byId.get(id)
    if (!p || (p.code && (!p.contextFor || !ids.includes(p.contextFor)))) return
    const {file,line,end,text:quote}=p
    const {repo,rev,path,scope}=packet.files[file-1]
    const ref={id,file,path,repo,rev,scope,line,end,quote,url:sourceUrl({repo,rev,path},line,end)}
    if (p.code) ref.contextFor=p.contextFor
    evidence.push(ref)
  }
  return evidence
}

export async function numberedPacket(index,ids,instructions) {
  const selected=new Set(ids)
  const records=[],byId=new Map()
  let total=0,included=0
  const files=index.files.map(({visible,...file},i)=>{
    const chunks=[]
    records.push(JSON.stringify({file:i+1,path:file.path,scope:file.scope,type:file.type}))
    for (const row of index.rows) {
      if (row.file!==i+1) continue
      total+=row.end-row.line+1
      if (!selected.has(row.id)) continue
      byId.set(row.id,row)
      included+=row.end-row.line+1
      chunks.push({start:row.line,lines:visible.slice(row.line-1,row.end)})
      records.push(JSON.stringify([row.id,row.text]))
    }
    return {...file,chunks}
  })
  if (!byId.size || byId.size!==ids.length) throw Error('Invalid selection')
  const snapshot=await digest([index.version,instructions,records])
  const prompt=instructions+'\nSnapshot '+snapshot+'. Paragraphs '+byId.size+'/'+index.rows.length+'.\n'+records.join('\n')
  return {snapshot,prompt,files,byId,included,total,version:index.version}
}
