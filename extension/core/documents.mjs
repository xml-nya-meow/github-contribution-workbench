// Keep visible document line numbers stable for citations. In particular,
// examples, commented-out guidance and reference lists are not live policy.
export function visibleLines(text) {
  const lines=text.replace(/<!--[\s\S]*?(?:-->|$)/g, m=>m.replace(/[^\n]/g,' '))
    .split(/\r?\n/)
  let fence='',skip=false,blockIndent=null
  const rst=/^\.\.\s+_|^[=']{4,}\s*$/m.test(text)
  return lines.map((raw,i)=>{
    const line=raw.trim()
    if (rst && !fence && /^~{3,}$/.test(line) && lines[i-1]?.trim()) return raw
    const mark=line.match(/^(\x60{3,}|~{3,})/)?.[1]
    if (mark && (!fence || (fence[0]===mark[0] && mark.length>=fence.length))) fence=fence?'':mark
    if (mark || fence) return ''
    const indent=raw.length-raw.trimStart().length
    if (blockIndent!==null && indent>blockIndent) return ''
    if (line) blockIndent=null
    if (/^\.\. (?:code(?:-block)?|literalinclude|raw|example)::/.test(line) ||
        /^\.\.\s+(?![\w-]+::|_|\[)/.test(line)) { blockIndent=indent;return '' }
    if (/^#{1,6}\s/.test(line)) skip=/^#+\s+(references|examples|bibliography)\b/i.test(line)
    return skip ? '' : raw
  })
}

export const policyName=/^(?:(?:generative[-_]?)?(?:ai|llm)(?:[-_]?(?:tool|usage|use|assistance))?(?:[-_]?(?:policy|usage|guidelines|contributions?|rules))?|(?:developer|contribution)[-_]?(?:policy|rules)|(?:using[-_])?(?:ai|llm)[-_]tools?)\.(?:md|rst|txt)$/i
const guideName=/^(?:contribut(?:e|ing|or[-_]?guide|ion[-_]?(?:rules|guidelines))|submitting[-_]?(?:patches|pull[-_]?requests)|code[-_]changes|pr[-_]guide(?:[-_]authors)?|pull[-_]requests|work[-_]on[-_]issue)\.(?:md|rst|txt)$/i
const isGuide=path=>policyName.test(path.split('/').at(-1)) || guideName.test(path.split('/').at(-1))
const relevant=/\b(?:ai|llm|developer|contribut\w*)\b[\s_-]*(?:tool|policy|policies|guide|rules|docs|documentation)|contribut(?:ing|e)(?:\b|[_.])/i

function resolveLocal(dir,path) {
  if (!path || path.length>200 || /[^a-z0-9_./-]/i.test(path) || path.startsWith('//')) return
  const parts=path.startsWith('/') ? [] : [...dir]
  for (const part of path.split('/')) {
    if (!part || part==='.') continue
    if (part==='..') {
      if (!parts.length) return
      parts.pop()
    } else parts.push(part)
  }
  return parts.join('/')
}

// A document can suggest another local path. Only a fetch at the same
// commit can establish that the file actually exists. Never request its URL.
export function references(file,inventory=[]) {
  const paths=new Set(),outside=new Map()
  const sections=new Set()
  const dir=file.path.split('/').slice(0,-1)
  const lines=visibleLines(file.text)
  function add(path,base=dir) {
    const resolved=resolveLocal(base,path)
    if (resolved && resolved!==file.path && (isGuide(resolved) ||
      /^(?:docs?|guides?)\/(?:development|contributing)\/index\.(?:md|rst)$/i.test(resolved))) paths.add(resolved)
  }
  function consider(raw,label,line) {
    const href=raw.split('#')[0]
    if (!href || href.length>500 || /^\/\//.test(href)) return
    if (!href.startsWith('https://')) return add(href)
    let url
    try { url=new URL(href) } catch { return }
    if (url.username || url.password || url.port) return
    const blob=url.pathname.match(/^\/([^/]+\/[^/]+)\/blob\/([^/]+)\/(.+)$/)
    if (url.hostname==='github.com' && blob?.[1].toLowerCase()===file.repo.toLowerCase() &&
      (['main','master','HEAD',file.rev,file.branch].includes(blob[2])) && isGuide(blob[3])) {
      add(blob[3],[])
      return
    }
    const route=url.pathname.match(/\/(contribute|contributing|devel|development)(?:\/([\w-]+)(?:\.html?)?)?\/?$/)
    const names=file.repo.toLowerCase().split('/')
    const matchesProject=url.hostname.split('.').some(seg=>seg.length>2 && names.includes(seg))
    if (matchesProject && route && !file.inherited && ['guide','policy'].includes(file.type)) {
      // A published route can identify a section, never the contents of a policy.
      // Match only a checked-in guide in that exact documentation section.
      const [,section,slug='index']=route
      if (slug==='index' || isGuide(slug+'.md')) {
        sections.add(section)
        for (const item of inventory) {
          const m=item.match(/^docs?\/(?:(?:src|source)\/)?([\w-]+)\/([\w-]+)\.(md|rst|txt)$/)
          if (!m || m[1]!==section || !isGuide(item)) continue
          if (m[2]===slug || slug==='index' && /^(?:contribute|contributing)$/.test(m[2])) add(item,[])
        }
      }
    }
    if (!relevant.test(label+' '+url.pathname+' '+url.hostname) && !isGuide(url.pathname) && !(matchesProject && route)) return
    // Some documentation sites publish /docs/Guide.html from a checked-in
    // <owner>/docs/Guide.md. Try that local candidate only for matching hosts.
    const owner=file.repo.split('/')[0].toLowerCase()
    if (url.hostname.split('.')[0]===owner && /^\/docs\/[\w-]+\.html$/i.test(url.pathname)) {
      const source=owner+url.pathname.replace(/\.html$/i,'.md')
      if (isGuide(source)) add(source,[])
    }
    if (!outside.has(url.hostname) && outside.size<6) outside.set(url.hostname,{host:url.hostname,line})
  }
  let toc=false
  for (const [i,raw] of lines.entries()) {
    // A badge's image is not a policy source. Keep its outer link and label.
    const line=raw.slice(0,3500).replace(/!\[([^\]]*)\]\([^)\n]+\)/g,'$1')
    if (/^>/.test(line.trim())) continue
    if (/^\.\.\s+toctree::/.test(line)) toc=true
    else if (/^\S/.test(line)) toc=false
    if (toc && /^\s+[\w/-]+\s*$/.test(line)) add(line.trim()+'.rst')
    for (const m of line.matchAll(/\[([^\]\n]{1,180})\]\(([^)\s]{1,500})\)/g)) consider(m[2],m[1],i+1)
    for (const m of line.matchAll(/(?:\{doc\}|:doc:)\x60(?:[^<\x60]*<)?([\w./-]+)>?\x60/g)) add(m[1]+(file.path.endsWith('.rst')?'.rst':'.md'))
    for (const m of line.matchAll(/\x60{1,2}([\w./-]+\.(?:md|rst|txt))\x60{1,2}/gi)) {
      if (/(?:^|[\s/])(?:doc[s]?|guides?)\//i.test(m[1])) add(m[1],[])
      else add(m[1])
    }
    for (const m of line.matchAll(/(?:^|[\s<])(https:\/\/[^\s<>()\x60]+)/g)) consider(m[1].replace(/[.,]+$/,''),'',i+1)
  }
  return {paths:[...paths],outside:[...outside.values()],sections:[...sections]}
}
