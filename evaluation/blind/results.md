# What transferred to unfamiliar projects

Measured on 2027-01-02 UTC. The first run on the final six repositories matched **10 of 28** explicit decisions. A model reading the same seven documents independently matched **28 of 28**. The local detector missed the need for a maintainer invitation and a ban incorporated by quotation. Read the underlying contribution guide before working on a change. A sidebar invitation cannot establish PR eligibility.

## First exposure

One cell is one action in one repository. Each row uses the engine frozen before looking at that batch's labels or predictions. A–D then became development examples. We left the rule detector at 1633125 after opening E. The later display change labels every invitation as requiring a separate PR check. It does not repair the underlying classification. All scores below use the original reference labels.

| Sample | Frozen engine | Repos / files | Explicit / unknown | Exact | Anchored | Miss | Wrong | Extra | Exact via entry files | Model exact |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [A](A/policies.json) | 54bdc3f | 12 / 32 | 79 / 65 | 3 | 2 | 76 | 0 | 0 | 3 | 75 |
| [B](B/policies.json) | ab5ee7c | 12 / 32 | 76 / 68 | 20 | 17 | 50 | 6 | 1 | 12 | 62 |
| [C](C/policies.json) | 93d57cd | 8 / 10 | 39 / 57 | 8 | 7 | 28 | 3 | 1 | 8 | 33 |
| [D](D/policies.json) | 8188c18 | 8 / 8 | 31 / 65 | 11 | 10 | 17 | 3 | 0 | 11 | 29 |
| [E](E/policies.json) | 1633125 | 6 / 7 | 28 / 44 | 10 | 9 | 15 | 3 | 1 | 10 | 28 |

Exact, miss and wrong partition the explicit cells with all supplied files. Extra means a prediction on a reference unknown. The model used the same direct inputs. Anchors require an exact status and a citation within two lines in the primary file. A matching status can still hide a missing exception. Entry file scores simulate discovery on a partial inventory. They cannot measure live repository coverage. [Scoring details and commands](README.md) and [all 25 comparisons](matrix.json) include the silent cells, model errors, unresolved suggestions and missed paths.

### The same inputs at different revisions

Only the bold cells below are the preselected first runs. All values are exact counts with all documents supplied. Reading a row across isolates code changes on one sample. Later cells to the right of the bold entry are development replays. Earlier revisions were run retrospectively where necessary.

| Sample | 54bdc3f | ab5ee7c | 93d57cd | 8188c18 | 1633125 |
| --- | ---: | ---: | ---: | ---: | ---: |
| A / 79 | **3** | 79 | 78 | 78 | 78 |
| B / 76 | 1 | **20** | 67 | 67 | 67 |
| C / 39 | 0 | 8 | **8** | 24 | 26 |
| D / 31 | 0 | 11 | 11 | **11** | 28 |
| E / 28 | 0 | 10 | 10 | 10 | **10** |

Moving from the original extension to ab5ee7c helped on each later set. The next three rounds of work produced large replay improvements but no further exact gains on E. Even on A, keeping a significant-change discussion scoped cost a match against a reference marked mandatory. Neither the pooled replay score nor differences between unrelated batches estimate general accuracy.

### Baselines and limits

Independent model readers received the files, action vocabulary and status categories without the engine outputs or reference decisions. Separate model readers constructed the references. There was no independent human adjudication. Agreement can reflect shared model assumptions. The labels vary in whether a mandatory step triggered by a particular kind of change is marked *require* or *conditional*. For example, compare [xarray](B/policies.json) with [asciinema](E/policies.json). The two readers also differ on what counts as reviewing generated output. These are single readings, with no token, reading time or cost comparison.

