import {visibleLines} from './documents.mjs'

// Retrieval signals only. Keep permission, prohibition and exceptions together.
const topics = [
  [10,/\b(?:ai|llms?|generative|artificial intelligence|language models?|copilot|chatgpt)\b|人工智能/i],
  [7,/\b(?:agents?|bots?|disclos\w*|attribut\w*|assign\w*|claim\w*|good first|beginners?|newcomers?)\b|认领|披露/i],
  [5,/\b(?:human\w*|understand|review\w*|discuss\w*|approval|translat\w*|proofread\w*|sign[- ]off|cla|dco)\b|审查|讨论/i],
  [4,/\b(?:tests?|testing|coverage|issues?|prs?|pull requests?|patches|comments?|maintainers?)\b|测试|提交/i],
  [2,/\b(?:contribut\w*|guidelines?|rules?|polic\w*|requirements?)\b/i]
]
const qualifier = /\b(?:must|should|never|do not|only|before|unless|except\w*|require\w*|allow\w*|forbid\w*|prohibit\w*|adopt\w*)\b|必须|禁止/i
const underline = /^(?:={3,}|-{3,}|~{3,}|'{3,}|\^{3,})$/
const item = /^(?:[-+*]|\d+[.)])\s+/

export function relevance(text) {
  let best=0,hits=0
  for (const [weight,pattern] of topics) {
    if (!pattern.test(text)) continue
    best=Math.max(best,weight)
    hits++
  }
  return best+Math.min(2,hits)+(qualifier.test(text)?3:0)
}

// Short paragraphs and list items are independent candidates. Track their
// heading chain so a selected exception can still be read in its scope.
function blocks(doc,limit) {
  const lines=visibleLines(doc.text).map(s=>s.trim())
  const result=[],stack=[]
  let section={titles:[],weight:0},current
  function finishSection() {
    if (section.title && !section.hasBody) result.push({section,ids:[],text:section.title})
  }
  for (let i=0;i<lines.length;i++) {
    const line=lines[i]
    if (!line) {current=null;continue}
    const title=line.match(/^(#{1,6})\s/)
    const underlined=underline.test(lines[i+1]||'')
    if (title || underlined) {
      finishSection()
      const level=title?.[1].length ?? (lines[i+1][0]==='='?1:2)
      while (stack.length && stack.at(-1).level>=level) stack.pop()
      const parent=stack.at(-1)
      const titles=[...(parent?.titles||[]),i]
      if (underlined) titles.push(++i)
      section={title:line,titles,level,weight:Math.max(relevance(line),0.8*(parent?.weight||0))}
      stack.push(section)
      current=null
      continue
    }
    if (!current || item.test(line) || line.startsWith('>')!==current.quote ||
        current.text.length+line.length>limit) {
      section.hasBody=true
      current={section,ids:[],text:'',quote:line.startsWith('>')}
      result.push(current)
    }
    current.ids.push(i)
    current.text+=' '+line
  }
  finishSection()
  return result
}

function rank(doc,index,limit) {
  const chunks=blocks(doc,limit)
  const bonus={guide:2,policy:3,agents:1,pullTemplate:1,license:-4}[doc.type]??0
  for (const chunk of chunks) chunk.weight=relevance(chunk.text)
  const seen=new Set()
  for (const [i,c] of chunks.entries()) {
    const nearby=n=>chunks[n]?.section===c.section ? chunks[n].weight : 0
    const context=Math.max(nearby(i-1),nearby(i+1),c.section.weight)
    c.index=index
    c.score=1+bonus+Math.max(c.weight,0.65*context)+0.25*Math.min(c.weight,context)
    if (seen.has(c.text)) c.score*=0.15
    seen.add(c.text)
  }
  // Diminishing returns spread the budget across sections and files.
  chunks.sort((a,b)=>b.score-a.score)
  for (const [i,c] of chunks.entries()) {
    const count=c.section.count??0
    c.score-=2*Math.log2(1+count)+Math.log2(1+i)
    c.section.count=count+1
  }
  return chunks
}

// Return one-based source lines. Count UTF-16 code units and original line
// endings across all documents. Never truncate a line to spend leftover space.
export function selectLines(docs,{budget=10000}={}) {
  const raw=docs.map(doc=>doc.text ? doc.text.split('\n') : [])
  if (docs.reduce((sum,doc)=>sum+doc.text.length,0)<=budget) {
    return raw.map(lines=>lines.map((_,i)=>i+1))
  }
  const selected=docs.map(()=>new Set())
  const initialBudget=budget
  const limit=Math.min(420,Math.max(1,budget/3))
  const candidates=docs.flatMap((doc,index)=>rank(doc,index,limit))
  candidates.sort((a,b)=>b.score-a.score)
  for (const {index,ids,section} of candidates) {
    if (budget<=0) break
    const lines=raw[index],out=selected[index]
    const cost=i=>out.has(i+1)?0:lines[i].length+Number(i<lines.length-1)
    let group=[...section.titles,...ids]
    const total=items=>items.reduce((sum,i)=>sum+cost(i),0)
    if (total(group)>initialBudget && ids.length) group=ids
    const size=total(group)
    if (size>budget) continue
    for (const i of group) out.add(i+1)
    budget-=size
  }
  return selected.map(set=>[...set].sort((a,b)=>a-b))
}
