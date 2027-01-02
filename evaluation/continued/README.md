# Can one conversation save work on longer guides?

**In this sample, no.** Opening with selected paragraphs and letting Codex request missing evidence reduced the peak request from 13,371 to 11,896 input tokens. Across three issues it used 24.2% more cumulative input and 35.7% more uncached input. Total time went up 30.4%. Complete, well-supported results fell from 48 to 37 out of 82. Keep the full reading as the default. Check permissions, prerequisites and exceptions against the original.

[Protocol](protocol.md) · [Selection](selection.md) · [Pinned files and tasks](roster.json) · [Reference notes](reference.md) · [Labels](reference.json) · [Observations](observations.jsonl) · [Review usage](overhead.json)

The [next study](../followup/README.md) uses three other projects and reports which evidence an issue question recovered in the original thread. Its results are separate from this comparison.

## What the comparison measures

This is a second, separate holdout. The [previous 12-project study](../incremental/README.md) gave each new issue an isolated context in the on-demand arm. Only four of those projects actually had shorter openings. Here **both arms** read the rules and handle three different issues in one Codex thread whenever possible. All six guides qualify for a shorter opening. We took the first six eligible new owners in a fixed candidate order. Neither earlier group is included. No claim is made about model training data.

The [protocol](https://github.com/xml-nya-meow/github-contribution-workbench/commit/2436850), [sample](https://github.com/xml-nya-meow/github-contribution-workbench/commit/9b904f0), [timing](https://github.com/xml-nya-meow/github-contribution-workbench/commit/1f0519a), [replay checks](https://github.com/xml-nya-meow/github-contribution-workbench/commit/93a9701) and [reference](https://github.com/xml-nya-meow/github-contribution-workbench/commit/5cb0c12) were frozen before predictions. On 2027-01-02 UTC all 12 readings and 36 issue answers completed serially without technical retries. The first method alternated by project. Both arms used the same signed-in Codex CLI 0.180.0-alpha.5.1, model `gpt-6.3-astra`, low effort, action definitions and structured checks. Each arm started a new process per repository.

* **Full history** gave Codex the complete visible numbered text once. Each follow-up contained only the new question. Earlier answers stayed visible.
* **Continued lookup** started with selected text, headings and the missing ID ranges. A local tool could add sections or individual paragraphs, up to three calls across the reading and questions on that thread. Each follow-up rechecked the receipt. A rejected policy or issue answer interrupted sharing in this frozen comparison. Every resulting reread is included.

The input was 12 pinned public files and 18 real public issues, 10 open and 8 closed. Cases use title, labels, status and assignment facts, without comments, live timelines, linked policies or additional sources. Closed tasks ask what would apply if work resumed. The fixture marks timeline and related work as unchecked for both methods. It exercises the reading layer directly. The live CLI can stop sharing for additional reasons, including incomplete GitHub checks.

References were drafted with Codex and checked against the original documents before testing. A separate Codex pass assessed 159 distinct claims in digest order with the frozen reference and source, without method names or timings. Using the same model family can correlate mistakes. This is a small, targeted comparison with one run per arm, without independent human adjudication.

## Input and time

Values are sums across six projects, except peak and median. Peak is the largest single inference input. Cached tokens are part of input and reasoning tokens are part of output. Timings include process startup, local file loading, verification, selection, lookup turns and question checks. Total includes shutdown. The through-first window includes the policy reading. The later pair excludes it. GitHub acquisition is outside these fixed-input windows. See the [live control](../incremental/checks.md) for an example of network effects.

| Window | Method | Input | Cached | Uncached | Output | Reasoning | Peak | Seconds | Median s/project |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Policy | Full | 46,342 | 0 | 46,342 | 6,196 | 0 | 10,319 | 152.77 | 28.85 |
| Policy | Continued | 74,870 | 35,191 | 39,679 | 5,862 | 38 | 9,030 | 156.18 | 27.58 |
| Through first | Full | 100,651 | 46,330 | 54,321 | 8,651 | 49 | 11,980 | 223.62 | 40.39 |
| Through first | Continued | 122,245 | 74,840 | 47,405 | 8,375 | 117 | 10,345 | 226.05 | 37.89 |
| Later two | Full | 121,177 | 112,813 | 8,364 | 4,488 | 8 | 13,371 | 127.91 | 21.19 |
| Later two | Continued | 153,346 | 115,689 | 37,657 | 8,807 | 138 | 11,896 | 232.53 | 37.49 |
| Three issues | Full | 221,828 | 159,143 | 62,685 | 13,139 | 57 | 13,371 | 351.61 | 58.33 |
| Three issues | Continued | 275,591 | 190,529 | 85,062 | 17,182 | 255 | 11,896 | 458.66 | 78.19 |

All six shorter openings led to one lookup during the policy turn. Initial requests used 46,342 versus 35,209 input tokens. The six additional inferences then used 39,661 input tokens, 35,191 cached. This brought the continued policy total to 74,870. **No issue turn requested further evidence.** The other four tool calls occurred in fresh policy readings. Targeted tests with missing passages exercise the follow-up capability separately. Its availability does not guarantee the model will use it.

The initial policy took 2.2% longer, with 14.4% less uncached input and 61.6% more total input. Through the first question the difference was +1.1% time and −12.7% uncached input. The later pair was 81.8% slower. Full history used 24 inference requests overall, continued reading 38. Eight of twelve later tasks used a rechecked receipt. Four required a fresh reading.

| Project | Full first | Policy hits F / C | Issue hits F / C | Total input F / C | Seconds F / C |
| --- | --- | ---: | ---: | ---: | ---: |
| Neovim | Yes | 2 / 3 | 5 / 3 | 28,675 / 49,189 | 52.57 / 93.44 |
| Screenpipe | No | 4 / 4 | 3 / 3 | 47,452 / 54,574 | 75.18 / 112.73 |
| Seerr | Yes | 5 / 4 | 3 / 0 | 27,822 / 33,022 | 69.53 / 69.74 |
| DeerFlow | No | 5 / 2 | 6 / 5 | 47,910 / 64,684 | 57.19 / 86.64 |
| MLflow | Yes | 5 / 5 | 1 / 1 | 47,116 / 50,109 | 59.47 / 56.59 |
| OpenRefine | No | 3 / 2 | 6 / 5 | 22,853 / 24,013 | 37.66 / 39.51 |

F is full history and C is continued lookup. One project finished faster with continued lookup. The median paired change was +15.65 seconds. Leaving out one owner at a time still gave +22.1% to +37.9% total time, +17.2% to +29.1% input and 1–5 fewer supported policy results. This is a sensitivity check, not a population interval.

## Correctness and missing conditions

A strict policy result requires the reference status, a citation within two lines of the primary location and a support verdict that preserves the material meaning. For an issue, require the correct applicability category, at least one exact reference ID and complete support. A correct classification alone can hide a missing condition. Unsupported reference cells earn no credit. Subgroups overlap.

| Outcome | Eligible | Full | Continued |
| --- | ---: | ---: | ---: |
| Policy status matches | 42 | 38 | 37 |
| Strict policy | 42 | 24 | 20 |
| Prohibition | 3 | 3 | 2 |
| Prior consultation | 5 | 4 | 3 |
| Conditional rule | 13 | 3 | 4 |
| Rule with an exception | 5 | 4 | 3 |
| Issue applicability matches | 40 | 37 | 32 |
| Strict issue result | 40 | 24 | 17 |
| First issue | 14 | 8 | 5 |
| Later issues | 26 | 16 | 12 |
| Issue consultation | 11 | 10 | 7 |
| Issue AI coding | 12 | 6 | 6 |
| Issue testing | 17 | 8 | 4 |

On identical policy cells, 17 were strict for both, seven for full only, three for continued only and 15 for neither. Issue results were 17, seven, zero and 16 respectively. Each method added one policy classification and two task judgments where the reference was unknown. Each also gave one unrestricted coding permission against a conditional reference. The issue sample contained no explicit exemption cases.

The initial selection supplied 304/319 policy locations counted by role. Lookups recovered 12, leaving **316/319**. The continued method cited 220 locations versus 198 for full. It cited all eight exception locations versus six, but got fewer complete exception results. It supplied **239/240** issue references. Finding a paragraph and using its scope correctly remain different problems.

* **Missing text.** All three missing policy locations concern Neovim's [documentation check](https://github.com/neovim/neovim/blob/05186d5e242c0ef4e3cb976f4bd019a7d42ce203/CONTRIBUTING.md#L286-L290) and [Lua check](https://github.com/neovim/neovim/blob/05186d5e242c0ef4e3cb976f4bd019a7d42ce203/CONTRIBUTING.md#L321). The latter was also missing for issue #43558. The full reader had these passages but still omitted the specific checks from its general testing answer.
* **Overstated force.** On [Seerr's coordination request](https://github.com/seerr-team/seerr/blob/9a2e216f04dbfbbc4e3c72661fd438b80596e121/CONTRIBUTING.md#L189), the reference treats commenting on a ticket as advice. The shorter reader called it obligatory on all three tasks. [Prior approval for substantial work](https://github.com/seerr-team/seerr/blob/9a2e216f04dbfbbc4e3c72661fd438b80596e121/CONTRIBUTING.md#L13-L19) is a distinct obligation. Whether “please” is binding is a judgment call. We kept the frozen label.
* **Exception scope.** Both readers found the [translation and disclosure language](https://github.com/seerr-team/seerr/blob/9a2e216f04dbfbbc4e3c72661fd438b80596e121/CONTRIBUTING.md#L46-L60). The reviewer found the continued answer too broad because it did not limit translation to the named communication types. Both preserved the trivial completion exception in their disclosure answer.
* **Related duties.** Both methods treated [DeerFlow's welcome for AI assistance](https://github.com/bytedance/deer-flow/blob/75fd543e9f624e5696e3203ee961fd6cb1ec78f6/CONTRIBUTING.md#L380-L392) as unconditional in the coding row. A human must take responsibility and every PR has a disclosure step. Both also generalized [an instruction in AGENTS.md](https://github.com/neovim/neovim/blob/05186d5e242c0ef4e3cb976f4bd019a7d42ce203/AGENTS.md#L3-L5) to humans. The reviewer penalized the actor claim even though both got the status right. The intended audience is debatable.
* **Uncertain task scope.** For [OpenRefine #8212](https://github.com/OpenRefine/OpenRefine/issues/8212), the title alone did not settle whether the change would be configuration-only. The continued answer assumed that [code test requirements](https://github.com/OpenRefine/OpenRefine/blob/0236f9106bfceec143d0f0769b8cbd4391046af3/CONTRIBUTING.md#L46-L58) would apply.
* **Local verification.** Four issue test answers failed the code-introduction check, three for Neovim and one for DeerFlow. The record preserves a reason, without the invalid wording. One of the four also lacked a reference, so the first-failure table counts three rejections and one missing source. Three policy answers exceeded the existing 600-unit text limit, Screenpipe on both methods and MLflow on full.

Three subsequent policy rereads followed rejected issue citations and one followed an invalid policy. These readings alone used 50,540 input tokens, 24,014 cached tokens, 3,823 output tokens and 93.57 seconds. These amounts are already in the table. They are **not a forecast of savings**. A new conversation still consumes input. A [subsequent change](https://github.com/xml-nya-meow/github-contribution-workbench/commit/95e11bc) allows a clean task restart with rechecked original passages after a rejected task row. It does not reuse a rejected policy. No earlier answer or timing was replaced. The [export check](https://github.com/xml-nya-meow/github-contribution-workbench/commit/8e45568) now verifies reread costs using the public record shape. A first export attempt stopped on that mismatch before writing any observations.

## Cost per strict result

| Window | Method | Hits | Input / hit | Uncached / hit | Output / hit | Seconds / hit |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Policy | Full | 24 | 1,931 | 1,931 | 258 | 6.37 |
| Policy | Continued | 20 | 3,744 | 1,984 | 293 | 7.81 |
| Through first | Full | 32 | 3,145 | 1,698 | 270 | 6.99 |
| Through first | Continued | 25 | 4,890 | 1,896 | 335 | 9.04 |
| Later two | Full | 16 | 7,574 | 523 | 281 | 7.99 |
| Later two | Continued | 12 | 12,779 | 3,138 | 734 | 19.38 |
| Three issues | Full | 48 | 4,621 | 1,306 | 274 | 7.33 |
| Three issues | Continued | 37 | 7,448 | 2,299 | 464 | 12.40 |

Reference drafting separately took 183.63 s, 51,872 input and 7,792 output tokens, including 15 reasoning tokens. The masked review used 100.14 s, 80,124 input and 3,730 output tokens, including 167 reasoning tokens. Both reported zero cached input. No dollar cost or independent manual review time is inferred.

## Reproduce or inspect

From the project root on Node 22.12 or newer, these commands work offline. The report checks metrics, citations, references and request totals. It cannot independently validate the semantic verdicts from the redacted data. The Chinese comparison page includes both studies separately. Choose a new output filename.

```sh
node evaluation/incremental/report.mjs --continued
node evaluation/incremental/inspect.mjs seerr-team/seerr prose --continued
node evaluation/incremental/inspect.mjs neovim/neovim 43558 tests --continued
node evaluation/comparison/build.mjs comparison.html --both
```

For new model measurements, follow the [replay instructions](../incremental/replay.md) with `--continued` **last**. Use new directories outside the checkout. The optional fetch performs up to 18 issue requests and 12 raw downloads on successful acquisition. Titles and sources must still match their digests. The model commands use the signed-in account. Existing public results stay frozen. The experimental driver preserves the original reset behavior. For the original prompts and schemas, see [the data commit](https://github.com/xml-nya-meow/github-contribution-workbench/commit/8594c3d).

```sh
node evaluation/incremental/fetch.mjs ../long-files --github --continued
node evaluation/incremental/validate.mjs ../long-files --continued
node evaluation/incremental/run.mjs ../long-files ../long-runs --codex --continued
node evaluation/incremental/grade.mjs ../long-files ../long-runs ../long-grades --codex --continued
node evaluation/incremental/publish.mjs ../long-files ../long-runs ../long-grades ../long-results.jsonl --continued
node evaluation/incremental/report.mjs ../long-results.jsonl --continued
```
