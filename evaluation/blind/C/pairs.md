# PR body references, set T3

Frozen on 2027-01-02 UTC. I looked for distinct reference forms in public GitHub PR bodies before consulting any classifier or its tests. I selected four PRs per repository, including one misleading number per repository. Searches included “fixes”, “part of”, “related to” and names of sibling repositories. Most candidates came from PRs updated before May 2026. I also looked for an open PR and an older cross-repository example.

I checked the repository default branch, each PR's base, merge status and last update, and the canonical local issue URL through the GitHub connector. Each excerpt is a contiguous substring of the PR body of at most 20 whitespace-separated words. The issue column always points to a real issue in the PR repository, including for negative controls.

I labeled explicit intent to close the local issue on the default branch as `closing` regardless of whether the PR merged. A partial fix, general reference or backport to another branch counts as `mention`. A foreign reference or a hidden template example counts as `none`.

The sample is purposive and small. It measures interpretation of the excerpts alone. It does not measure observed automatic closure, implementation coverage, or search recall. PRs and branch settings can change after capture. Each timestamp in `pairs.json` records the PR update time.

| Repository | PR body | Local issue |
| --- | --- | --- |
| apache/airflow | [#66087](https://github.com/apache/airflow/pull/66087) | [#63934](https://github.com/apache/airflow/issues/63934) |
| apache/airflow | [#65831](https://github.com/apache/airflow/pull/65831) | [#65402](https://github.com/apache/airflow/issues/65402) |
| apache/airflow | [#65814](https://github.com/apache/airflow/pull/65814) | [#62887](https://github.com/apache/airflow/issues/62887) |
| apache/airflow | [#59658](https://github.com/apache/airflow/pull/59658) | [#666](https://github.com/apache/airflow/issues/666) |
| flutter/flutter | [#185774](https://github.com/flutter/flutter/pull/185774) | [#185831](https://github.com/flutter/flutter/issues/185831) |
| flutter/flutter | [#185737](https://github.com/flutter/flutter/pull/185737) | [#112232](https://github.com/flutter/flutter/issues/112232) |
| flutter/flutter | [#185786](https://github.com/flutter/flutter/pull/185786) | [#184810](https://github.com/flutter/flutter/issues/184810) |
| flutter/flutter | [#159498](https://github.com/flutter/flutter/pull/159498) | [#56790](https://github.com/flutter/flutter/issues/56790) |
| ansible/ansible | [#86840](https://github.com/ansible/ansible/pull/86840) | [#86749](https://github.com/ansible/ansible/issues/86749) |
| ansible/ansible | [#86817](https://github.com/ansible/ansible/pull/86817) | [#86268](https://github.com/ansible/ansible/issues/86268) |
| ansible/ansible | [#83983](https://github.com/ansible/ansible/pull/83983) | [#83981](https://github.com/ansible/ansible/issues/83981) |
| ansible/ansible | [#86807](https://github.com/ansible/ansible/pull/86807) | [#1234](https://github.com/ansible/ansible/issues/1234) |
