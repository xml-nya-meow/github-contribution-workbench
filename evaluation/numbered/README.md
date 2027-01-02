# Numbered evidence and on-demand reading

**Read the full guides first.** The on-demand approach did not save time or input on these ten repositories. In every case where we withheld text, Codex requested a full second turn. A smaller first prompt provided no savings once we included the cost of that request.

## Design

On 2027-01-02 we used the [frozen protocol](protocol.md) and [reader at 6517484](https://github.com/xml-nya-meow/github-contribution-workbench/tree/6517484/extension/core). Two separate model readers selected and annotated the [first](selection-1.md) and [second](selection-2.md) sets without seeing predictions. We opened the new material after freezing the reader and published the [sample and reference labels at 44dbeaa](https://github.com/xml-nya-meow/github-contribution-workbench/blob/44dbeaa/evaluation/numbered/sample.json) before prediction. The previous 12 repositories were used only for regression. All 92 of their primary locations were recoverable in the initial selection.

The new set covers 10 distinct owners and 12 documents, with 8 AI policy cases and 2 workflow controls. Of 130 action slots, 64 have explicit references. The other 66 are unknown within these documents. There are 339 annotated positions across actions, including 234 conditions and 41 exceptions. Positions may repeat across actions. Novelty refers to project evaluation history. We cannot determine training overlap.

In both arms, a fresh Codex CLI 0.180.0-alpha.5.1 process ran gpt-6.3-astra at low effort on fixed public text without tools or prior answers. Direct reading received the entire set of numbered paragraphs, including fenced examples. The initial on-demand input retained headings, topic sections and nearby material. Both arms used identical action definitions, JSON schema, IDs and instructions. This isolates the reading strategy. It does not compare numbering with a free-form summary or with the previous sample's quote copying.

A request for more context caused a new independent call with the full prompt. The model had no access to its earlier deliberation. We measured indexing, selection, formatting, both CLI launches where applicable, generation, cleanup and local validation. The 28 calls completed serially with no retries. A shared byte-verified download took 3.05 s separately. Including that download once per workflow would give 244.74 s and 344.11 s. Live repository discovery, optional audits, subsequent grading and human time are outside the comparison.

## What it cost

| Metric | Direct full text | On demand |
| --- | ---: | ---: |
| First prompt characters summed across projects | 166,696 | 133,062 |
| All prompt characters including rereads | 166,696 | 289,023 |
| Calls | 10 | 18 |
| Input tokens including cache | 124,113 | 219,592 |
| Cached input tokens | 0 | 16,221 |
| Output tokens including reasoning | 7,923 | 8,068 |
| Reasoning tokens | 0 | 67 |
| Elapsed seconds | 241.69 | 341.06 |
| Median seconds per project | 20.05 | 26.96 |
| Input plus output tokens per strict match | 5,501.5 | 8,431.9 |
| Seconds per strict match | 10.07 | 12.63 |

The first materials were 20.2% shorter by JavaScript string length. The measured input grew **76.9%**. Even subtracting cached input from both totals leaves a 63.9% increase. Total time grew **41.1%**. Per strict match, tokens rose 53.3% and elapsed time rose 25.4%. These are usage and time, with no inference about prices. We stored paired totals, without attributing individual tokens or seconds to the preliminary request in each two-turn run.

## Accuracy and what the evidence supports

Three independent model reviewers checked 117 shuffled, located claims against the originals. Each saw both arms for their assigned repositories, with mode, usage, selection and order hidden. They checked scope, timing, prerequisites and exceptions. A strict match requires the frozen status, a citation within two lines of the primary point and a supported grade. Missing decisions count against the 64 explicit references. A complete exception can be expressed in any field. The separate exception metric includes missing findings in its denominator.

| Metric | Full | On demand |
| --- | ---: | ---: |
| Exact status before location checks | 44/64 | 45/64 |
| Rejected rows | 7 | 7 |
| All located claims including other statuses | 60 | 57 |
| Located claims graded supported / partial | 40 / 20 | 42 / 15 |
| Correct status with a nearby citation | 37/64 | 38/64 |
| Missing / wrong / extra after checks | 8 / 19 / 4 | 11 / 15 / 4 |
| Correct status and anchor but incomplete | 13 | 11 |
| **Strict matches** | **24/64** | **27/64** |
| Strict with all annotated positions cited exactly | 23/64 | 26/64 |
| Actions with exceptions, complete / incomplete / no located finding | 14 / 2 / 6 | 13 / 1 / 8 |
| Strict among actions with exceptions | 5/22 | 7/22 |
| Strict among prohibitions | 1/3 | 1/3 |
| Strict among prior consultation rules | 2/7 | 3/7 |
| Strict among conditional statuses | 6/31 | 8/31 |
| Allow or free label on a reference restriction | 1 | 1 |

The initial selector retained 64/64 primary points, 230/234 conditions and 41/41 exception points. It covered all required locations for 62/64 actions. After rereading, both arms had every annotated position. The final citations reached 55 vs 53 primary positions, 169 vs 160 conditions and 28 vs 25 exceptions. Presence in the input does not establish that the model used a fact.

All final prompts were identical within their pairs. The three additional strict matches cannot be credited to selection. One run per arm cannot separate model variation from order or service latency. No non-inferiority claim is warranted. The purposive English sample overrepresents visible policies. Model grading and single-category references can be wrong, particularly when a triggered obligation could be described as either required or conditional.

## Paired outcomes

Scores show verified categories / strict matches. The two short controls are marked same. No shortened input ended in a final decision without a reread.

| Repository | References | Route | Full | Demand | Input tokens | Seconds |
| --- | ---: | --- | ---: | ---: | ---: | ---: |
| ggml-org/llama.cpp | 9 | reread | 5/3 | 5/4 | 16226 → 29770 | 42.54 → 114.17 |
| storybookjs/storybook | 7 | reread | 5/4 | 5/4 | 14105 → 25986 | 22.26 → 22.58 |
| immerjs/immer | 4 | same | 3/2 | 2/2 | 9418 → 9420 | 15.87 → 10.73 |
| SeleniumHQ/selenium | 8 | reread | 6/5 | 6/5 | 12733 → 24305 | 19.94 → 26.20 |
| django/django | 8 | reread | 4/1 | 4/2 | 14349 → 28253 | 49.17 → 41.17 |
| temporalio/sdk-dotnet | 6 | reread | 3/2 | 4/3 | 12722 → 25256 | 19.00 → 26.22 |
| date-fns/date-fns | 2 | same | 2/1 | 2/1 | 10007 → 10007 | 13.00 → 7.58 |
| TanStack/router | 7 | reread | 4/2 | 4/2 | 11256 → 21595 | 20.16 → 27.70 |
| keras-team/keras | 8 | reread | 3/2 | 3/2 | 12973 → 24558 | 24.88 → 34.59 |
| webpack/webpack | 5 | reread | 2/2 | 3/2 | 10324 → 20442 | 14.88 → 30.11 |

For the eight rereads alone, input rose from 104,688 to 200,165 tokens and time rose from 212.82 to 322.74 seconds. Seven took longer. The llama.cpp pair accounts for about 72 seconds of the pooled 99-second increase. No repository used fewer input tokens on demand. The two controls both ran faster on the second strategy despite essentially identical input, illustrating the variance.

## Failure analysis

* **Omitted evidence.** The initial gaps comprised one [Selenium setup line](https://github.com/SeleniumHQ/selenium/blob/5ced56eebff50f8827e0da4fdc73f4c63e4e09e9/CONTRIBUTING.md#L89-L93) and three [TanStack Router test commands](https://github.com/TanStack/router/blob/7d0c668aa25625fa5e4a7c66cbe9e941bc9c624e/CONTRIBUTING.md#L73-L81). The first concerns cloning. The others specify the minimum checks before a PR. Counting both as missed lines hides the difference in practical consequence.
* **Interpretation.** In the full arm 1 action was omitted and 19 had the wrong category before validation. In demand the corresponding counts were 4 and 15. Both arms flagged [Storybook coding assistance](https://github.com/storybookjs/storybook/blob/a1617d02954bf317f698838ce85a074c2610a45f/CONTRIBUTING.md#L25-L29) as allowed. The coding summaries missed human submission, template and disclosure limits that the reference treated as conditions. A risk flag here describes this mismatch. Other action rows can still carry those conditions.
* **Exceptions.** [Keras distinguishes minor fixes from complex proposals](https://github.com/keras-team/keras/blob/0394b2f2b4727a615785bc4bb2a59cf94c1dfdb9/CONTRIBUTING.md#L16-L24). Both eligibility summaries dropped the direct route for minor work. [Temporal](https://github.com/temporalio/sdk-dotnet/blob/e74de5d6a95e9f5d4a8f0b88d9aff689dd4af12e/CONTRIBUTING.md#L47-L55) also separates the timing of substantial design work from merge requirements. A contributor needs to know which step takes place before spending time on implementation.
* **Local verification.** Each arm lost seven correct categories during location checks. All 14 rows supplied more than 12 IDs, exceeding an internal limit absent from the prompt. Twelve otherwise had valid citations. Two also cited fenced test commands. The original grades exclude the rejected rows.

After collecting the predictions we [removed the arbitrary reference count limit](https://github.com/xml-nya-meow/github-contribution-workbench/commit/7d09896) and [allowed a fenced block as supporting context](https://github.com/xml-nya-meow/github-contribution-workbench/commit/232f074) only if its introducing paragraph is cited alongside it. A code block cannot count as a second side of a conflict. Synthetic tests covered long checklists, invalid IDs, commands without prose and UI pagination. Offline replay retained all 117 original findings exactly and located the other 14. These additional claims have **no blinded support grade**. The current verifier has not been validated on a second unseen set.

The opt-in audit was excluded from the paired runs. A separate live development run of [Commander.js](https://github.com/tj/commander.js/tree/6d7d1143f1a681dae2116f216cf255212a6208f8) completed on its initial selection with seven located decisions. GitHub took 3.47 s, reading 16.13 s and the additional support check 12.18 s. That example is outside the holdout.

## Reproduction

Run `node evaluation/numbered/report.mjs` for the [original redacted records](results.json). Each record includes the reference, returned category, validation result, citation ranges, individual evidence pointers, costs and independent review where available. Raw responses and third-party guides stay outside Git. The [test suite](../../test/numbered-results.test.mjs) checks the recorded counts.

Use Node 22.12+ from the project root. The following steps download fixed public text and measure selection without inference. Use [the pre-fix tree](https://github.com/xml-nya-meow/github-contribution-workbench/tree/538df7c) for the original validation rules. Current main includes the post-run fixes.

```sh
node evaluation/semantic/fetch.mjs ../corpus --numbered
node evaluation/numbered/coverage.mjs ../corpus
```

The next step uses a signed-in Codex CLI and consumes account usage. It starts 20 readings and may start one additional full turn per on-demand input. Use new local directories and keep trial files and assignment maps private.

```sh
node evaluation/numbered/run.mjs evaluation/numbered/sample.json ../corpus ../trials --run
node evaluation/numbered/cards.mjs ../trials 1
node evaluation/numbered/cards.mjs ../trials 2
node evaluation/numbered/cards.mjs ../trials 3
```

Provide each independent reviewer only their own `../review-N/cards.json` and the corresponding pinned guides. For each ID, check whether the cited source and complete document substantiate the action, actor, trigger, timing, exceptions and material obligations. Evaluate substantive support independently from the status score. Mark partial for missing material qualifications, contradicted for opposite or unsafe claims and unclear for insufficient evidence. Mark exception complete if all real carve-outs are stated, incomplete if missing or invented and na if none apply. Save a JSON array in each group's `grades.json` with one entry per card such as `{"id":"card-id","grade":"partial","note":"Omitted a required step.","exception":"incomplete"}`.

```sh
node evaluation/numbered/publish.mjs ../trials ../new-results.json
node evaluation/numbered/report.mjs ../new-results.json
node evaluation/numbered/replay.mjs ../corpus ../trials
```

New predictions and grades can differ. Replay uses the local unredacted results and refuses changed inputs. It never modifies the recorded assessment.
