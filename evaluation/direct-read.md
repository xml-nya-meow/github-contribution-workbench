# Direct reading of contributor rules

One model read five supplied documents in full, grouped by project. The input contained 113,950 Unicode characters including original line endings, counted once per file. Line numbers are one-based. Unknown means these documents do not settle the question. No linked pages, live issue state or project code were consulted.

## pandas

A = `AGENTS.md` (3,450 characters). G = `doc/source/development/contributing.rst` (22,469). Combined input was 25,919 characters.

| Topic | Finding | Lines |
| --- | --- | --- |
| Assisted coding | AI may help write code, tests and docs under the contribution policy. | G22–32, G39 |
| Discussion and PR text | Speak for yourself in issues, PRs and reviews. Translation and grammar edits of your own thoughts are exceptions. Mark verbatim AI evidence with a blockquote or fenced block. | G39–52, A10–11 |
| Agent posting and pushing | Agents must leave issue and PR actions on pandas-dev/pandas to the user, including pushes, opening issues or PRs, and replies. Read-only access is fine. | A6–14 |
| Disclosure | Identify the tool or harness, model, version and applicable effort setting. Attribute work across tools. Disclose language assistance too. | A10–11, G26, G34–37, G44–46 |
| Human review | Fully review and modify generated work. For automated contributions also use a fresh session for pandas-review before opening or requesting review again. Expect review after LGTM, NITS ONLY or a written explanation of remaining findings. | G27–32, G61–81, A16–23 |
| Claim timing | Personally comment `/take` before opening a PR and link the assigned issue. The guide separately mentions a trivial-change exception to issue linkage. External contributors can hold two issues. Seven inactive days without a linked PR can release a claim. | G142–159, G164–173, G216–218, G414–417 |
| Tests | Put appropriate tests first and keep CI green. Lint checks require pre-commit. | G506–512, A27–31 |
| Labels | An existing assignee or any of `Needs Triage`, `Needs Discussion`, `Needs Info`, `Closing Candidate` blocks a new claim. Waiting for review pauses staleness. Change requests or `Needs Issue Assignment` start a 14-day inactivity timer, then 7 stale days to closure. | G145–150, G178–211 |

## LLVM

`llvm/docs/AIToolPolicy.md` (12,196 characters).

| Topic | Finding | Lines |
| --- | --- | --- |
| Assisted coding | Generally allowed with human oversight and disclosure, subject to the issue label below. | 7–10, 22–29, 49–50, 110–116 |
| Discussion and PR text | PR descriptions must be entirely human-written. Elsewhere, separate and label substantial AI text, including edited AI drafts. RFCs must stand without it. Translation and style-preserving proofreading fall outside substantial assistance. Code comments and documentation are outside these communication rules. | 14–18, 52–73 |
| Agent posting and pushing | No agent actions in project spaces without human approval. Published review comments require human review. Push-specific rules are unknown. A council exception names the Bazel-fixer bot. | 101–108, 202–210 |
| Disclosure | Disclose AI assistance in the PR description or beside assisted text. The general section also discusses attribution in commits and other authorship fields. | 9–10, 38–45 |
| Human review | Read and review all generated code and text before requesting review. Take responsibility and be ready to explain it. | 22–29 |
| Claim timing | Unknown. | — |
| Tests | Unknown. | — |
| Labels | No AI tools for fixing a `good first issue`, regardless of experience. | 110–118 |

## Music Blocks v4

`README.md` (6,246 characters). The detailed contributing guide is linked at lines 101–102 and was outside the input.

| Topic | Finding | Lines |
| --- | --- | --- |
| Assisted coding | Unknown. | — |
| Discussion and PR text | AI drafting is unknown. Explain the change and checks, including visual evidence for UI work. Keep one concern per PR, aim below roughly 200 changed lines and target `develop` from `develop`. | 87–97 |
| Agent posting and pushing | Unknown. | — |
| Disclosure | AI disclosure is unknown. | — |
| Human review | Maintainers review PRs. A contributor obligation to review generated work is unknown. | 113–116 |
| Claim timing | Ask in the issue and wait for maintainer assignment before starting. Discuss significant design, structure or scope changes first. | 79–86 |
| Tests | Add tests for changes. Run `npm run lint`, `npm run check` and `npm run test` before pushing. | 94–95 |
| Labels | Unknown. | — |

## Qiskit

`docs/devguide/contributing.md` (69,589 characters).

| Topic | Finding | Lines |
| --- | --- | --- |
| Assisted coding | Allowed with meaningful human work beyond prompting, subject to licensing, authorship and the label restriction below. All contributors must sign the CLA. | 311–315, 359–365, 372–388, 588–596 |
| Discussion and PR text | The contributor must explain the reasoning personally. Generating that explanation with an LLM is unacceptable. Assistance with PR descriptions or comment explanations is discouraged but expressly allowed in general. The exact boundary between assistance and generation remains unclear. | 353–357, 390–393 |
| Agent posting and pushing | The human submits the PR and leads communication. Agents cannot autonomously post code, PRs, issues or comments to the repository. A separate fork-push rule is unknown. | 337–339, 353–354 |
| Disclosure | The checklist mentions substantial use. The detailed rule requires disclosing any generative use for code or public communications in the PR description using the template. | 328–329, 367–368 |
| Human review | Review, understand and be able to explain all submitted code. Every merge goes through code review. | 341–346, 356–357, 411–416 |
| Claim timing | Unknown. Opening an issue before a PR is encouraged and optional. Link an existing issue with `fixes #issue-number` if the PR addresses it. | 260–266, 324–326 |
| Tests | Pass style checks and CI. Before opening a PR, run Python tests, Rust unit tests for native Rust changes and C API tests for C API or Rust work. Additional tests are generally discretionary, with specific expectations for visualizations, Rust and C APIs. | 288–294, 304–305, 760–778, 892–894, 936–943 |
| Labels | `good first issue` bars all generative AI content generation. User-facing changes call for a changelog tag and a reno release note. | 56, 386–388, 307–309 |
