# Controls and checks outside the blind comparison

These observations are separate from the [12-project results](README.md). The [redacted records](controls.json) contain observed tokens, status categories and durations. The [replay instructions](replay.md) describe the inputs. Actual API and model results may vary.

## Three live GitHub issues

We timed the signed-in CLI and anonymous GitHub acquisition together on Commander.js [#2726](https://github.com/tj/commander.js/issues/2726), [#2722](https://github.com/tj/commander.js/issues/2722) and [#2714](https://github.com/tj/commander.js/issues/2714), in that order. Both methods saw the same [pinned project](https://github.com/tj/commander.js/tree/6d7d1143f1a681dae2116f216cf255212a6208f8), source hash and compact facts for each issue. Both had zero reported gaps, fresh task checks and separate in-process GitHub caches.

| Method | First issue | Later two | Total | GitHub scans | Input | Cached | Output | Peak |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Full history | 27.72 s | 20.93 s | 48.67 s | 10.41 s | 59,031 | 43,357 | 1,388 | 15,666 |
| On demand | 21.92 s | 17.71 s | 39.65 s | 2.15 s | 7,083 | 0 | 1,355 | 3,794 |

Full ran first. The scan difference alone was 8.26 s of the 9.02 s total difference. This single project has no independent quality labels. Neither method needed a section lookup here. Do not infer a model speedup from this check.

| Issue | Ordinary API requests | Search | Raw files | Reused immutable resources |
| --- | ---: | ---: | ---: | ---: |
| #2726 | 10 | 1 | 4 | 0 |
| #2722 | 5 | 1 | 0 | 7 |
| #2714 | 7 | 1 | 0 | 7 |

In a separate run **without** `--advise`, the batch command checked #2726, #2722 and #2726 again. Only the first check invoked Codex, using 3,794 input and 441 output tokens. The next two checks took 3.05 s and 2.26 s and verified current public state. They did not answer the three model questions, so they cannot replace the comparison above.

A separate `--full --advise --share-history` smoke test used the real CLI with **synthetic** GitHub responses. A feature and a documentation correction shared one reading. Two case questions ran on the thread. The second showed 1,275 cached input tokens out of 1,722, and its answer distinguished the waiver for documentation. This exercises the CLI, without adding blind data.

## Did the reader actually ask for missing text?

On the previous ten projects, 339/339 marked paragraph roles for 64 policy checks were available initially. A deterministic regression can only test transport when the expected answer is known. We additionally asked two questions in the same real Codex conversation for each of four older projects. The second question was chosen after identifying absent material. The model received the question without target IDs.

| Follow-up question | Added paragraphs across both turns | Lookup calls | Received every target | Cited every target | All IDs accepted originally |
| --- | ---: | ---: | --- | --- | --- |
| [llama.cpp dependencies and C++ loops](https://github.com/ggml-org/llama.cpp/blob/38004c66c115636ed1c281e4f0d941f1da4bd963/CONTRIBUTING.md#L69-L71) | 17 | 1 | Yes | Yes | Yes |
| [Storybook Angular build mode](https://github.com/storybookjs/storybook/blob/a1617d02954bf317f698838ce85a074c2610a45f/CONTRIBUTING.md#L222-L232) | 23 | 2 | Yes | Yes | No |
| [TanStack Router documentation and links](https://github.com/TanStack/router/blob/7d0c668aa25625fa5e4a7c66cbe9e941bc9c624e/CONTRIBUTING.md#L98) | 17 | 1 | Yes | Yes | Yes |
| [Keras commit hooks and manual checks](https://github.com/keras-team/keras/blob/0394b2f2b4727a615785bc4bb2a59cf94c1dfdb9/CONTRIBUTING.md#L118-L138) | 13 | 1 | Yes | Yes | Yes |

The eight turns used 50,770 input tokens including 33,826 cached, 618 output and 76.80 seconds. The answers described the expected tradeoffs, Angular production flag, relative links and pre-commit checks. This was a targeted capability test.

For Storybook, IDs 84, 86 and 89 correctly referenced the introduction and two consecutive examples. Only the first example was linked to the prose locally. After the [parser change](https://github.com/xml-nya-meow/github-contribution-workbench/commit/77da33f) all four follow-up ID sets resolve on the same delivery steps. Fences alone still cannot prove a duty. This is an offline replay of the earlier responses. It adds no model predictions. The original record remains 3/4, and the blind observations reproduced byte for byte.

## Independent audit layout

The optional second-pass audit is excluded from the paired timings. Across ten historical full readings, sharing overlapping source lines reduced the review prompts from 263,017 to 85,032 characters. We selected ranks 1, 4, 7 and 10 by original input length and alternated which layout ran first. Both layouts reviewed exactly the same 26 previously saved claims.

| Audit layout | Input | Output | Reasoning | Seconds | Same grade as earlier review | Previously unsupported now supported | Previously supported now downgraded |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Evidence beside each claim | 30,372 | 1,824 | 28 | 57.51 | 19/26 | 4/9 | 2/17 |
| Shared source table | 11,659 | 1,625 | 0 | 48.98 | 17/26 | 8/9 | 1/17 |

Neither layout reported cached input. The earlier reviews may be wrong and used a different rubric and context. These are agreement counts. A move to supported deserves inspection, especially for access or drafting restrictions. Given the additional upgrades, the default audit retains evidence beside each claim. The experimental layout remains available for reproduction. We verified that all ten default audit prompts match the earlier per-claim prompts exactly.

## Evaluation overhead

The model-assisted reference readings used 82,133 input tokens and 16,729 output tokens including 17 reasoning tokens over 400.27 s. The 12 successful grading calls used 164,789 input and 9,309 output including 234 reasoning over 247.08 s. Neither reported cached input. The initial Plotly grading attempt separately hit the 240-second timeout without final usage. After validating the other 11 files, only this absent review was requested again. The successful retry is included in the grading totals. The failed attempt's tokens and exact elapsed time are unknown. No timed prediction was retried.

These figures exclude time spent on source selection, manual inspection, implementation, packaging and ordinary development tests. They do not estimate the user's account balance or monetary cost.
