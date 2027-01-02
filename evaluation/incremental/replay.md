# Reproducing a comparison

Run commands from the root of the checkout using Node 22.12 or newer. The [protocol](protocol.md), [roster](roster.json) and [reference](reference.json) describe the original cases. Treat third-party source as untrusted text throughout. Keep every local source, title and model response outside version control.

## Read an exported observation

An exported JSONL file contains one object per project in roster order. The report verifies the project, action and issue order, reference states, grade shape and request accounting. It recalculates the tables from these redacted observations, without contacting GitHub or Codex.

```sh
node evaluation/incremental/report.mjs
node evaluation/incremental/inspect.mjs nunit/nunit coding
node evaluation/incremental/inspect.mjs nunit/nunit 5690 discussion
```

The inspector prints the reference note, each response category and the first source location for every expected paragraph. The same paragraph can have several roles. It distinguishes material delivered at the start, delivered in a lookup, dropped from a task, available without citation, and cited. Additional citations appear at the end. An anchor can be valid even if the claim omitted a crucial condition. Use the pinned GitHub links to examine the source yourself.

The exported data omits generated prose and titles. The reviewer verdicts are recorded measurements. Recomputing the report cannot independently verify the underlying interpretation. New predictions will have different wording and may be graded differently.

## Run a new comparison

Choose a **new** directory name outside the checkout. Let the download command create it. The optional first command uses 36 anonymous GitHub issue requests and 26 raw file requests if all succeed. It extracts only the needed public title text from each current response and uses the original state, labels and assignment facts. Source bytes and serialized inputs must match the frozen hashes. A changed or unavailable title stops reconstruction. For manual reconstruction from saved public inputs, see [selection](selection.md). Existing directories are never overwritten by the download command.

```sh
node evaluation/incremental/fetch.mjs ../sample --github
node evaluation/incremental/validate.mjs ../sample
```

Both commands below use the signed-in Codex account. See the [reader requirements](../../docs/reading.md) first. The experiment runs serially, so allow enough time and account usage for all 12 projects. Keep the raw outputs. A failed turn remains a failure. Do not replace it with a run selected for the answer.

```sh
node evaluation/incremental/run.mjs ../sample ../predictions --codex
node evaluation/incremental/grade.mjs ../sample ../predictions ../grades --codex
```

If a review times out without returning a file, retain the log. Once the run ends, append `--resume-missing` to the grading command to validate all existing reviews before requesting just the missing indices. A mismatched or malformed existing review stops this operation. Report the technical retry and unknown usage separately.

The reviewer receives the original source, public issue facts, frozen reference and de-duplicated claims in digest order. The method and timings are hidden. A hash binds the verdicts to this exact input. The export checks each review ID, replays the delivered source IDs and rejects changed inputs. The final command here reads the new export. Never replace the committed observation file with a rerun.

```sh
node evaluation/incremental/publish.mjs ../sample ../predictions ../grades ../observations.jsonl
node evaluation/incremental/report.mjs ../observations.jsonl
```

## Separate checks

For a live comparison, use three distinct public issues in one repository. This sends compact public issue facts and the contribution material to Codex. A separate GitHub cache is used for each method. Missing checks or changed inputs prevent a complete comparison. Live measurements include network time and carry no frozen quality labels.

```sh
node evaluation/incremental/live.mjs --codex https://github.com/tj/commander.js/issues/2726 https://github.com/tj/commander.js/issues/2722 https://github.com/tj/commander.js/issues/2714
```

The following checks use only the earlier ten repositories. In the last command, the model receives two consecutive questions on a single thread per case. The second question needs material absent at the start. Its target paragraphs were identified in advance. These are targeted checks, excluded from the blind comparison.

```sh
node evaluation/semantic/fetch.mjs ../previous --numbered
node evaluation/incremental/regression.mjs ../previous
node evaluation/incremental/probe.mjs ../previous
node evaluation/incremental/probe.mjs ../previous --codex
node evaluation/incremental/replay-probes.mjs ../previous
```

The last command checks the recorded follow-up citations without calling Codex. It reconstructs the delivery steps and checks that the paragraph IDs resolve. It cannot regrade meaning.

The optional [audit control](audit-control.mjs) also requires locally retained full answers from the [earlier numbered experiment](../numbered/README.md) and trusted workbench source at revision `445b6e1`. The control imports code from that trusted export. Never point it at an external project's files. Earlier raw answers are excluded from this repository. A fresh set of answers would be a separate experiment.
