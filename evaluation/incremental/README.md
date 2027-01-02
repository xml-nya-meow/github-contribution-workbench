# Does an incremental reading save time across issues?

See the [follow-up on six new projects](../continued/README.md) for a separate test where both methods kept one conversation and every on-demand opening was shorter.

**Only the cumulative input was consistently smaller across three issues.** In a new 12-project comparison, the workbench used 52.6% fewer input tokens and 37.4% more uncached input tokens than keeping the complete guides in one Codex conversation. Total time increased 2.5%. Both approaches missed material conditions. Keep full text as the default.

The distinction matters for the first visit. Four projects actually had a shorter opening prompt. Every one prompted a second inference for missing passages, and every one took longer to read. Those four lost three strictly supported policy results overall. Eight other projects received full text from the beginning.

[Protocol](protocol.md) · [Selection](selection.md) · [Sources and tasks](roster.json) · [Reference decisions](reference.md) · [Labels](reference.json) · [Recorded observations](observations.jsonl) · [Reproduce or inspect](replay.md) · [Controls](checks.md)

## What was held out

We froze 26 public files from 12 distinct owners, then three different real issues per project. The earlier ten numbered repositories were used only for regression. New owners were screened against previous project records, examples and local samples. This says nothing about pretraining. The English-language sample is purposive and small. It includes 20 open and 16 closed issues. Each project has at least one of each.

The input covers the listed contribution guides, agent instructions and PR templates. Full text means every visible numbered paragraph of those documents. Discovery, linked websites, organization defaults and additional directories are outside this test. The case question concerns an outside human considering a minimal patch, possibly using AI. Issue titles, labels, assignment and status were frozen. Timeline and related work were marked unchecked. Closed cases ask what would apply if work resumed. No judgment here authorizes action.

