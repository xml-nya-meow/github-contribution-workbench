import test from 'node:test'
import assert from 'node:assert/strict'
import { analyzeWork, candidates } from '../extension/core/work.mjs'

const repo = 'team/widget'
const branch = 'main'
const now = '2026-12-31T00:00:00Z'
const item = { number: 42, title: 'Missing border', state: 'open', updated_at: now }
const inspect = args => analyzeWork({ repo, branch, now, item, ...args })
const pull = (body, opts = {}) => ({
  number: 81, state: 'open', base: { ref: branch, repo: { full_name: repo } }, body, ...opts,
})
const hit = (name = repo) => ({
  number: 81, state: 'open', html_url: 'https://github.com/' + name + '/pull/81', pull_request: {},
})
const cross = issue => ({ event: 'cross-referenced', source: { type: 'issue', issue } })
const relation = (body, opts) => inspect({ pulls: [pull(body, opts)] }).related[0]?.relation

test('preserves state reasons, label names and current assignment independently of past events', () => {
  const result = inspect({
    item: {
      ...item, state: 'closed', locked: true, state_reason: 'not_planned',
      assignees: [{ login: 'someone' }], labels: ['help wanted', { name: 'bug' }],
    },
    timeline: [{ event: 'unassigned' }],
  })
  assert.deepEqual(result, {
    kind: 'issue', number: 42, title: item.title, updatedAt: now,
    state: 'closed', reason: 'not_planned', locked: true, draft: false,
    assignees: ['someone'], labels: ['help wanted', 'bug'],
    claims: [], related: [], commits: [], paths: [],
  })
})

test('a test merge SHA on a draft is not a merge event', () => {
  const pr = pull('Fixes #42', { merge_commit_sha: 'a'.repeat(40), draft: true })
  const result = inspect({ item: pr })
  assert.equal(result.kind, 'pull')
  assert.equal(result.state, 'open')
  assert.equal(result.draft, true)
  assert.equal(inspect({ item: { ...pr, state: 'closed', merged: true } }).state, 'merged')
  assert.equal(inspect({ item: { ...item, pull_request: { merged_at: now } } }).state, 'merged')
})

test('deduplicates by repository and number, prioritizing timeline references', () => {
  const other = hit('other/widget')
  const timeline = [null, cross(item), cross(other), cross(hit('TEAM/Widget'))]
  const search = [item, hit(), { number: 82, pull_request: {} }]
  assert.deepEqual(candidates(repo, timeline, search), [
    { repo: 'other/widget', number: 81 }, { repo: 'TEAM/Widget', number: 81 }, { repo, number: 82 },
  ])
  const result = inspect({ timeline, search, pulls: [pull('Resolves #42', { updated_at: now })] })
  assert.deepEqual(result.related.map(row => row.relation), ['reference', 'closing'])
  assert.equal(result.related[0].url, 'https://github.com/other/widget/pull/81')
  assert.equal(result.related[1].updatedAt, now)
})

test('records both a merged implementation and a closed attempt for the same issue', () => {
  const pulls = [
    pull('- [X] closes #42', { state: 'closed', merged_at: now }),
    pull('- [x] Closes #42', { state: 'closed', number: 82 }),
  ]
  assert.deepEqual(inspect({ pulls }).related.map(r => [r.number, r.state, r.relation]), [
    [81, 'merged', 'closing'], [82, 'closed', 'closing'],
  ])
})

test('closing syntax is specific to the issue, repo, description and default base', () => {
  for (const keyword of ['Closes:', 'closed', 'Close', 'fix', 'FIXES', 'fixed', 'Resolve', 'resolves', 'resolved']) {
    assert.equal(relation(keyword + ' #42.'), 'closing', keyword)
  }
  assert.equal(relation('Fixes #21, resolves Team/Widget#42'), 'closing')
  assert.equal(relation('This PR fixes #42'), 'closing')
  assert.equal(relation('Fixes #21. Related to #42.'), 'mention')
  assert.equal(relation('Fixes #42', { base: { ref: 'stable' } }), 'mention')
  assert.equal(relation('Fixes #42', { base: null, pull_request: {} }), 'mention')
  assert.equal(relation('Fixes team/widget#42', { base: { ref: 'main', repo: { full_name: 'other/widget' } } }), 'mention')
  assert.equal(relation('Fixes #42', { base: { ref: 'main', repo: { full_name: 'other/widget' } } }), undefined)
  assert.equal(relation('See https://github.com/team/widget/issues/42'), 'mention')
  const url='https://github.com/TEAM/widget/issues/42'
  assert.equal(relation('Resolves '+url),'closing')
  assert.equal(relation('Fixes: '+url),'closing')
  assert.equal(relation('Does not fix '+url),'mention')
  assert.equal(relation('Fixes '+url,{base:{ref:'next'}}),'mention')
  assert.equal(relation('Fixes '+url.replace('TEAM','other')),undefined)
  assert.equal(relation('Fixes '+url+'0'),undefined)
  assert.equal(relation('Other change', { title: 'Fixes #42' }), undefined)
})

