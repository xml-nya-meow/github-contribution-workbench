# Continued-reading sample

We screened the [fixed order](protocol.md) through candidate 14. All six eligible projects had three distinct public issues including both open and closed states. No lower-ranked candidate was needed. The table records visible source line coverage in the opening prompt. The earlier 12 and the previous ten are excluded.

| Rank | Project | Source characters | Initial / visible lines | Outcome |
| ---: | --- | ---: | ---: | --- |
| 1 | neovim/neovim | 16,406 | 195 / 309 | Included |
| 2 | google/adk-python | 17,414 | 324 / 324 | Full by selector |
| 3 | screenpipe/screenpipe | 31,693 | 325 / 588 | Included |
| 4 | pytorch/pytorch | 94,173 | 450 / 1,388 | Over size limit |
| 5 | seerr-team/seerr | 18,332 | 127 / 200 | Included |
| 6 | Automattic/wp-calypso | 0 | — | No guide at the three paths |
| 7 | bytedance/deer-flow | 36,619 | 407 / 639 | Included |
| 8 | mlflow/mlflow | 34,639 | 442 / 666 | Included |
| 9 | run-llama/llama_index | 6,193 | 102 / 102 | Full by selector |
| 10 | obsproject/obs-studio | 11,807 | 87 / 87 | Full by selector |
| 11 | sympy/sympy | 4,212 | 66 / 66 | Full by selector |
| 12 | Homebrew/brew | 14,442 | 120 / 120 | Full by selector |
| 13 | moby/moby | 10,679 | 117 / 117 | Full by selector |
| 14 | OpenRefine/OpenRefine | 13,824 | 136 / 244 | Included |

For each selected project, we used GitHub's public issue search in descending creation order and inspected up to 28 results. We varied issue types and rotated the order. The 18 cases include 10 open and 8 closed. The [roster](roster.json) retains the source bytes' hashes and the digests of the supplied facts. No title, body, comment, author or assignee name is published. A missing label or assignment field remains unknown.

All 12 listed files were read from raw GitHub at their respective commits. A file can contain just a pointer. For example, [MLflow's AGENTS.md](https://github.com/mlflow/mlflow/blob/3139c04461ca153ffd595a94a92b0cdb486d831e/AGENTS.md) returned only a filename. We do not follow that pointer or infer its contents. Linked policies, other guides, comments and related work remain unchecked. This is a comparison on the supplied files.

Counts of source characters use JavaScript string length. Line counts use the workbench's visible numbered paragraphs. Neither is a token estimate.
