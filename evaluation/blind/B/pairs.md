# Second blind sample of PR descriptions

I selected four public, active repositories from four organizations and four distinct PRs per repository. I froze this sample on 2027-01-02 UTC before seeing implementation code, test fixtures, other samples or predictions. The 16 examples include 6 closing statements, 6 mentions and 4 negative controls. Five PRs were open, seven merged and four closed without merging.

## Collection

I searched public PR descriptions using words such as “fixes”, “resolves”, “related” and “does not fix”, varying PR status and target branch. I selected short examples that cover different interpretations, including two non-default targets, explicit negation, inline example text, repeated keywords, qualified references and confusable issue numbers. For negative controls I paired a real PR with a real local issue whose number collides with an external or illustrative reference, or prefixes a longer number.

I checked each repository's visibility and default branch through the GitHub connector. I fetched each local issue and rejected candidates that led to pull requests. For each selected PR I rechecked its base, merge flag, state, timestamp and exact contiguous excerpt against the PR metadata. The `updatedAt` field is the PR update time. Internal line breaks and Markdown are retained. The source links below follow the order in `pairs.json`.

## Labels

- `closing` means that the author explicitly proposes to close the local issue in a PR targeting the observed default branch. This includes unambiguous keywords immediately preceding a full local issue URL.
- `mention` means that the description refers to the local issue without a qualifying closing statement. This includes explicit negation and a fix proposed on another branch.
- `none` means the excerpt contains no real reference to the selected local issue.

I used [GitHub's documentation on linking PRs and issues](https://docs.github.com/en/issues/tracking-your-work-with-issues/using-issues/linking-a-pull-request-to-an-issue) for the keyword and branch conditions. Labels describe intent in the excerpt. PR status is a separate observation. No check was made of automatic linking, manual links, commits, comments, eventual issue resolution or the historical default branch.

## Limits

This is a purposive, English-language, single-annotator sample. It tests short excerpts in isolation. It cannot measure prevalence, full-description interpretation, PR discovery or generalization across GitHub. Public text, branch names and states may change after collection.

## Sources

- [rust-lang/rust PR #168482](https://github.com/rust-lang/rust/pull/168482) and [issue #168456](https://github.com/rust-lang/rust/issues/168456)
- [rust-lang/rust PR #167199](https://github.com/rust-lang/rust/pull/167199) and [issue #129080](https://github.com/rust-lang/rust/issues/129080)
- [rust-lang/rust PR #167521](https://github.com/rust-lang/rust/pull/167521) and [issue #70](https://github.com/rust-lang/rust/issues/70)
- [rust-lang/rust PR #165113](https://github.com/rust-lang/rust/pull/165113) and [issue #164588](https://github.com/rust-lang/rust/issues/164588)
- [microsoft/vscode PR #355151](https://github.com/microsoft/vscode/pull/355151) and [issue #237180](https://github.com/microsoft/vscode/issues/237180)
- [microsoft/vscode PR #353155](https://github.com/microsoft/vscode/pull/353155) and [issue #353149](https://github.com/microsoft/vscode/issues/353149)
- [microsoft/vscode PR #354180](https://github.com/microsoft/vscode/pull/354180) and [issue #134921](https://github.com/microsoft/vscode/issues/134921)
- [microsoft/vscode PR #268141](https://github.com/microsoft/vscode/pull/268141) and [issue #456](https://github.com/microsoft/vscode/issues/456)
- [elastic/elasticsearch PR #171995](https://github.com/elastic/elasticsearch/pull/171995) and [issue #171993](https://github.com/elastic/elasticsearch/issues/171993)
- [elastic/elasticsearch PR #166361](https://github.com/elastic/elasticsearch/pull/166361) and [issue #164391](https://github.com/elastic/elasticsearch/issues/164391)
- [elastic/elasticsearch PR #172017](https://github.com/elastic/elasticsearch/pull/172017) and [issue #17175](https://github.com/elastic/elasticsearch/issues/17175)
- [elastic/elasticsearch PR #171363](https://github.com/elastic/elasticsearch/pull/171363) and [issue #147847](https://github.com/elastic/elasticsearch/issues/147847)
- [kubernetes/kubernetes PR #142202](https://github.com/kubernetes/kubernetes/pull/142202) and [issue #140650](https://github.com/kubernetes/kubernetes/issues/140650)
- [kubernetes/kubernetes PR #145598](https://github.com/kubernetes/kubernetes/pull/145598) and [issue #1549](https://github.com/kubernetes/kubernetes/issues/1549)
- [kubernetes/kubernetes PR #141500](https://github.com/kubernetes/kubernetes/pull/141500) and [issue #141178](https://github.com/kubernetes/kubernetes/issues/141178)
- [kubernetes/kubernetes PR #145177](https://github.com/kubernetes/kubernetes/pull/145177) and [issue #144960](https://github.com/kubernetes/kubernetes/issues/144960)
