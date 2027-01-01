const list = value => Array.isArray(value) ? value : []
const text = value => typeof value === 'string' ? value : ''
const positive = n => Number.isSafeInteger(n) && n > 0
const timestamp = s => text(s) && Number.isFinite(Date.parse(s)) ? s : null
const validRepo = name => /^[a-z0-9][a-z0-9-]{0,38}\/(?!\.{1,2}$)[\w.-]{1,100}$/i.test(text(name))
const same = (a, b) => a.toLowerCase() === b.toLowerCase()
const key = ({ repo, number }) => repo.toLowerCase() + '#' + number

// Derive canonical links from REST identities. A timeline PR can be in another repo.
function identity(row, fallback) {
  if (!positive(row?.number)) return null
  const names = [row.base?.repo?.full_name, row.repository?.full_name]
  const links = [row.html_url, row.pull_request?.html_url, row.pull_request?.url, row.url]
  for (const link of links) {
    if (link == null) continue
    const match = text(link).match(/^https:\/\/(?:github\.com\/|api\.github\.com\/repos\/)([\w.-]+\/[\w.-]+)\/(?:pulls?|issues)\/(\d+)$/i)
    if (!match || Number(match[2]) !== row.number) return null
    names.push(match[1])
  }
  if (row.repository_url != null) {
    const match = text(row.repository_url).match(/^https:\/\/api\.github\.com\/repos\/([\w.-]+\/[\w.-]+)$/i)
    if (!match) return null
    names.push(match[1])
  }
  const repo = names.find(name => name != null) ?? fallback
  if (!validRepo(repo) || names.some(name => name != null && (!validRepo(name) || !same(name, repo)))) return null
  return { repo, number: row.number }
}

function isPull(row) {
  return !!(row?.pull_request || row?.base?.ref || /\/pull\/\d+$/.test(text(row?.html_url)))
}

function collect(repo, timeline, search, pulls) {
  const found = new Map()
  function add(row, source) {
    if (!isPull(row)) return
    const id = identity(row, source === 'timeline' ? null : repo)
    if (!id) return
    const previous = found.get(key(id))
    if (previous && source === 'search') return
    found.set(key(id), {
      id, row,
      referenced: source === 'timeline' || !!previous?.referenced,
    })
  }
  for (const e of list(timeline)) if (e?.event === 'cross-referenced') add(e.source?.issue, 'timeline')
  for (const row of list(search)) add(row, 'search')
  for (const row of list(pulls)) add(row, 'detail')
  return [...found.values()]
}

export function candidates(repo, timeline, search) {
  if (!validRepo(repo)) throw new TypeError('Invalid repository')
  return collect(repo, timeline, search).map(entry => entry.id)
}

function stateOf(row) {
  // GitHub can populate merge_commit_sha with a test merge on an open PR.
  if (isPull(row) && (row.merged === true || timestamp(row.merged_at) || timestamp(row.pull_request?.merged_at))) return 'merged'
  return ['open', 'closed'].includes(row.state) ? row.state : null
}

// Recognize a narrow subset of Markdown. Examples and quotations are poor evidence of intent.
function* prose(body) {
  let fence = ''
  const visible = text(body).replace(/<!--[\s\S]*?(?:-->|$)|<(pre|code|blockquote)\b[^>]*>[\s\S]*?(?:<\/\1>|$)/gi, ' ')
  for (let line of visible.split(/\r?\n/)) {
    if (fence) {
      if (line.trim().startsWith(fence)) fence = ''
      continue
    }
    if (/^(?: {4}|\t|\s*>)/.test(line)) continue
    const start = line.match(/^ {0,3}(\x60{3,}|~{3,})/)
    if (start) {
      fence = start[1]
      continue
    }
    line = line.replace(/\x60+[^\x60]*\x60+|"[^"]*"|“[^”]*”/g, ' ')
      .trim().replace(/^(?:[-+*]|\d+[.)])\s+/, '')
    if (!line.startsWith('[ ]')) yield line.replace(/^\[[xX]\]\s+/, '')
  }
}