test('ignores approximate numbers, other repositories, examples, unchecked tasks and hidden claims', () => {
  for (const body of [
    'Fixes #420', 'Fixes #42a', 'Fixes #42.5', 'Fixes team/other#42', 'Fixes https://foo.invalid/#42',
    '> Closes #42', '    Closes #42', '~~~md\nCloses #42\n~~~', '```txt\nCloses #42\n```',
    '`Closes #42`', '<pre>Fixes #42</pre>', '<!--\nFixes #42\n-->', '- [ ] Fixes #42', '"Fixes #42"',
  ]) assert.equal(relation(body), undefined, body)
  for (const body of ['Does not fix #42', 'This partially fixes #42', 'Fixes #42?', 'May fix #42']) {
    assert.equal(relation(body), 'mention', body)
  }
})

test('search-only hits need an exact reference, timeline events survive edited descriptions', () => {
  const search = [{ ...hit(), body: 'Fixes #420' }]
  assert.deepEqual(inspect({ search }).related, [])
  const timeline = [cross(hit())]
  assert.equal(inspect({ timeline, search, pulls: [pull('No longer relevant')] }).related[0].relation, 'reference')
  assert.deepEqual(inspect({ item: pull(''), timeline }).related, [])
})

test('possible claims are dated, stale at 30 days and retractable by the same author', () => {
  const comment = (id, body, login, at = now) => ({ event: 'commented', id, body, created_at: at, user: { login } })
  const old = '2026-12-01T00:00:00Z'
  const timeline = [
    comment(1, '/take', 'a', old), comment(2, '/untake', 'A'), comment(3, 'I’m working on this.', 'b', old),
    comment(4, 'Please assign me', 'c'), comment(5, '> I will take this', 'd'),
    comment(6, '/take', 'bot[bot]'), comment(7, 'I am not working on this', 'e'),
    comment(8, '/take', 'f', 'missing'), comment(9, 'I will take this', 'g'),
  ]
  const { claims, assignees } = inspect({ timeline })
  assert.deepEqual(assignees, [])
  assert.deepEqual(claims.map(c => [c.at, c.stale]), [[now, false], [now, false], [old, true]])
  assert.equal(claims[0].url, 'https://github.com/team/widget/issues/42#issuecomment-9')
})

test('commit links require a SHA and preserve the referencing repository', () => {
  const sha = 'a'.repeat(40)
  const event = { event: 'referenced', commit_id: sha, commit_url: 'https://api.github.com/repos/a/b/commits/' + sha }
  const timeline = [
    event, event, { event: 'committed', sha: 'abc' },
    { ...event, commit_id: 'b'.repeat(40) }, { ...event, commit_url: 'https://github.com.evil.invalid/a/b/commit/' + sha },
  ]
  assert.deepEqual(inspect({ timeline }).commits, [{ sha, url: 'https://github.com/a/b/commit/' + sha }])
})

test('code paths are bounded hints and exclude URLs, absolute paths and parent segments', () => {
  const body = '`src/line.ts:8` ./src/line.ts `test/one.test.ts` ../secret/a.py src/../tmp/b.rs /home/a.py https://example.org/foo/x.py .git/hooks/a.js'
  assert.deepEqual(inspect({ item: { ...item, body } }).paths, ['src/line.ts', 'test/one.test.ts'])
  const long = Array.from({ length: 100 }, (_, i) => 'src/file' + i + '.js').join(' ')
  assert.equal(inspect({ item: { ...item, body: long } }).paths.length, 8)
})

test('invalid sources cannot supply output links or request targets', () => {
  const bad = [
    { ...hit(), html_url: 'https://github.com.evil.invalid/team/widget/pull/81' },
    { ...hit(), html_url: 'https://github.com/team/../pull/81' },
    { ...hit(), number: 82 }, { ...hit(), repository_url: 'https://api.github.com/repos/other/widget' },
    { ...hit(), number: 0 }, { ...hit(), number: '81' }, null,
  ]
  assert.deepEqual(candidates(repo, bad.map(cross), bad), [])
  assert.throws(() => candidates('../a', [], []), TypeError)
  assert.throws(() => inspect({ item: hit('other/repo') }), TypeError)
  assert.throws(() => inspect({ item: { number: 1 } }), TypeError)
  assert.throws(() => inspect({ item: null }), TypeError)
  assert.deepEqual(inspect({ timeline: null, search: {}, pulls: [null] }).related, [])
})
