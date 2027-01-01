import { directories } from './target.mjs'

export const inheritable = ['guide','conduct','pullTemplate','issueTemplate']
const locations = ['.github/', '', 'docs/']

function classify(path) {
  const p = path.toLowerCase()
  if (/^\.github\/issue_template\/[^/]+\.(md|ya?ml)$/.test(p)) return ['issueTemplate',0]
  for (const [index,dir] of locations.entries()) {
    if (!p.startsWith(dir)) continue
    const file = p.slice(dir.length)
    if (/^contributing(?:\.[a-z0-9]+)?$/.test(file)) return ['guide',index]
    if (/^code_of_conduct(?:\.[a-z0-9]+)?$/.test(file)) return ['conduct',index]
    if (/^pull_request_template(?:\.md|\.txt|\/[^/]+\.md)?$/.test(file)) return ['pullTemplate',index]
    if (/^issue_template\.md$/.test(file)) return ['issueTemplate',index]
    if (/^readme(?:\.[a-z0-9]+)?$/.test(file)) return ['readme',index]
    if (/^(?:license|licence|copying)(?:\.[a-z0-9]+)?$/.test(file)) return ['license',index]
    if (/^(?:ai[-_]?policy|aitoolpolicy|ai[-_]?usage|ai)(?:\.md|\.rst|\.txt)$/.test(file)) return ['policy',index]
  }
}

// A source index is the inventory at one commit. Never substitute an owner
// default when a failed listing might hide a project override.
export function selectSources(local, defaults, scope = '') {
  const dirs = directories(scope)
  const result = []
  function collect(index, inherited) {
    if (!index) return
    const groups = new Map()
    for (const path of index.files) {
      const dir = path.slice(0, Math.max(0,path.lastIndexOf('/')))
      const agent = path === (dir ? dir+'/' : '') + 'AGENTS.md' && dirs.includes(dir)
      const [type,rank] = agent ? ['agents',0] : classify(path) || []
      if (!type || (inherited && !inheritable.includes(type))) continue
      if (!groups.has(type)) groups.set(type,[])
      groups.get(type).push({type,rank,path,inherited,repo:index.repo,rev:index.rev,scope:agent ? dir : ''})
    }
    for (const [type,items] of groups) {
      if (inherited && (!local.complete || !index.complete || result.some(f => f.type === type))) continue
      const best = Math.min(...items.map(f => f.rank))
      for (const file of items) {
        if (file.rank === best || ['license','policy'].includes(type)) result.push(file)
      }
    }
  }
  collect(local,false)
  collect(defaults,true)
  return result
}

export function sourceUrl(file, start, end) {
  const path = file.path.split('/').map(encodeURIComponent).join('/')
  const anchor = start ? '#L' + start + (end > start ? '-L'+end : '') : ''
  return 'https://github.com/'+file.repo+'/blob/'+file.rev+'/'+path+anchor
}
