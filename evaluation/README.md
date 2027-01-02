# Acceptance record · 0.1.0

The [per-repository comparison](comparison/retention.md) checks when cumulative input and elapsed time both fell while the same correct judgments retained their support. It uses the three frozen studies below.

The [final comparison](followup/README.md) covers three new projects and nine issues after changing how interrupted readings resume. A [live check](followup/discovery.md) shows what was available outside the fixed source set and why an unchecked guide can block reuse.

The [long-guide comparison](continued/README.md) covers six projects and eighteen issues with both readers keeping the same thread. Run `node evaluation/comparison/build.mjs comparison.html --all` from the root to inspect the three studies separately in a standalone Chinese report.

For the current Codex workflow, see the [incremental reading and multi-issue comparison](incremental/README.md), its [live and historical controls](incremental/checks.md) and [replay instructions](incremental/replay.md). The [earlier ten-project test](numbered/README.md) resent all text after a request. The [original semantic comparison](semantic/README.md) used copied quotes.

For the subsequent main branch, see [the five sequential evaluations](blind/results.md), including the final unseen sample, model baseline, errors, fixed-commit checks and updated request counts. The measurements below describe 0.1.0.

Runs on 2027-01-01 UTC. All remote reads below were anonymous. Issue data is mutable. Repeating a query can give a different answer.

## Public checks

The live Node run used one in-memory cache, one process and the same pandas default-branch revision [b83d7d1](https://github.com/pandas-dev/pandas/tree/b83d7d153b6dc6c7c101120cefc161b47d34b49a). Request counts are client calls. Search is also a REST endpoint, shown separately because it has a separate budget.

| Order | Target | Ordinary API | Search | Raw files | Cache hits | Wall time |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| First | [#72622](https://github.com/pandas-dev/pandas/issues/72622) | 12 | 1 | 5 | 0 | 8.724 s |
| Same repository | [#72289](https://github.com/pandas-dev/pandas/issues/72289) | 7 | 1 | 0 | 9 | 3.212 s |
| Recheck | [#72622](https://github.com/pandas-dev/pandas/issues/72622) | 8 | 1 | 0 | 9 | 0.932 s |

The first and third checks found [#72650](https://github.com/pandas-dev/pandas/pull/72650) merged and [#72654](https://github.com/pandas-dev/pandas/pull/72654) closed unmerged, both with closing language. [#73339](https://github.com/pandas-dev/pandas/pull/73339) was an open mention. For #72289 the check distinguished [#72292](https://github.com/pandas-dev/pandas/pull/72292) (open closing intent) from [#72505](https://github.com/pandas-dev/pandas/pull/72505) (merged mention). These examples do not measure recall for all duplicate changes.

Two earlier live source-only checks skipped the project metadata request. LLVM exposed a three-hop policy chain with 5 API and 5 raw reads. GitHub's gitignore project yielded its own contribution guide and the account conduct file with 5 API and 3 raw reads. Check [P2 and P5](../docs/cases.md). The LLVM run also exposed a false positive about a limited class of contributions, [fixed in de3ebdf](https://github.com/xml-nya-meow/github-contribution-workbench/commit/de3ebdf54e5490a54c4b18bf0a7cb9495153888e). A full scikit-image project run after adapting the parser used 5 API and 4 raw requests.

To repeat the live sequence, allow for [GitHub rate limits](https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api). The command reads three public issues in sequence and prints only summary fields.

```sh
node evaluation/live.mjs https://github.com/pandas-dev/pandas/issues/72622 https://github.com/pandas-dev/pandas/issues/72289 https://github.com/pandas-dev/pandas/issues/72622
```

## Replays

* [Offline comparison](comparison.md) covers fixhunt, a direct model reading and the original parser on four known projects. At 1927543 the matrix found 24 of 25 expected signals and 23 silent cells. The revised detector found 25 of 25 with 23 silent cells on the same inputs. This only checks coarse signals and anchors on development data.
* [First unseen results](first-run.md) were much weaker. One partial answer and nine misses across ten questions. Later improvements to these examples do not constitute a new blind test.
* `node evaluation/replay.mjs` reads fixed public raw files, checks that the [Music Blocks conflict](../docs/cases.md) disappears across revisions and follows the LLVM and scikit-image guides. The LLVM input had 95,849 Unicode characters. The default task-free brief had 603 characters, with a placeholder date. Scikit-image had 11,770 and 774 respectively. The output omits most details. Human reading time, actual model tokens, developer time saved and merge outcomes were not measured.
* `npm test` runs the offline Node checks. Cases include budget exhaustion, partial data, directory scope, issue state, references, rechecks and brief contents. No test publishes or claims work.

## Browser entry point

A disposable Chrome for Testing 156.0.8078.4 profile on Windows loaded the unpacked extension. A test click in a temporary extension tab requested the real side panel, verified with the SIDE_PANEL extension context. On the live [pandas issue](https://github.com/pandas-dev/pandas/issues/72622), the panel detected the target, loaded 14 source paths and three related PRs in 7.4 seconds, generated an 866-character brief and fit a 360-pixel-wide panel without horizontal overflow. This was an intermediate build before secondary reasons were collapsed.

`node evaluation/browser.cjs` runs the repeatable native-panel test with synthetic GitHub responses. It requires Playwright and Chrome for Testing. Provide an external Playwright installation via PLAYWRIGHT_MODULE and a browser executable via CHROMIUM_PATH or use Playwright's Chromium. The recorded run used Playwright 1.62.1. It checks repository, issue and PR navigation, an in-flight page change, a link to a line number, form persistence, a changed assignment, offline failure and the copy handler. Clipboard writes are stubbed. The harness checks the toolbar behavior setting but does not click the physical browser toolbar. Regular Chrome, Edge, physical clipboard behavior, store installation and human usability are unverified.
