const reserved = new Set('about account apps codespaces collections contact dashboard discussions enterprises events explore features gist issues login marketplace new notifications orgs organizations pricing pulls search security sessions settings signup sponsors stars teams topics trending users watch'.split(' '))

export function validRepo(name) {
  const [owner, project, ...extra] = String(name).split('/')
  return !extra.length && !reserved.has(owner.toLowerCase()) &&
    /^[a-z0-9][a-z0-9-]{0,38}$/i.test(owner) && !!project &&
    /^[a-z0-9_.-]{1,100}$/i.test(project) && !/^\.{1,2}$/.test(project)
}

export function parseTarget(value) {
  let url
  try { url = new URL(value) } catch { return null }
  if (url.origin !== 'https://github.com' || url.username || url.password) return null
  const match = url.pathname.match(/^\/([^/]+\/[^/]+)(?:\/(issues|pull)\/([1-9]\d*)(?:\/(files|commits|checks|changes))?)?\/?$/)
  if (!match || !validRepo(match[1]) || (match[4] && match[2] !== 'pull')) return null
  const [,repo,route,n] = match
  if (n && !Number.isSafeInteger(Number(n))) return null
  const kind = route === 'issues' ? 'issue' : route ? 'pull' : 'repo'
  return {repo,kind,number:n ? Number(n) : null,url:'https://github.com/' + repo + (n ? '/' + route + '/' + n : '')}
}

export function directories(scope = '') {
  if (!scope) return ['']
  const parts = scope.split('/')
  if (parts.length > 6 || parts.some(s => !/^[\p{L}\p{N}_.@+-]{1,80}$/u.test(s) || /^\.{1,2}$/.test(s))) {
    throw new Error('请填写仓库内的相对目录，最多六层，例如 src/core')
  }
  return ['', ...parts.map((_,i) => parts.slice(0,i+1).join('/'))]
}
