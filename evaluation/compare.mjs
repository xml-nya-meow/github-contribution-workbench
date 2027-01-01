// Run from evaluation/ with node compare.mjs INPUT_DIR. No network access.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {performance} from 'node:perf_hooks'
import {policy} from '../extension/core/policy.mjs'

// Keep the same denominator if later engine versions add more actions.
const keys = [
  'coding', 'prose', 'description', 'posting', 'disclosure', 'review',
  'assignment', 'claim', 'discussion', 'tests', 'label', 'access',
]

const inputs = [
  ['pandas.txt', 'agents', 'pandas-dev/pandas', 'b83d7d153b6dc6c7c101120cefc161b47d34b49a',
    'AGENTS.md', 'eb40e086e46bb667c0130942b7f17a49012aa185f856e43cbc7709cad085e415'],
  ['pandasGuide.txt', 'guide', 'pandas-dev/pandas', 'b83d7d153b6dc6c7c101120cefc161b47d34b49a',
    'doc/source/development/contributing.rst', '66b171e1ede9ed6e9f4f689f7412c9a5b61219a197b985ebec130ecb609ddbd0'],
  ['llvm.txt', 'policy', 'llvm/llvm-project', 'fe404658d9689f8efdd67eb0fefd7f1127774b26',
    'llvm/docs/AIToolPolicy.md', '775a1b853ea0e834511de37968cc664a81af71da3ae39c3f9d5b0e772fd98bd3'],
  ['qiskit.txt', 'guide', 'Qiskit/qiskit', '9ad9bd0b632f441f89349dda53954987a8744688',
    'docs/devguide/contributing.md', 'a6f1c673980aa509a165b9669b013a1205cbf85bdc0fe32f5396e392c17f74b3'],
  ['sugar.txt', 'readme', 'sugarlabs/musicblocks-v4', '5664f3c7427b7cb12447159b5a1fcb3ba76b64cc',
    'README.md', '1a6f80c2ca4e1fbdb212868e2552345dfa24e358b4dfe69b469940a07c0248bb'],
]

// Reference judgments for the pinned documents only. One check per action,
// with acceptable line anchors. A missing key means no explicit rule in scope.
// Entries are [status, local filename, anchor lines, optional label scope].
const reference = {
  'pandas-dev/pandas': {
    coding: ['conditional', 'pandasGuide.txt', [22, 39]],
    prose: ['forbid', 'pandasGuide.txt', [29, 40]],
    posting: ['forbid', 'pandas.txt', [8, 9]],
    disclosure: ['require', 'pandasGuide.txt', [26, 34, 46]],
    review: ['require', 'pandasGuide.txt', [27]],
    claim: ['require', 'pandasGuide.txt', [142, 167]],
    tests: ['require', 'pandasGuide.txt', [509, 511]],
  },
  'llvm/llvm-project': {
    coding: ['conditional', 'llvm.txt', [22, 49]],
    prose: ['conditional', 'llvm.txt', [16, 57]],
    description: ['forbid', 'llvm.txt', [14, 52]],
    posting: ['conditional', 'llvm.txt', [102]],
    disclosure: ['require', 'llvm.txt', [9, 38, 41]],
    review: ['require', 'llvm.txt', [7, 24]],
    label: ['forbid', 'llvm.txt', [110, 116], 'fix'],
  },
  'Qiskit/qiskit': {
    coding: ['conditional', 'qiskit.txt', [372]],
    prose: ['forbid', 'qiskit.txt', [357]],
    description: ['caution', 'qiskit.txt', [390]],
    posting: ['forbid', 'qiskit.txt', [338, 354]],
    disclosure: ['require', 'qiskit.txt', [328, 368]],
    review: ['require', 'qiskit.txt', [356]],
    label: ['forbid', 'qiskit.txt', [386], 'content'],
    tests: ['require', 'qiskit.txt', [289, 763]],
  },
  'sugarlabs/musicblocks-v4': {
    assignment: ['require', 'sugar.txt', [79]],
    discussion: ['conditional', 'sugar.txt', [82]],
    tests: ['require', 'sugar.txt', [94, 95]],
  },
}

const folder = process.argv[2]
if (!folder) throw new Error('Pass the input folder or --sources')
if (folder === '--sources') {
  for (const [name, , repo, rev, path] of inputs) {
    console.log(name, 'https://raw.githubusercontent.com/' + [repo, rev, path].join('/'))
  }
  process.exit(0)
}

const files = inputs.map(([name, type, repo, rev, path, digest]) => {
  const bytes = readFileSync(join(folder, name))
  assert.equal(createHash('sha256').update(bytes).digest('hex'), digest, 'Unexpected bytes for ' + name)
  return {name, type, repo, rev, path, scope: '', text: bytes.toString('utf8')}
})
const rounds = 11
const totals = {hit: 0, missed: 0, wrong: 0, unsupported: 0, silent: 0}
const results = {}
for (const [repo, expected] of Object.entries(reference)) {
  const docs = files.filter(f => f.repo === repo)
  const rules = policy(docs)
  const timings = []
  for (let i = 0; i < rounds; i++) {
    const start = performance.now()
    const rerun = policy(docs)
    timings.push(performance.now() - start)
    assert.deepEqual(rerun, rules)
  }
  const labeled = policy(docs, ['good first issue'])
  const checks = {}
  for (const key of keys) {
    const [want, name, lines, condition] = expected[key] || ['unknown']
    const {status, evidence} = rules[key]
    const cites = evidence.map(e => [e.file, e.line, e.end, e.effect, e.condition || ''])
    let result
    if (want === 'unknown') result = status === 'unknown' ? 'silent' : 'unsupported'
    else if (status === 'unknown') result = 'missed'
    else {
      const anchors = [[name, lines]]
      if (repo === 'pandas-dev/pandas' && key === 'disclosure') anchors.push(['pandas.txt', [10]])
      const anchored = evidence.some(e => e.effect === want && e.condition === condition &&
        e.repo === repo && anchors.some(([filename, points]) =>
          e.file === docs.find(f => f.name === filename).path && points.some(n => e.line <= n && e.end >= n)))
      const applicable = key !== 'label' || (!rules.label.applies && labeled.label.applies)
      result = status === want && anchored && applicable ? 'hit' : 'wrong'
    }
    totals[result]++
    checks[key] = {want, status, result, cites}
  }
  results[repo] = {
    characters: docs.reduce((n, doc) => n + [...doc.text].length, 0),
    median_ms: +timings.sort((a, b) => a - b)[Math.floor(rounds / 2)].toFixed(3),
    checks,
  }
}
console.log(JSON.stringify({node: process.version, rounds_after_warmup: rounds, totals, results}, null, 2))