Reference labels were drafted in separate full-source readings and checked against the originals before prediction. The [protocol](https://github.com/xml-nya-meow/github-contribution-workbench/commit/05fb121), [roster](https://github.com/xml-nya-meow/github-contribution-workbench/commit/39f5b9e), [labels](https://github.com/xml-nya-meow/github-contribution-workbench/commit/538ac0d) and [review rubric](https://github.com/xml-nya-meow/github-contribution-workbench/commit/60d333b) preceded the original runs on 2027-01-02 UTC. A separate Codex pass evaluated 478 de-duplicated claims in digest order with the source and frozen labels. It saw neither method names nor timings. Reference, prediction and review used the same model family. This creates correlated error risk. There was no independent human adjudication.

## What Codex saw

All 36 serial runs finished, giving 108 issue answers across three methods. The experiment used the signed-in Codex app server, CLI 0.180.0-alpha.5.1, `gpt-6.3-astra` with low effort and Node 26.13.0. Each project started a new process per method. Six projects ran full first and six ran incremental first. The action lists, schemas, evidence checks and issue questions were held fixed.

* **Full history** read every paragraph once, then answered three questions in the same conversation. Each follow-up sent only the new question. This is a strong direct-reading baseline.
* **On demand** used the same policy questions, with an outline and missing IDs where the opening could be shortened. The only tool supplied new local sections or paragraphs within the reading turn. Each issue then got a fresh context with the original cited paragraphs, exception evidence, relevant headings and neighboring delivered text. It received no earlier issue or model-generated rule summary. All 24 later checks reconstructed a verified reading. No second policy reading was needed.
* **Full + excerpts** retained the **exact full-history policy answer**, then gave each issue the same kind of separate evidence context as on demand. This is a diagnostic. The cold cost is shared with full history. We added new, measured issue questions, later rechecks and exit to that cold cost. The diagnostic's separate startup and first receipt reconstruction are excluded from this projection. Its actual process time is also recorded. Do not add this projected policy cost to the experiment twice.

The trial used local hash-verified files to eliminate network differences. Timings include process initialization, loading and checking inputs, selection, tool exchanges, model waits, local validation and reconstruction. Cold ends after the policy response. First includes cold and the first issue. Later covers the two additional issues. Total also includes shutdown. These are overlapping windows. The [live comparison](checks.md) measures network effects separately. The later production option `--share-history` also stops sharing after invalid answers. The original full benchmark kept history for its three questions.

## Input size and elapsed time

Numbers sum over the 12 projects. Cached input is included in input. Reasoning output is included in output. Peak is the largest single inference input. Token counts are actual Codex usage deltas. No dollar price is inferred.

| Window | Method | Input | Cached | Uncached | Output | Reasoning | Peak | Seconds | Median s/project |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Policy only | Full history | 73,440 | 0 | 73,440 | 12,645 | 0 | 20,782 | 331.17 | 25.40 |
| Policy only | On demand | 91,661 | 26,111 | 65,550 | 12,441 | 50 | 14,776 | 333.73 | 29.31 |
| Through first issue | Full history | 162,983 | 72,405 | 90,578 | 17,640 | 73 | 22,148 | 472.88 | 38.83 |
| Through first issue | On demand | 119,263 | 26,111 | 93,152 | 18,153 | 61 | 14,776 | 505.40 | 41.10 |
| Through first issue | Full + excerpts | 101,002 | 0 | 101,002 | 18,326 | 29 | 20,782 | 504.59 | 40.54 |
| Later two | Full history | 204,989 | 187,547 | 17,442 | 10,526 | 13 | 23,843 | 326.18 | 24.28 |
| Later two | On demand | 55,225 | 0 | 55,225 | 11,418 | 10 | 4,032 | 313.29 | 24.62 |
| Later two | Full + excerpts | 55,145 | 0 | 55,145 | 11,289 | 22 | 4,014 | 330.11 | 25.88 |
| Three issues | Full history | 367,972 | 259,952 | 108,020 | 28,166 | 86 | 23,843 | 799.24 | 64.59 |
| Three issues | On demand | 174,488 | 26,111 | 148,377 | 29,571 | 71 | 14,776 | 818.87 | 64.02 |
| Three issues | Full + excerpts | 156,147 | 0 | 156,147 | 29,615 | 51 | 20,782 | 834.89 | 66.44 |

The two main methods used 48 turns each. Full history had 48 inference requests, on demand had 52. The first requests alone used 73,440 versus 62,824 input tokens. Four additional requests in the policy turns used 28,837 input tokens, including 26,111 cached tokens. That raised cold input by 24.8%. The first issue took 6.9% longer in aggregate, with three faster pairs. Later questions used 73.1% less input and 216.6% more uncached input. Their aggregate time fell 4.0%, with only five faster pairs. Full history reused 187,547 of 204,989 later input tokens from cache. Including questions, the total input through the first issue, on the later pair and for the whole run fell for every project.

Across complete batches, five projects were faster on demand. The median paired change was **+3.09 seconds**. Dropping each owner in turn put the total time change between −0.54% and +8.20%, and the later-pair change between −7.77% and +8.72%. Total input still fell 50.9–53.6% and uncached input rose 33.9–47.8%. These are sensitivity checks, not confidence intervals. Cache hits, output lengths and service latency can change across runs.

## Accuracy and condition coverage

A strict policy hit needs the frozen status, a citation within two lines of the primary location and a judgment that the meaning and citations preserve the material conditions. A strict issue hit needs the correct applicability category, at least one exact reference ID and complete support. Missing or unknown answers earn no positive credit. A correct category can hide a wrong actor, strength, step or exception. Every matching positive category happened to pass its anchor test.

| Policy outcome | Reference count | Full history | On demand |
| --- | ---: | ---: | ---: |
| Correct status before and after local verification | 101 | 87 | 85 |
| Correct status with complete support | 101 | 59 | 60 |
| Supported prohibitions | 11 | 8 | 8 |
| Supported prior consultation | 10 | 7 | 6 |
| Supported conditional rules | 37 | 14 | 18 |
| Supported rules with exceptions | 35 | 19 | 21 |
| All expected exception locations cited | 35 | 31 | 28 |
| All reference locations cited | 101 | 59 | 57 |
| Rule / condition / exception pointers cited | 158 / 254 / 61 | 147 / 204 / 57 | 147 / 205 / 54 |
| Exception pointers cited explicitly as an exception | 61 | 46 | 44 |
| Stayed silent on unknowns | 55 | 53 | 53 |

Both methods had every one of the 473 marked policy pointers in the opening text. Neither lost a policy row to local validation. Four abstentions per method and 10 vs 12 wrong statuses occurred with the evidence available. Of the 87 vs 85 correct statuses, 28 vs 25 failed support. The reviewers graded those as 24 vs 20 partial and 4 vs 5 contradicted. Across all policy claims the most common gap was missing steps, 15 vs 12. Some labels themselves compress multiple obligations.

The near-tie in strict policy totals masks seven strict hits lost and eight gained. Both methods returned two permission-like categories on unknowns. Both interpreted [Ruff’s permission to start selected issues](https://github.com/astral-sh/ruff/blob/77fde8a7b75657f4f406f9576d02bc00b9391637/CONTRIBUTING.md#L12-L28) as an assignment waiver and [Deno’s contribution destination](https://github.com/denoland/deno/blob/c47fc1c0d453d6b077002749dcbf7e1d988b6139/.github/CONTRIBUTING.md#L12-L17) as explicit PR access. The support judge accepted the wording. Our stricter references leave those categories unresolved. No explicit restriction became an unrestricted permission according to the narrower status metric.

| Issue outcome | Reference count | Full history | On demand | Full + excerpts |
| --- | ---: | ---: | ---: | ---: |
| Correct fit with valid anchor | 97 | 88 | 84 | 83 |
| Strict, first issue | 32 | 22 | 28 | 26 |
| Strict, later issues | 65 | 50 | 55 | 53 |
| Strict, all issues | 97 | 72 | 83 | 79 |
| Strict, consultation or claiming | 28 | 22 | 20 | 20 |
| Strict, AI-assisted coding | 36 | 29 | 36 | 35 |
| Strict, tests | 33 | 21 | 27 | 24 |
| Strict, applicable waivers | 4 | 1 | 1 | 1 |
| Unsupported exemption against the reference | 0 expected | 1 | 0 | 0 |
| Silent on unknowns | 11 | 11 | 11 | 11 |
| Rejected task rows | 108 checked | 1 | 4 | 4 |
| Task evidence available / cited | 435 | 435 / 411 | 424 / 390 | 424 / 387 |

The two main readings shared 67 strict task hits. Full alone got five and on demand alone got 16. No answer was attributed to the wrong issue number and no stale receipt was accepted during replay. The full-only mistaken exemption concerned [Vite #24671](https://github.com/vitejs/vite/issues/24671). The [guide](https://github.com/vitejs/vite/blob/744c1c3c6a98234674b51a081467c4c17e16337f/CONTRIBUTING.md#L239-L246) waives permission for open issues and recommends prior consultation for new features. The reference leaves classification of that dependency upgrade unresolved. Neither alternative got the exact fit either.

## What is saved by the lookup itself?

Only four initial readings were shorter. Each requested missing sections once. Together they delivered 81 new paragraphs. The first inference fell from 36,739 to 26,123 tokens. The follow-ups accounted for another 28,837 input tokens including 26,111 cached. No extra policy pointer was needed by the frozen reference. No missing task pointer was recovered.

| Project | Headings / individual IDs requested | Added paragraphs | Full input | First input | Follow-up input | Cached in follow-up |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| online-ml/river | 3 / 7 | 30 | 5,230 | 3,831 | 4,519 | 3,828 |
| astral-sh/ruff | 4 / 0 | 27 | 20,782 | 13,995 | 14,776 | 13,992 |
| vitejs/vite | 4 / 1 | 16 | 6,864 | 5,463 | 6,522 | 5,460 |
| denoland/deno | 1 / 4 | 8 | 3,863 | 2,834 | 3,020 | 2,831 |

In these four, cold time increased from 94.17 to 116.93 seconds and total time from 240.80 to 279.46 seconds. Strict policy hits fell from 25 to 22 of 34 and strict task hits from 30 to 29 of 33. Holding the full answer fixed and using excerpts gave 29 task hits.

In the other eight, both methods started with identical policy prompts. Independent readings still differed, with 34 vs 38 strict policy hits out of 67. Their tasks scored 42 vs 54 out of 64. The full + excerpts diagnostic got 50. The smaller issue contexts plausibly helped focus, but we cannot attribute the overall gains to the section lookup. These are small non-random subgroups with model variability.

## What failed and where

1. **A task needed different text.** The six [Ruff documentation preview paragraphs](https://github.com/astral-sh/ruff/blob/77fde8a7b75657f4f406f9576d02bc00b9391637/CONTRIBUTING.md#L471-L487) for [#32087](https://github.com/astral-sh/ruff/issues/32087) never reached the demand reader. They were also outside the later excerpt after full reading. Full history mentioned the optional preview. All three still chose the wrong fit. The question turns on whether the [check for code](https://github.com/astral-sh/ruff/blob/77fde8a7b75657f4f406f9576d02bc00b9391637/CONTRIBUTING.md#L104-L113) applies to documentation. Missing passages alone do not explain this miss.
2. **Excerpts lost available details.** Five further task pointers disappeared on the path from reading to question. A [NUnit command table](https://github.com/nunit/nunit/blob/e2811a8333d4e27862f4d767b59418c82b67f3a4/CONTRIBUTING.md#L166-L174) was relevant three times and a [Leaflet test command with its introduction](https://github.com/Leaflet/Leaflet/blob/efe983e5f6d40a0215e811da6cf3829199c519e9/CONTRIBUTING.md#L126-L132) once. One of those four topic judgments missed strict support.
3. **Correct IDs did not preserve obligations.** Both readings cited the same [Ruff review guidance](https://github.com/astral-sh/ruff/blob/77fde8a7b75657f4f406f9576d02bc00b9391637/CONTRIBUTING.md#L428-L432). On demand omitted the personal review recommendation. It also cited the [consultation paragraph](https://github.com/astral-sh/ruff/blob/77fde8a7b75657f4f406f9576d02bc00b9391637/CONTRIBUTING.md#L25-L28) but lost the need for agreement on the solution. Both readers extended [Leaflet agent completion checks](https://github.com/Leaflet/Leaflet/blob/efe983e5f6d40a0215e811da6cf3829199c519e9/AGENTS.md#L19-L27) to humans. On demand strengthened [Deno’s warning](https://github.com/denoland/deno/blob/c47fc1c0d453d6b077002749dcbf7e1d988b6139/.github/CONTRIBUTING.md#L8-L10) to an explicit prohibition.
4. **Verification abstained.** The full reader lost one test row. Both excerpt methods lost three discussion rows for Plotly and one test row for Ruff. Those answers were rejected locally and scored as unknown. The original task records retained no rejected text or finer reason. It would be speculative to assign a specific citation defect to them.
5. **One label collapsed different rules.** Both readers distinguished [gRPC local testing advice from the mandatory merge gate](https://github.com/grpc/grpc/blob/169022b13e918eb274bbefec92d3df73bc81c7e1/CONTRIBUTING.md#L138-L146) but chose the status of the latter. Both described [Plotly’s opening-post exception and later human authorship rule](https://github.com/plotly/plotly.js/blob/f1f8de2b797bd83971f9c88482fffb1274c5c74c/CONTRIBUTING.md#L75-L83) as conditional, while the reference codes later comments as prohibited. Their meanings received support. We kept the original status penalties.

The pipeline in `report.mjs` assigns the first observed failure to each missed positive. In full history, 25 task losses comprise one rejected answer, one abstention, seven wrong fits, eleven incomplete and five contradicted results. On demand, 14 losses comprise one with initially absent evidence, one with a dropped excerpt, four rejected and eight other wrong fits. These categories describe where the record first failed a check. They do not establish causation.

## Measured cost per strict hit

Each strict policy or task judgment counts once, without extra credit for an unknown. Values combine different tasks and are sensitive to the reference. They are useful for comparing the same window across methods.

| Window | Method | Hits | Input per hit | Uncached per hit | Output per hit | Seconds per hit |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Policy | Full history | 59 | 1,245 | 1,245 | 214 | 5.61 |
| Policy | On demand | 60 | 1,528 | 1,093 | 207 | 5.56 |
| Through first issue | Full history | 81 | 2,012 | 1,118 | 218 | 5.84 |
| Through first issue | On demand | 88 | 1,355 | 1,059 | 206 | 5.74 |
| Later two | Full history | 50 | 4,100 | 349 | 211 | 6.52 |
| Later two | On demand | 55 | 1,004 | 1,004 | 208 | 5.70 |
| Three issues | Full history | 131 | 2,809 | 825 | 215 | 6.10 |
| Three issues | On demand | 143 | 1,220 | 1,038 | 207 | 5.73 |
| Three issues | Full + excerpts | 138 | 1,132 | 1,132 | 215 | 6.05 |

**Decision.** Keep full reading for a first review. Reuse the original evidence after checking the new task and source version. Separate issue contexts reduce peak size but can drop clauses. Use shared full history only when it is acceptable for the model to see earlier issues. Recheck sensitive permissions, consultation and waivers directly. This study does not establish accuracy parity or a general speedup.
