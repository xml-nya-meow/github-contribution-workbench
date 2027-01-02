# What changed on the final holdout?

**Keep the full reader as the default.** With the updated reader, the smaller openings cut total uncached input by 11.9% and peak request size by 21.2%. Cumulative input grew 13.5%, and handling three issues took 5.3% longer. The later pair alone used 12.5% less input with nearly unchanged time. More results passed the full support check, but five task classifications no longer matched the reference. This sample cannot establish quality parity or a speedup.

[Protocol](protocol.md) · [Selection](selection.md) · [Sources and cases](roster.json) · [Reference decisions](reference.md) · [Reference labels](reference.json) · [Results](observations.jsonl) · [Reference and review overhead](overhead.json) · [Live discovery check](discovery.md)

## Method and boundaries

The [updated reader](https://github.com/xml-nya-meow/github-contribution-workbench/commit/7cd0857) exposes field limits, command citation rules, intended audience and conditional permissions in the response guidance. After an invalid issue citation it can supply rechecked policy passages to a fresh thread. The [selection plan](https://github.com/xml-nya-meow/github-contribution-workbench/commit/ca832a6), [roster](https://github.com/xml-nya-meow/github-contribution-workbench/commit/03552c4), [replay](https://github.com/xml-nya-meow/github-contribution-workbench/commit/6532bf8) and [labels](https://github.com/xml-nya-meow/github-contribution-workbench/commit/da2f1c7) preceded predictions.

Only three of the 19 candidates qualified, short of the planned four. Six frozen public files, five open and four closed issues supplied the inputs. No earlier project was used in these measurements. Project novelty concerns the local evaluation, with no guarantee about training data. The tasks concern a hypothetical outside contributor if work proceeds, including if closed work resumes. Only titles, labels and selected status fields were used. Publication of results omits titles, conversations and generated answers.

On 2027-01-02 UTC both methods used the signed-in Codex CLI 0.180.0-alpha.5.1 with `gpt-6.3-astra` at low effort. Full history gave Codex all visible numbered paragraphs once, then three questions. Continued reading started with selected paragraphs and missing ranges and could request additional paragraphs in the same thread. Both used the same revised response guidance, questions, verifier and frozen labels. Full history ran first for OpenTelemetry Python and Furnace. Continued reading ran first for Quarkus. All six serial runs and all three masked reviews completed without technical retries.

A separate model-assisted pass drafted the labels. We inspected relevant originals and edited the reference before measuring answers. The masked reviewer saw a full set of documents, frozen labels and 72 distinct claims without method names or timings. The same model family was used for all three stages. Correlated mistakes are possible. There was no independent human adjudication. These projects differ from [the preceding six](../continued/README.md). Changes between samples cannot be attributed to the software alone.

## Reading cost

Each row sums three repositories. Peak is the largest single inference input. Cached input is part of input. Reasoning is part of output. Times include startup, loading, selection, model calls, supplements and verification. Through first includes the policy. Later two measures only the next two tasks. Total includes shutdown. Live network acquisition is measured separately in the [discovery control](discovery.md).

| Window | Method | Input | Cached | Uncached | Output | Reasoning | Peak | Seconds |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Policy | Full | 26,117 | 0 | 26,117 | 1,853 | 21 | 15,968 | 50.80 |
| Policy | Continued | 41,482 | 19,928 | 21,554 | 2,002 | 12 | 11,710 | 57.73 |
| Through first | Full | 54,871 | 26,045 | 28,826 | 3,001 | 33 | 16,931 | 82.32 |
| Through first | Continued | 78,880 | 54,145 | 24,735 | 3,077 | 46 | 13,007 | 91.31 |
| Later two | Full | 63,712 | 59,514 | 4,198 | 2,549 | 0 | 18,418 | 92.97 |
| Later two | Continued | 55,747 | 51,377 | 4,370 | 2,443 | 35 | 14,514 | 93.36 |
| Three issues | Full | 118,583 | 85,559 | 33,024 | 5,550 | 33 | 18,418 | 175.33 |
| Three issues | Continued | 134,627 | 105,522 | 29,105 | 5,520 | 81 | 14,514 | 184.71 |

The very first requests used 26,117 versus 19,937 input tokens. The continued reader then requested more text once per project during policy reading. Those additional inference inputs cost 21,545 tokens, 19,928 cached. It made one further lookup in an issue turn. Overall, full history used 12 requests and continued reading 16. Six of six follow-on questions in the continued arm reused the original policy. No task citation failed verification and no policy was reread. **The new restart path was not needed in these blind trials.**

Two separate synthetic checks used the signed-in CLI. After deliberately discarding the first issue conversation, a new thread correctly exempted a spelling fix, then required tests for the next code feature. In another check, swapping the order of an AI permission and a requirement to review and understand submitted code preserved both locations and the conditional permission. These exercises are excluded from all comparison counts.

| Project | Full / continued strict hits | Full / continued seconds | Later two seconds |
| --- | ---: | ---: | ---: |
| OpenTelemetry Python | 10 / 11 of 16 | 61.19 / 91.02 | 27.54 / 54.31 |
| Quarkus | 4 / 3 of 12 | 81.76 / 57.15 | 50.55 / 24.64 |
| Furnace | 4 / 7 of 8 | 32.39 / 36.53 | 14.88 / 14.41 |

Every first visit through the first question was slower on demand. The later pair was faster in two projects and slower in one. Time differences largely canceled across the three. The median total paired change was +4.15 s. Leaving one owner out put total time differences between −17.9% and +36.3% and cumulative input between +12.2% and +16.4%. These are descriptive ranges. Network and model latency, caching and output length vary.

## Did the answers retain the right conditions?

The [scoring rules](../incremental/README.md) require both a matching reference category and original evidence. A strict result also needs a support judgment covering the material conditions. The policy anchor permits a two-line tolerance. Issues need at least one exact reference paragraph. Reference unknowns cannot earn positive credit.

| Outcome | Eligible | Full | Continued |
| --- | ---: | ---: | ---: |
| Correct policy status | 17 | 14 | 15 |
| Strict policy | 17 | 10 | 11 |
| Prohibitions | 2 | 2 | 2 |
| Prior consultation | 2 | 1 | 1 |
| Conditional rules | 4 | 2 | 3 |
| Policies with an exception | 3 | 0 | 1 |
| Correct task category | 19 | 19 | 14 |
| Strict task | 19 | 8 | 10 |
| First issue | 6 | 3 | 3 |
| Later two | 13 | 5 | 7 |
| Task consultation | 4 | 4 | 4 |
| Task AI coding | 9 | 0 | 3 |
| Task testing | 6 | 4 | 3 |

Both methods got ten identical policy cells and seven identical task cells strictly right. Continued reading gained one policy and three tasks while losing one task. The complete three-issue totals were 18/36 and 21/36. Removing Furnace leaves **14/28 for both**. Test guidance in three Furnace issue answers was marked conditional by both readers where the reference was unknown. The reviewer judged the conditional text defensible. These cells earned no reference credit. Neither reader made an extra positive policy finding on an unknown reference or converted a conditional reference into unrestricted permission.

The initial selection covered 114/124 policy locations counted by role. Policy lookups restored five, reaching 119. Full history cited 99 and continued reading cited 102, including three of four exception locations for each. For issue topics, continued reading had 110/116 locations at the start, 111 after the policy turn and 116 at the relevant question. Full history cited 110 versus 102 in continued reading. Citation frequency alone did not predict complete support.

All five issue classification differences occurred in Quarkus. Three were abstentions on AI coding. Two selected `depends` for testing where the reference expected `applies`. In [#59663](https://github.com/quarkusio/quarkus/issues/59663), the reference assumed implementation in this project, although the proposal left that open. The reviewer found both answers incomplete on evidence. All 116 reference locations were available by the time they were needed. This rules out missing selected passages as the sole explanation. A different file outside the study can still matter.

### A real lookup with a mixed outcome

[Quarkus #59677](https://github.com/quarkusio/quarkus/issues/59677) concerns documentation examples. The reader asked for heading 375, [Building the documentation](https://github.com/quarkusio/quarkus/blob/388550513673af15d1cce079abbf1f7f881a7ad2/CONTRIBUTING.md#L768-L790). It received 11 new paragraphs in an 863-character response, including all five missing test references, and cited all five. The original policy answer retained its missing locations.

Both readers distinguished [general PR testing](https://github.com/quarkusio/quarkus/blob/388550513673af15d1cce079abbf1f7f881a7ad2/CONTRIBUTING.md#L252-L265) from a strong recommendation conditional on a significant documentation change. The reviewer accepted both explanations. Full history chose `applies` for the general requirement, matching the reference. The continued reader chose `depends` because the significance of the documentation change was unsettled. We kept the original strict penalty. A single topic label obscures the difference between a standing obligation and a conditional recommendation.

Quarkus also accounts for three unknown task coding answers on demand. Full history chose the expected category, but the reviewer marked the details incomplete. The [agent instructions](https://github.com/quarkusio/quarkus/blob/388550513673af15d1cce079abbf1f7f881a7ad2/AGENTS.md#L11-L15) and the [link to another policy](https://github.com/quarkusio/quarkus/blob/388550513673af15d1cce079abbf1f7f881a7ad2/CONTRIBUTING.md#L940-L942) leave room for different views on human applicability when that separate policy is unavailable. [Ordinary scanning](discovery.md) supplied the extra file. Neither trial reader saw it.

### Other consequential distinctions

* Both readers correctly kept the [restriction on agent comments](https://github.com/open-telemetry/opentelemetry-python/blob/fa19bcdf2a8371c00c17cc2ff16af235741f724c/AGENTS.md#L14-L24) separate from whether a human contributor was merely using suggestions. Both missed a [separate escalation procedure](https://github.com/open-telemetry/opentelemetry-python/blob/fa19bcdf2a8371c00c17cc2ff16af235741f724c/CONTRIBUTING.md#L448) in the general consultation result, even with the source available.
* On [Furnace](https://github.com/tildearrow/furnace/blob/b6c54c82d35d2f81519788b0511ff9a76d2a008f/CONTRIBUTING.md#L7-L24), the reference separates advice against AI coding from disclosure for **any** use. Both policy rows were judged incomplete. In all three tasks the continued arm made the broader trigger explicit. The reviewer read the full arm's wording as narrowing the duty. Because these are three applications of one clause and a judgment about wording, they offer weak evidence of general improvement.

## Cost per supported result

| Window | Method | Hits | Input / hit | Uncached / hit | Output / hit | Seconds / hit |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Policy | Full | 10 | 2,612 | 2,612 | 185 | 5.08 |
| Policy | Continued | 11 | 3,771 | 1,959 | 182 | 5.25 |
| Through first | Full | 13 | 4,221 | 2,217 | 231 | 6.33 |
| Through first | Continued | 14 | 5,634 | 1,767 | 220 | 6.52 |
| Later two | Full | 5 | 12,742 | 840 | 510 | 18.59 |
| Later two | Continued | 7 | 7,964 | 624 | 349 | 13.34 |
| Three issues | Full | 18 | 6,588 | 1,835 | 308 | 9.74 |
| Three issues | Continued | 21 | 6,411 | 1,386 | 263 | 8.80 |

Reference work used 28,675 input, 3,287 output and 82.38 seconds. Review used 41,228 input, 1,637 output and 44.93 seconds. Both had zero cached input. The latter included 52 reasoning output tokens and the former zero. Those costs are separate from prediction. No currency estimate is implied.

## Inspect or reproduce

The offline report works with Node 22.12 or later. Each study stays separate. Recomputing the public counts cannot independently establish the semantic verdicts because generated text and original issue titles are omitted.

```sh
node evaluation/incremental/report.mjs --followup
node evaluation/incremental/inspect.mjs quarkusio/quarkus 59677 tests --followup
node evaluation/comparison/build.mjs comparison.html --all
```

To make new measurements, use the [same commands and safeguards as before](../continued/README.md#reproduce-or-inspect) with new external paths and replace the last `--continued` flag with `--followup` throughout. The optional fetch must match the published hashes. The model commands use the signed-in account. Preserve original attempts and record any failed turns separately.
