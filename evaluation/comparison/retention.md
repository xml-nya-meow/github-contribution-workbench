# Where did the same repository save both input and time?

In the three-issue runs, the only repository that saved cumulative input and wall time while retaining the full reader's correct judgments was **Dune 3D**. Both readers saw its full guide from the start. Its four positive checks cover [one AI rule](https://github.com/dune3d/dune3d/blob/016dc0d06938a0e576da5585dd4399238b2329af/CONTRIBUTING.md#L16-L22) and its use on three issues. This result offers little evidence for the benefit of a shorter opening.

This is an exploratory comparison after grading. The public inputs, labels, judgments, timings and original scores are unchanged. Each row below counts repositories in one study and one window. The stages overlap. Keep the studies separate.

## How to read the counts

Each column after the sample size **adds** a requirement to the previous column.

1. **Saved both** requires strictly fewer cumulative input tokens and strictly less elapsed time than the full conversation on the same repository. Use unrounded values. This counts even a small time difference in a single run.
2. **Retained** also requires that the full reader had at least one strict hit, and that the other method kept every one of its strict hits and correct positive categories. Where the reference and full reader both abstained, the other method must also abstain. A gain on a different question cannot offset a loss.
3. **Lower uncached** additionally requires fewer input tokens after subtracting reported cache hits.
4. **Complete** additionally requires strict support for every positive reference and no extra judgment on an unknown. A strict hit requires the category, source location and support for the key conditions.

| Study | Window | Projects | Saved both | Retained | Lower uncached | Complete |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| [Separate issues](../incremental/README.md) | Policy | 12 | 0 | 0 | 0 | 0 |
| | Through first | 12 | 3 | 1 | 1 | 1 |
| | Later two | 12 | 5 | 3 | 0 | 0 |
| | Three issues | 12 | 5 | 1 | 1 | 1 |
| [Same thread](../continued/README.md) | Policy | 6 | 0 | 0 | 0 | 0 |
| | Through first | 6 | 0 | 0 | 0 | 0 |
| | Later two | 6 | 2 | 1 | 0 | 0 |
| | Three issues | 6 | 0 | 0 | 0 | 0 |
| [Updated reader](../followup/README.md) | Policy | 3 | 0 | 0 | 0 | 0 |
| | Through first | 3 | 0 | 0 | 0 | 0 |
| | Later two | 3 | 1 | 0 | 0 | 0 |
| | Three issues | 3 | 0 | 0 | 0 | 0 |

## Why totals can mislead

* In the first study Burn gained three strict hits overall while losing support for a review requirement. Vite tied at 15/19 but lost the category for linking an issue. Both saved time and cumulative input.
* MLflow retained one of one earlier strict hits in the later pair. It saved about 0.38 seconds and 2,344 input tokens, including cached input. Uncached input rose by 94. It still missed one positive reference and made an extra judgment on an unknown.
* Quarkus saved about 25.91 seconds on the last two questions. Both readers scored one strict hit out of five there. The updated reader lost three category matches, on coding in two issues and testing in one. See the [case notes](../followup/README.md).

The later pair excludes the cost and the answers from the first visit. Retention alone cannot establish absolute correctness, agreement on unsupported claims, completeness of the source set or reproducible speed. Similar errors can survive in both methods. The samples were small, each pair ran once, and the reference and support reviews had model assistance.

## Inspect offline

Run each study separately from the repository root. These commands use the checked public records. They make no network or model requests. A line for a cost-saving repository includes the unrounded measurements and the locations of any losses. Step zero denotes the policy reading.

```sh
node evaluation/comparison/retention-report.mjs
node evaluation/comparison/retention-report.mjs --continued
node evaluation/comparison/retention-report.mjs --followup
```