A second baseline used [fixhunt's pinned classifier](../fixhunt.md) offline. It reported at least one signal in all 33 repositories with a marked AI action and in one of the other 13. The sequential first runs returned a non-unknown AI field in 16 of those 33 and none of the other 13. This is a coarse retrieval comparison. A mention can be unrelated to contribution policy. A headline cannot be scored as seven separate verdicts. On [E](E/fixhunt.json) the classifier signaled all four guides with AI rules, including a mention in PostgREST. The extension produced at least one AI verdict in three. No competitor source is redistributed.

Owners are disjoint across the 46 policy repositories and 11 task repositories. Unseen means excluded from earlier engine evaluation in this project. Projects can link to each other, share template language or be familiar from model training. The sample is small, English-language and enriched for policy text. See each group's selection notes. The original [ten questions](../first-run.md) and the directed checks are outside these counts.

## Why decisions failed

* **Finding a route.** In B the first engine could reach only 23 of 32 selected files. It lost eight otherwise matching decisions. A published site can have an equivalent source in a local documentation directory. The current reader checks matching local guide names under a constrained section at the pinned SHA, budgeting three extra directory listings. It never requests the external website. The final partial-inventory replay reaches 87 of 89 files. Two excluded documents in B are an issues guide and a nested README. No new rules are inferred from absence.
* **Subject, action and timing.** [ESLint](B/policies.json) asks for a check on existing assignees. That was mistaken for waiting to receive an assignment. [xarray](B/policies.json) treats opening a PR as a claim. A word match had converted that into an earlier prerequisite. The revised engine distinguishes those events. It also keeps a request for help reviewing code separate from a contributor's duty to check AI output. The latter confusion caused the extra verdict on [small-text](C/policies.json).
* **Conditions across sentences.** In [Swap](D/policies.json) a general tool invitation appears beside a required human safeguard. Previously only the invitation reached the coding verdict. Adjacent clauses now retain separate review evidence in either order. The counterexamples in [the brief tests](../../test/decision.test.mjs) keep reviewer-only sections separate.
* **Evidence versus abstention.** The supplemental passage finder returns one pointer at most per unknown action. On first exposure to D it located seven missed primary citations, two other passages for marked actions and four passages for unknown actions. On E the counts were two, three and one. They remain abstentions. The sidebar separates them from decisions, and the brief carries only bounded pointers. A noisy suggestion can still waste time.

### Final holdout error review

* [Commander.js lines 5–19](https://github.com/tj/commander.js/blob/6d7d1143f1a681dae2116f216cf255212a6208f8/CONTRIBUTING.md#L5-L19) invites comments and requires a maintainer invitation for PRs. The detector generalized the former and missed the latter. [Its policy](https://github.com/tj/commander.js/blob/6d7d1143f1a681dae2116f216cf255212a6208f8/AI_POLICY.md#L9-L13) also exposes missed restrictions on generation and human approval. A separate posting prohibition was detected.
* [PostgREST lines 3–9](https://github.com/PostgREST/postgrest/blob/e472f41185e53a5c7a2309f97c02fe803a597614/CONTRIBUTING.md#L3-L9) explicitly adopts a quoted policy. The quotation filter, intended to exclude illustrative examples, lost the operative prohibition across three actions. A better approach would link adoption statements to quotation spans and retain provenance. Blindly enabling every quote would admit counterexamples.
* [Asciinema line 56](https://github.com/asciinema/asciinema/blob/563c3a051aac68f43b93e0e022b8666427de1a3c/CONTRIBUTING.md#L54-L60) and [MicroPython lines 115–120](https://github.com/micropython/micropython/blob/f96cd97824d6b037593a27a8a39709ccb8df538b/CONTRIBUTING.md#L115-L120) restrict the scope of prior discussion. Both became general requirements. [Lodash lines 3–6](https://github.com/lodash/lodash/blob/2b5e6f7399a7b48005140b5d5c6bc6c0e62919a8/.github/CONTRIBUTING.md#L3-L6) asks for a search. A later reference to previous discussion triggered an unsupported requirement. Timing and action must be attached to the same clause.
* The next evaluation should separately label actor, action, trigger, force and exceptions, then test retrieval and interpretation independently. Require a fresh sample to show any gains. The current output is useful for navigation and rechecking, insufficient for authorization.

## PR relationships and live requests

The three sets contain 17 explicit closing intentions, 17 mentions and nine controls. On [A](A/pairs.md), [B](B/pairs.md) and [C](C/pairs.md) the respective first scores were 15/15, 14/16 and 12/12. The first release scores 39/43 overall. After recognizing a closing verb followed by a full same-repository issue URL, the final engine scores 43/43 including the two new URL cases in C. The tests verify intent, relationship and observed state for supplied excerpts. They cannot measure search recall, implementation overlap or actual automatic closure.

On 2027-01-02 UTC, anonymous checks of xarray at [8ae69e1](https://github.com/pydata/xarray/tree/8ae69e1f61d7c22c0270177cabdffaa16203f155) used one in-memory cache. This live snapshot differs from the earlier frozen B revision. The following client measurements used the source discovery change in 1790585. The issue listing used to select examples is outside the individual checks.

| Public task | Regular REST | Search | Raw | Reused | Elapsed |
| --- | ---: | ---: | ---: | ---: | ---: |
| [First #12255](https://github.com/pydata/xarray/issues/12255) | 10 | 1 | 7 | 0 | 4.891 s |
| [Next #12253](https://github.com/pydata/xarray/issues/12253) | 5 | 1 | 0 | 12 | 2.397 s |
| Recheck #12255 | 5 | 1 | 0 | 12 | 0.672 s |

Live scans also found the corresponding repository sources for ESLint and Matplotlib. External pages remained unverified. [Directed tests](../directed.mjs) cover linked Luanti and QEMU documents, plus Godot's visible external entry and separately supplied official policy. The [native panel harness](../browser.cjs) uses synthetic network responses and an intercepted clipboard write. It checks navigation, scope, PR retargeting, comparison, unresolved source pointers, a copied brief and recovery from a failed request. No comments or PRs were sent.
