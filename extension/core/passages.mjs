import {visibleLines} from './documents.mjs'

const bullet=/^(?:[-+*]|\d+[.)])\s+/
const underline=/^(?:={3,}|-{3,}|~{3,}|'{3,}|\^{3,})$/
const callout=/^>\s*\[!(?:important|warning|caution|note|tip)\]/i
const listContext=/\b(?:ai|llms?|written by humans?|permitted|prohibited)\b[^.]{0,100}:$/i
const usageTitle=/(?:^|\s)(?:acceptable|unacceptable|permitted|prohibited|forbidden|allowed|disallowed) (?:ai )?uses?:?$/i

function normalize(text) {
  return text.replace(/!\[[^\]]*\]\([^)]*\)/g,'')
    .replace(/\[([^\]]+)\]\([^)]*\)/g,'$1')
    .replace(/https?:\/\/\S+/g,' ')
    .replace(/[*_\x60]/g,'').replace(/[‘’]/g,"'").replace(/[‐‑–—]/g,'-')
    .replace(/\b(?:e\.g|i\.e)\.(?=\s)/gi,m=>m.slice(0,-1))
    .replace(/\s+/g,' ').trim().toLowerCase()
}

// Assemble wrapped prose once. Starting a fresh parse at each continuation
// loses qualifiers and can turn a negated requirement into an instruction.
export function* passages(text) {
  const lines=visibleLines(text)
  let heading='',sectionId=0,alert=false,lead=null,prior='',checklist=-1
  for (let i=0;i<lines.length;i++) {
    let raw=lines[i].trim()
    if (!raw) {alert=false;continue}
    if (callout.test(raw)) { alert=true;continue }
    if (!raw.startsWith('>')) alert=false
    if (/^>\s*\*\*[^*]{1,65}:\s*/.test(raw)) alert=true
    if (/^>/.test(raw) && !alert) continue
    raw=raw.replace(/^>\s*/,'')
    if (/^#{1,6}\s/.test(raw) || underline.test(lines[i+1]?.trim()||'')) {
      heading=normalize(raw.replace(/^#+\s*/,''))
      sectionId++;prior=''; lead=null;checklist=-1
      continue
    }
    if (underline.test(raw) || /^\[.+?\]:/.test(raw) || /^\.\.\s+_/.test(raw)) continue
    if (/^\.\. (?:rst-)?class::\s+checklist\b/i.test(raw)) {checklist=i;continue}
    const start=i, isItem=bullet.test(raw)
    if (!isItem) checklist=-1
    if (!isItem || i-(lead?.start??i)>12) lead=null
    let section=raw.replace(bullet,'').slice(0,1800)
    while (i+1<lines.length && i-start<9 && section.length<1800 && !/[.!?。:]$/.test(section.trimEnd())) {
      const next=lines[i+1].trim()
      if (!next || /^(?:#|>|\.\.\s|\[.+?\]:)/.test(next) || bullet.test(next) || underline.test(next)) break
      section+=' '+next.slice(0,1000)
      i++
    }
    const plain=normalize(section)
    if (!plain) continue
    if (listContext.test(plain) || (!isItem && usageTitle.test(plain))) lead={start,plain}
    const prefix=isItem && lead && lead.start<start ? lead : null
    const value=prefix?prefix.plain+' '+plain:plain
    yield {line:(prefix?.start??start)+1,end:i+1,text:value,heading,sectionId,prior,body:plain,lead:prefix?.plain,
      checklist:checklist>=0 && start-checklist<=32,
      quote:((prefix?prefix.plain+' … ':'')+section).slice(0,480)}
    prior=plain.slice(-800)
  }
}

// Adjacent safeguards can precede or follow permission. Keep independent
// spans so both original locations can be cited without copying a section.
export function* contextualPassages(text) {
  let previous,current
  const adjacent=(a,b)=>a && b && a.sectionId===b.sectionId && b.line>a.end && b.line-a.end<=3
  for (const next of passages(text)) {
    if (current) {
      current.neighbors=[adjacent(previous,current)?previous.body:'',adjacent(current,next)?next.body:'']
      yield current
    }
    previous=current
    current=next
  }
  if (current) {
    current.neighbors=[adjacent(previous,current)?previous.body:'','']
    yield current
  }
}