const intent = /(?:^|[,;]\s*)(?:this(?: (?:pr|pull request|patch|change))? )?(?:close[sd]?|fix(?:es|ed)?|resolve[sd]?):?$/i
const uncertain = /[?]|\b(?:not|never|no|partially|partly|might|may|could|would|example)\b|n['’]t\b/i

function relation(row, id, target, branch, issue) {
  const local = same(id.repo, target.repo)
  const onDefault = issue && local && !!branch && row.base?.ref === branch
  let result = null
  for (const line of prose(row.body)) {
    const mayClose = onDefault && !uncertain.test(line)
    const refs = /(?:^|[\s([])(?:https:\/\/github\.com\/([\w.-]+\/[\w.-]+)\/issues\/|(?:([\w.-]+\/[\w.-]+))?#)([1-9]\d*)(?=$|[\s,;:!?)\]*]|\.(?!\w))/gi
    for (const match of line.matchAll(refs)) {
      if (Number(match[3]) !== target.number || !same(match[1] || match[2] || id.repo, target.repo)) continue
      result = 'mention'
      if (!mayClose || match[1]) continue
      const prefix = line.slice(0, match.index).trimEnd()
      if (intent.test(prefix)) return 'closing'
    }
  }
  return result
}

function relatedWork(input, target, issue) {
  const { repo, timeline, search, pulls, branch } = input
  const related = []
  for (const { row, id, referenced } of collect(repo, timeline, search, pulls)) {
    if (key(id) === key(target)) continue
    const state = stateOf(row)
    const match = relation(row, id, target, branch, issue)
    if (!state || (!match && !referenced)) continue
    related.push({
      ...id, state, relation: match || 'reference',
      url: 'https://github.com/' + id.repo + '/pull/' + id.number,
      updatedAt: timestamp(row.updated_at),
    })
  }
  return related
}

// Age is a display hint. Even a fresh claim is only a comment, never an assignment.
const OLD_CLAIM = 30 * 24 * 60 * 60 * 1000
const claimPhrases = [
  /^\/(?:take|assign(?: @me)?|claim)\s*$/i,
  /^i(?:['’]m| am) working on (?:this|it)\b/i,
  /^i(?:['’]ll| will) (?:take|work on|handle) (?:this|it)\b/i,
  /^i(?:['’]d| would) like to work on (?:this|it)\b/i,
  /^please assign (?:this(?: issue)? to )?me\b/i,
  /^我(?:来|正在)(?:处理|修复|认领)这个/,
]

function claims(timeline, url, now) {
  const byAuthor = new Map()
  const comments = list(timeline).filter(e => e?.event === 'commented' && timestamp(e.created_at))
    .sort((a, b) => Date.parse(a.created_at) - Date.parse(b.created_at))
  for (const e of comments) {
    const user = text(e.user?.login ?? e.actor?.login).toLowerCase()
    if (!positive(e.id) || e.user?.type === 'Bot' || user.endsWith('[bot]')) continue
    const author = user || e.id
    for (const line of prose(e.body)) {
      if (/^\/(?:untake|unassign|unclaim)\s*$/i.test(line)) {
        byAuthor.delete(author)
      } else if (claimPhrases.some(pattern => pattern.test(line))) {
        const age = Date.parse(now) - Date.parse(e.created_at)
        byAuthor.set(author, { url: url + '#issuecomment-' + e.id, at: e.created_at, stale: !(age >= 0 && age < OLD_CLAIM) })
      }
    }
  }
  return [...byAuthor.values()].reverse()
}

function commits(repo, timeline) {
  const seen = new Map()
  for (const e of list(timeline)) {
    if (!['referenced', 'committed', 'merged', 'closed'].includes(e?.event)) continue
    const sha = text(e.commit_id ?? e.sha).toLowerCase()
    if (!/^[a-f0-9]{40}$/.test(sha)) continue
    const link = e.commit_url ?? e.html_url
    let origin = repo
    if (link != null) {
      const match = text(link).match(/^https:\/\/(?:api\.github\.com\/repos\/|github\.com\/)([\w.-]+\/[\w.-]+)\/commits?\/([a-f0-9]{40})$/i)
      if (!match || !validRepo(match[1]) || !same(sha, match[2])) continue
      origin = match[1]
    }
    const url = 'https://github.com/' + origin + '/commit/' + sha
    seen.set(url.toLowerCase(), { sha, url })
  }
  return [...seen.values()]
}

// Candidate paths from prose only. Existence and relevance must be checked independently.
function paths(body) {
  const found = new Set()
  const pattern = /(?:^|[\s(\x60"'])(?:\.\/)?((?:[\w.-]+\/)+[\w.-]+\.[a-z0-9]{1,12})(?=$|[\s)\x60"',;:]|#L\d|\.(?!\w))/gi
  for (const [, path] of text(body).matchAll(pattern)) {
    if (path.length > 240 || path.split('/').some(part => /^(?:\.{1,2}|\.git)$/i.test(part))) continue
    found.add(path)
    if (found.size === 8) break
  }
  return [...found]
}

export function analyzeWork(input) {
  const { repo, item, timeline, now } = input
  const target = identity(item, repo)
  if (!target || !validRepo(repo) || !same(target.repo, repo) || !stateOf(item)) throw new TypeError('Invalid GitHub issue or pull request')
  const kind = isPull(item) ? 'pull' : 'issue'
  const url = 'https://github.com/' + repo + '/' + (kind === 'pull' ? 'pull' : 'issues') + '/' + item.number
  return {
    kind, number: item.number, title: text(item.title), state: stateOf(item),
    reason: text(item.state_reason) || null, locked: item.locked === true, draft: item.draft === true,
    updatedAt: timestamp(item.updated_at),
    labels: list(item.labels).map(l => text(l?.name ?? l)).filter(Boolean),
    assignees: list(item.assignees).map(a => text(a?.login)).filter(Boolean),
    claims: claims(timeline, url, now),
    related: relatedWork(input, target, kind === 'issue'),
    commits: commits(repo, timeline),
    paths: paths(item.body),
  }
}
