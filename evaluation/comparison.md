# What the policy check found and missed

On 2027-01-01, [Workbench 1927543](https://github.com/xml-nya-meow/github-contribution-workbench/blob/1927543bc8979e1bc31a49c8aa0d532e21b64cff/extension/core/policy.mjs) found 24 of 25 expected action signals in five files. It missed Qiskit’s [CI checklist](https://github.com/Qiskit/qiskit/blob/9ad9bd0b632f441f89349dda53954987a8744688/docs/devguide/contributing.md#L288-L294) and [pre-PR test guidance](https://github.com/Qiskit/qiskit/blob/9ad9bd0b632f441f89349dda53954987a8744688/docs/devguide/contributing.md#L760-L765), counted together as one testing action. A contributor relying on the result alone would miss the language-specific suites.

This is a development replay. The projects were already known. The reference matrix was assembled from the public texts with model assistance after seeing the direct reading and fixhunt results. There was no independent human annotation, blind comparison or measurement of time saved.

## How to read the counts

Each of four projects has 12 checks. A hit requires the expected action status and at least one matching source range in [the matrix](compare.mjs). A label-specific ban must also have the expected scope and activate only in the labeled run. A miss is an unknown result for a documented signal. A wrong result has a different status, lacks the expected evidence or fails the scope check. An unsupported result asserts a signal in an unmarked cell. Silence means the supplied texts did not establish that specific trigger. It grants no permission.

| Input | Hits | Misses | Wrong | Unsupported | Silent | Median ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| pandas | 7 | 0 | 0 | 0 | 5 | 1.449 |
| LLVM | 7 | 0 | 0 | 0 | 5 | 0.449 |
| Qiskit | 7 | 1 | 0 | 0 | 4 | 2.516 |
| Music Blocks v4 | 3 | 0 | 0 | 0 | 9 | 0.195 |
| Total | 24 | 1 | 0 | 0 | 23 | |

The cells below give one supporting line per expected signal. A dash marks a silent cell. For pandas, A means [AGENTS.md](https://github.com/pandas-dev/pandas/blob/b83d7d153b6dc6c7c101120cefc161b47d34b49a/AGENTS.md#L6-L14) and G means the [guide](https://github.com/pandas-dev/pandas/blob/b83d7d153b6dc6c7c101120cefc161b47d34b49a/doc/source/development/contributing.rst#L19-L50).

| Check | pandas | [LLVM](https://github.com/llvm/llvm-project/blob/fe404658d9689f8efdd67eb0fefd7f1127774b26/llvm/docs/AIToolPolicy.md#L5-L28) | [Qiskit](https://github.com/Qiskit/qiskit/blob/9ad9bd0b632f441f89349dda53954987a8744688/docs/devguide/contributing.md#L332-L393) | [Music Blocks](https://github.com/sugarlabs/musicblocks-v4/blob/5664f3c7427b7cb12447159b5a1fcb3ba76b64cc/README.md#L74-L95) |
| --- | --- | --- | --- | --- |
| General coding assistance | Conditional G22 | Conditional 22 | Conditional 372 | — |
| AI speaking for a contributor | Forbid G29 | Conditional 15 | Forbid generating the rationale 357 | — |
| Specific rule on PR descriptions | — | Forbid 14 | Discourage 390 | — |
| Agent actions | Forbid A8 | Conditional 101 | Forbid autonomous posts 338 | — |
| Disclosure | Required A10 | Required 9 | Required 367 | — |
| Human review of generated work | Required G27 | Required 7 | Required 356 | — |
| Assignment before starting | — | — | — | Required 79 |
| Claim before a PR | Required G142 | — | — | — |
| Discuss significant work first | — | — | — | Conditional 82 |
| Testing guidance | G509 | — | **Missed 289, 763** | 94 |
| AI restriction on good first issues | — | Fixes 110 | All generation 386 | — |
| Blanket ban on external contributions | — | — | — | — |

These are coarse checks. A hit on testing covers the presence of a testing instruction, including pandas’ [recommendation](https://github.com/pandas-dev/pandas/blob/b83d7d153b6dc6c7c101120cefc161b47d34b49a/doc/source/development/contributing.rst#L506-L511). The engine’s `require` status can overstate its strength. Qiskit’s ban concerns generating the reasoning itself. Extending that signal to all assisted comments would contradict the [separate advice](https://github.com/Qiskit/qiskit/blob/9ad9bd0b632f441f89349dda53954987a8744688/docs/devguide/contributing.md#L390-L393). Counts do not assess every exception, all evidence lines, the quality of a summary or source discovery.

## Two other readings of the same documents

* [fixhunt](fixhunt.md) produced three `forbids` headlines and one `none`. Using the headline as an unconditional ban on ordinary coding assistance would overstate the rules in three of four projects. Its evidence also includes conditions and disclosure in all three. It has a project-level label, so scoring absent workflow fields as misses would be misleading.
* [One direct model read](direct-read.md) covered all 25 positive topics on inspection, including Qiskit’s testing instructions. This is descriptive overlap with the matrix, which drew on that same reading. The input was 113,950 Unicode characters across the five files. The archived Markdown has 6,444 characters with LF endings. The model’s elapsed time, token count and run configuration were not recorded here. Exact model replay and a speed comparison are unavailable.

## Reproduce the parser runs

From the repository root, use `python -I -B -S evaluation/compare_fixhunt.py --sources` to list the six downloads. Inspect the pinned files and save the exact bytes under the printed names in an external directory. The Node script only needs the five documents. Both scripts verify their inputs, run offline, warm up once per project and time 11 in-memory calls. Recorded versions were Node 26.13.0 and CPython 3.12.14 on Windows. Timings exclude startup, file reads, network, grading and human reading.

```sh
# Current checkout, then the pinned fixhunt classifier
node evaluation/compare.mjs /path/to/inputs
python -I -B -S evaluation/compare_fixhunt.py /path/to/inputs

# Replay the original Workbench engine in an empty scratch directory
scratch=$(mktemp -d)
mkdir "$scratch/evaluation"
git archive 1927543bc8979e1bc31a49c8aa0d532e21b64cff extension/core | tar -xf - -C "$scratch"
cp evaluation/compare.mjs "$scratch/evaluation/"
node "$scratch/evaluation/compare.mjs" /path/to/inputs
```

The last block uses a POSIX shell and requires the original commit locally. It restores the frozen policy module and its imports without changing the checkout. Compare statuses and citation ranges across revisions. Latencies vary by run. The scripts print no source passages.
