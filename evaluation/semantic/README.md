# Can shorter readings match full guides?

For a first reading, keep the full guides. On the ten pairs where selection actually removed material, excerpts reduced input by 30.6% and elapsed time by 13.7%. They retained only **23 of 77** decisions with the correct status, nearby evidence and all material qualifications according to a blinded reviewer. Direct reading retained **43 of 77**. Rechecking identical material can instead reuse the previous judgment with no additional model turn.

## What we compared

On 2027-01-02 we ran [the frozen protocol](protocol.md) with the engine and [reference sample at 144faa6](https://github.com/xml-nya-meow/github-contribution-workbench/tree/144faa6/evaluation/semantic). Two independent model readers selected and annotated 19 public documents from 12 previously unused owners. Eight sets include AI rules, four are workflow controls. See the [first](selection-1.md) and [second](selection-2.md) selection notes and [commits, digests, lines and labels](sample.json). The documents were fixed before predictions. Novelty applies to this evaluation, with no claim about training data.

Each repository received two fresh Codex CLI turns using gpt-6.3-astra at low effort, CLI 0.180.0-alpha.5.1. The same 13 questions, output schema, metadata and instructions went to both. One arm got all source lines, the other the bounded selection with headings and nearby text. Files were supplied directly, without document discovery, tools, labels, the pattern detector's opinions or task data. We alternated order within the two lists. All 24 turns completed serially without retries.

Of 156 action slots, 92 had an explicit reference and 64 were unknown. Matching silence is excluded from all positive counts. A status match requires the frozen category. A located finding has unique visible quotes pointing to the selected text. An anchor additionally requires the correct status and a citation within two lines of the primary reference in its file. For the strict measure, that anchor also needs a supported grade for the decision and its key conditions.

Three separate model reviewers each saw shuffled cards from four repositories, with both arms mixed, access to the pinned guides and the reference notes, and no arm labels. They checked actor, action, trigger, timing, scope and exceptions on every located finding. These are model judgments. There was no independent human adjudication. A single reference can undercount alternate support, and judges can disagree. We kept the original labels, including disputed ones.

## All 12 pairs

| Measure | Full | Excerpts |
| --- | ---: | ---: |
| Reference lines included | 92 | 73 |
| Correct statuses before location checks | 78 | 68 |
| Rows rejected during location checks | 7 | 2 |
| All located findings, including wrong statuses | 82 | 77 |
| Correct statuses with located citations | 72 | 67 |
| Missing / wrong / extra after checks | 11 / 9 / 1 | 15 / 10 / 0 |
| Correct status and supported, any cited line | 53 | 38 |
| Anchors | 68 | 59 |
| Anchors missing material conditions | 16 | 23 |
| **Strict matches** | **52** | **36** |
| All located findings graded supported / partial / contradicted / unclear | 58 / 24 / 0 / 0 | 39 / 37 / 1 / 0 |

| Cost, summed over all turns unless specified | Full | Excerpts |
| --- | ---: | ---: |
| Prompt characters (JS string length) | 298,343 | 111,365 |
| Actual input tokens, including cached | 171,042 | 124,591 |
| Cached input tokens | 0 | 0 |
| Output tokens, including reasoning | 10,880 | 8,884 |
| Reasoning output tokens | 18 | 28 |
| Total seconds | 290.91 | 255.68 |
| Median seconds per repository | 23.54 | 22.37 |
| Input + output tokens per anchor | 2,675.3 | 2,262.3 |
| Seconds per anchor | 4.28 | 4.33 |
| Input + output tokens per strict match | 3,498.5 | 3,707.6 |
| Seconds per strict match | 5.59 | 7.10 |

The 62.7% drop in prompt characters became a 27.2% drop in measured input tokens and a 12.1% drop in elapsed time. Fixed CLI context and variable generation time matter. At equal requirements for support the pooled cost rose 6.0% in tokens and 27.0% in time per strict match. Counted time includes selection, formatting, CLI startup, inference, cleanup and evidence verification. We include all calls in each numerator. Cached input and reasoning are subsets. No pricing is inferred.

Re-fetching the same pinned bytes once took 16.62 s separately. Both arms shared these inputs. Adding that one download to each independent workflow gives 307.53 s and 272.30 s respectively. This excludes live source discovery, offline grading, optional second opinions and user reading time. Repeating the experiment may give different results.

## Paired outcomes

Each score triple shows correct located statuses / anchors / strict matches. Times are rounded seconds.

| Repository | Lines kept | Gold | Full | Excerpts | Input tokens full → excerpts | Seconds full → excerpts |
| --- | ---: | ---: | --- | --- | ---: | ---: |
| numpy/numpy | 101/101 | 8 | 6/5/4 | 8/8/7 | 9730 → 9732 | 23.2 → 23.2 |
| envoyproxy/envoy | 122/470 | 8 | 7/7/5 | 5/5/1 | 14770 → 10829 | 26.4 → 22.0 |
| scikit-learn/scikit-learn | 159/1703 | 11 | 8/8/7 | 6/5/3 | 26741 → 10791 | 36.6 → 25.0 |
| ory/keto | 99/294 | 8 | 7/6/4 | 6/5/2 | 12112 → 10310 | 23.9 → 25.8 |
| pytest-dev/pytest | 136/647 | 11 | 8/8/7 | 5/3/1 | 15880 → 10829 | 26.0 → 22.7 |
| thunderbird-conversations/thunderbird-conversations | 51/51 | 7 | 6/6/5 | 6/6/6 | 9378 → 9376 | 21.3 → 19.7 |
| pola-rs/polars | 130/613 | 12 | 8/7/4 | 9/7/5 | 15954 → 10936 | 35.7 → 35.6 |
| nodejs/node | 141/853 | 11 | 9/8/6 | 7/6/1 | 18052 → 10782 | 36.2 → 24.8 |
| pydantic/pydantic | 62/285 | 5 | 4/4/4 | 5/5/4 | 12276 → 10294 | 19.8 → 17.9 |
| angular/angular | 59/260 | 4 | 3/3/1 | 4/4/1 | 11737 → 10085 | 17.7 → 13.6 |
| sphinx-doc/sphinx | 120/410 | 3 | 3/3/3 | 3/2/2 | 12170 → 10258 | 13.0 → 13.3 |
| etcd-io/etcd | 70/214 | 4 | 3/3/2 | 3/3/3 | 12242 → 10369 | 11.2 → 12.0 |

On the ten shortened inputs, excerpts won two, tied two and lost six on strict matches. They were faster on seven. Total input fell from 151,934 to 105,483, output from 9,344 to 7,356 and time from 246.4 to 212.8 s. Per strict match that was 3,751 → 4,906 tokens and 5.73 → 9.25 s. The two short controls retained every line and had identical user prompts within each pair. They still scored 9 vs 13 strict matches out of 15. Differences in these controls cannot be attributed to selection. One turn per arm and a deliberately enriched English sample cannot establish population accuracy or equivalence.

## Decisions that matter

| Reference category | Full status / strict | Excerpts status / strict |
| --- | ---: | ---: |
| Prohibitions (11) | 8 / 8 | 9 / 9 |
| Prior consultation (11) | 9 / 8 | 8 / 4 |
| Conditional rules (39) | 30 / 19 | 26 / 10 |

Categories overlap. Excerpts missed two bans entirely. A coarse risk flag counts an allow or free label on a restriction, even if the explanation contains a qualification. This happened once in the full arm and twice in the excerpt arm after location checks. In [Thunderbird Conversations](https://github.com/thunderbird-conversations/thunderbird-conversations/blob/465df87b07f61990f2d98d84774f4c701a1ecee2/CONTRIBUTING.md#L3-L12), both outputs mentioned generic caveats but left the important size and authorship thresholds out of the eligibility finding. The flag measures a label mismatch, without establishing that a user actually acted unsafely.

The following partitions the reference errors after location checks. Assign a missing primary first, then a raw abstention or wrong status, and finally loss of a correct status to verification.

| Error | Full | Excerpts |
| --- | ---: | ---: |
| Primary line omitted | 0 | 13 |
| Primary present, no finding | 4 | 5 |
| Primary present, wrong raw status | 10 | 7 |
| Primary present, correct status rejected | 6 | 0 |

* **Retrieval.** The selector missed the [scikit-learn automated submissions provision](https://github.com/scikit-learn/scikit-learn/blob/76b1df39352a650940f9e784fff3f1e9af030525/doc/developers/contributing.rst#L167-L170). It also skipped the [full test run in pytest](https://github.com/pytest-dev/pytest/blob/081609544fb54141c5e629d17a3e0b8c37641d03/CONTRIBUTING.rst#L367-L375). The excerpt response correctly marked testing required yet claimed a complete run was unspecified. That contradiction is invisible in the status score. Of 19 omitted primary lines, six still had a correct status. Alternate passages and chance can both produce this outcome.
* **Interpretation.** [Ory's verification requirement](https://github.com/ory/keto/blob/f50b4892b31d01d736720c7ec358db9a1bd3e724/CONTRIBUTING.md#L227-L238) was present. The excerpt coding finding compressed the conditions into generic responsible use. Conversely, [pytest's restriction on unattended PRs](https://github.com/pytest-dev/pytest/blob/081609544fb54141c5e629d17a3e0b8c37641d03/CONTRIBUTING.rst#L213-L218) was included and still elicited no posting finding from excerpts.
* **Label ambiguity.** For [NumPy public communication](https://github.com/numpy/numpy/blob/19f26db5eb625885d1eb63bf7de0070423ee2595/doc/source/dev/ai_policy.rst#L55-L59), both answers communicated the translation and grammar exceptions. Only one chose the frozen prohibition label. For [Node.js prior discussion](https://github.com/nodejs/node/blob/a6f5ace4b3a9af810646248e80dee825d23e9333/doc/contributing/pull-requests.md#L467-L471), the primary concerns taking over a stalled PR. A different trigger elsewhere can be valid and still miss the reference.
* **Verification.** Eight of nine rejected rows had at least one quote longer than the requested 140 characters. A bad supporting fragment rejects the whole finding. Some contained other mismatches too. The checks were unchanged. A future experiment could use predefined passage identifiers with exact source boundaries to remove the need to copy long quotations. That requires another unseen sample.

## Separate checks outside the comparison

The optional CLI audit asks a new Codex turn whether an already located claim follows from the quote and up to four surrounding lines on each side. It can recover nearby negation. It has no access to distant exceptions or actions the first turn never returned. It did not change any primary score.

A synthetic guide welcomed questions and required an invitation for PRs. The locator accepted three genuine substrings. The audit challenged two unrestricted permissions based on the welcome and a cropped verb phrase, and supported the invitation requirement. A fabricated fourth quote failed locally. The three audits used 25,589 input and 195 output tokens over 24.61 s. This small calibration cannot estimate the audit's reliability. In a live development check of [Commander.js](https://github.com/tj/commander.js/tree/6d7d1143f1a681dae2116f216cf255212a6208f8), the first network attempt failed. The successful excerpt run took 3.56 s for GitHub, 16.64 s for reading and 12.33 s for the additional audit of six findings. That second turn alone consumed 10,319 input and 235 output tokens.

After the comparison we made full reading the user default and added explicit in-memory reuse. Offline replay on a second download of the pinned documents reconstructed all 82 full and 77 excerpt findings and their links exactly. Preparing and locating them took about 64 and 31 ms respectively across 12 sets in one local run, excluding disk reads, network, UI and task refresh. Changing one file per trial prevented reuse in all 24 checks. Replaying a claim preserves the original error too. This measures work saved on an unchanged revisit only.

## Reproduction

Run `node evaluation/semantic/report.mjs` from the project root for paired deltas and totals from [the redacted records](results.json). Each row contains the reference, raw and verified status, selection flag, citation ranges, anchoring and, where applicable, the separate grade and review note. The original model text and third-party guides are excluded. The protocol and input files support new runs. Grading notes alone cannot independently reconstruct the original judgments.

Use a new local directory outside the checkout. The fetch step verifies the public files by SHA-256. The run step makes **24 model calls** using the signed-in CLI, subject to availability and account limits. It stores untrusted local answers. Do not commit the scratch directory.

```sh
node evaluation/semantic/fetch.mjs ../corpus
node evaluation/semantic/run.mjs evaluation/semantic/sample.json ../corpus ../trials --run
node evaluation/semantic/recheck.mjs ../corpus ../trials
node evaluation/semantic/blind-review.mjs ../trials 1
node evaluation/semantic/blind-review.mjs ../trials 2
node evaluation/semantic/blind-review.mjs ../trials 3
```

Give separate readers only their `../review-N/cards.json` and corresponding originals. Keep assignment maps private. For each group, save `grades.json` beside its cards as an array with one object per ID, for example `{"id":"card-id","grade":"partial","note":"Omitted a required step before submission."}`. Use supported for complete direct support, partial for omitted material conditions, contradicted for an opposite claim or unsafe permission, unclear for inadequate or unrelated evidence. Then run the following.

```sh
node evaluation/semantic/publish.mjs ../trials ../new-results.json
node evaluation/semantic/report.mjs ../new-results.json
```
