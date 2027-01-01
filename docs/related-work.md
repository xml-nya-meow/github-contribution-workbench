# Related work

The question here is what a new contributor should check before investing time in one public issue. This is a source review, not a performance comparison.


## Contribution preflight

Source review on 2027-01-01. The links pin the code and tests inspected. We did not run either suite or copy code, prompts or fixtures.

### gitworthy

The [0.4.1 manifest](https://github.com/trippyogi/gitworthy/blob/cffa82a74637042783f8f70d57238a7673506338/package.json#L1-L11) and [MIT license](https://github.com/trippyogi/gitworthy/blob/cffa82a74637042783f8f70d57238a7673506338/LICENSE) are from `cffa82a`. Its [agent workflow](https://github.com/trippyogi/gitworthy/blob/cffa82a74637042783f8f70d57238a7673506338/skills/gitworthy/SKILL.md#L15-L33) already calls for checking policy and rechecking the task. [Linked work](https://github.com/trippyogi/gitworthy/blob/cffa82a74637042783f8f70d57238a7673506338/src/core/linked-work.ts#L441-L490) combines timeline events, comments, search and title overlap. An explicit open closing PR can [short-circuit further checks](https://github.com/trippyogi/gitworthy/blob/cffa82a74637042783f8f70d57238a7673506338/src/core/worth-check.ts#L403-L431). [Tests](https://github.com/trippyogi/gitworthy/blob/cffa82a74637042783f8f70d57238a7673506338/test/worth-check-linked-work.test.ts#L22-L45) expect `SKIP` for that case and `VERIFY` for assignment or a prior unmerged attempt.

The [policy reader](https://github.com/trippyogi/gitworthy/blob/cffa82a74637042783f8f70d57238a7673506338/src/core/contrib-policy.ts#L6-L19) lists seven paths and a 24-hour cache lifetime. It [selects one category per section or marks a tie ambiguous](https://github.com/trippyogi/gitworthy/blob/cffa82a74637042783f8f70d57238a7673506338/src/core/contrib-policy.ts#L67-L115). A single AI category cannot by itself distinguish code assistance, drafting an issue and posting a comment. Compare `gitworthy policy` and `gitworthy check` on that distinction and on explicit closing links versus mentions. Record cache age and API access for both runs.

### Pullflight

The [source manifest](https://github.com/MohamedO6/pullflight/blob/49867948b1c251903b048e1a933acbd463c37bd1/pyproject.toml#L5-L21) at `4986794` declares 0.4.2 under [MIT](https://github.com/MohamedO6/pullflight/blob/49867948b1c251903b048e1a933acbd463c37bd1/LICENSE). [PyPI provenance](https://pypi.org/project/pullflight/0.4.2/#files) identifies [a different publishing commit](https://github.com/MohamedO6/pullflight/tree/d4d3fee80a91b4266e9971ca5236eace01b783e3). The [tree comparison](https://github.com/MohamedO6/pullflight/compare/d4d3fee80a91b4266e9971ca5236eace01b783e3...49867948b1c251903b048e1a933acbd463c37bd1) shows changes to the publishing workflow, publishing guide and skill. The Python modules and tests cited below have identical Git blob IDs in both trees.

The public [policy reader](https://github.com/MohamedO6/pullflight/blob/49867948b1c251903b048e1a933acbd463c37bd1/preflight/commands.py#L76-L113) quotes matching lines with paths and numbers. As [the tests confirm](https://github.com/MohamedO6/pullflight/blob/49867948b1c251903b048e1a933acbd463c37bd1/tests/test_tools.py#L41-L81), it includes owner defaults for contributing guides and PR templates even when the project has its own file. The [issue command](https://github.com/MohamedO6/pullflight/blob/49867948b1c251903b048e1a933acbd463c37bd1/preflight/commands.py#L225-L265) checks state, assignment and body cues from the issue response and leaves related PRs to the reader. Use these as separate baselines for retrieving evidence and assessing assignment. Test an owner default shadowed by a local guide and a new linked PR that leaves the issue body unchanged.

For later PR review, [local rules](https://github.com/MohamedO6/pullflight/blob/49867948b1c251903b048e1a933acbd463c37bd1/preflight/rules.py#L47-L106) and [decision tests](https://github.com/MohamedO6/pullflight/blob/49867948b1c251903b048e1a933acbd463c37bd1/tests/test_decisions.py#L8-L27) separate mandatory checks from the score. [MCP tools](https://github.com/MohamedO6/pullflight/blob/49867948b1c251903b048e1a933acbd463c37bd1/preflight/server.py#L14-L56) expose diff and assertion inspection. The [browser preview](https://github.com/MohamedO6/pullflight/blob/49867948b1c251903b048e1a933acbd463c37bd1/site/worker.js#L16-L49) counts five metadata signals and limits the file list to 100. A changed test path alone cannot establish that an assertion ran or that it covers the bug.

## Adjacent tools

These observations come from reading pinned source and test files on 2027-01-01. The tests describe expected behavior. We did not run the projects or copy their implementations.

### fixhunt · 4b0991a5 · [MIT](https://github.com/Claniel/fixhunt/blob/4b0991a5f4eefc15fc33f46d0581b992f78e1bba/LICENSE)

The [policy classifier](https://github.com/Claniel/fixhunt/blob/4b0991a5f4eefc15fc33f46d0581b992f78e1bba/src/fixhunt/policy.py#L395-L434) combines file matches and curated evidence, picks one headline label by priority and retains up to ten distinct findings. It already [distinguishes restrictions on conversation from bans on code](https://github.com/Claniel/fixhunt/blob/4b0991a5f4eefc15fc33f46d0581b992f78e1bba/src/fixhunt/policy.py#L94-L115). Its [tests](https://github.com/Claniel/fixhunt/blob/4b0991a5f4eefc15fc33f46d0581b992f78e1bba/tests/test_policy.py#L109-L166) cover optional disclosure, qualified bans, wrapped sentences and code blocks.

**Design implication.** Preserve each action separately. A project can allow coding assistance, require disclosure and forbid generated comments at the same time. An agent instruction file alone leaves those permissions unknown.

### GitSense · a6f55def · [MIT](https://github.com/he-yufeng/GitSense/blob/a6f55def21c7c9140fc78bf8fe99394cdb2b7e08/LICENSE)

GitSense [ranks skill matches locally](https://github.com/he-yufeng/GitSense/blob/a6f55def21c7c9140fc78bf8fe99394cdb2b7e08/gitsense/matcher.py#L57-L111) and [measures review wait](https://github.com/he-yufeng/GitSense/blob/a6f55def21c7c9140fc78bf8fe99394cdb2b7e08/gitsense/calibrate.py#L88-L154) using a contributor’s merged PRs. Its optional [claim detector](https://github.com/he-yufeng/GitSense/blob/a6f55def21c7c9140fc78bf8fe99394cdb2b7e08/gitsense/finder.py#L28-L71) checks recent comment phrases with a default 60-day window. [Tests](https://github.com/he-yufeng/GitSense/blob/a6f55def21c7c9140fc78bf8fe99394cdb2b7e08/tests/test_claims.py#L16-L37) cover English, Chinese, ordinary questions and stale claims. A [failed lookup](https://github.com/he-yufeng/GitSense/blob/a6f55def21c7c9140fc78bf8fe99394cdb2b7e08/gitsense/finder.py#L160-L180) can yield the same empty claim field as a completed check.

**Design implication.** Distinguish a comment expressing interest, an assignee and a linked PR. Show the date and source. Keep incomplete coverage visible even when no match was returned.

### Refined GitHub · a2511712 · [MIT](https://github.com/refined-github/refined-github/blob/a251171265115707ac48b48c473279f64421783e/license)

The [locked-conversation feature](https://github.com/refined-github/refined-github/blob/a251171265115707ac48b48c473279f64421783e/source/features/locked-issue.tsx#L10-L51) gates activation by page type and lock status, handles multiple PR headers and uses abortable observers. The [feature gate tests](https://github.com/refined-github/refined-github/blob/a251171265115707ac48b48c473279f64421783e/source/helpers/feature-utils.test.ts#L8-L75) exercise required, included and excluded conditions.

**Design implication.** Test navigation independently from rendering. Switching issues while requests are pending must never leave the previous result attached to the new page. Prefer a single panel over repeated edits to GitHub’s DOM.

### Code understanding and handoff

Official documentation reviewed on 2027-01-01, without runtime evaluation. [DeepWiki](https://docs.devinenterprise.com/work-with-devin/deepwiki) describes generated repository guides, architecture diagrams and source links. [RepoPrompt 1.9](https://repoprompt.com/docs/overview/how-it-works/) describes selecting files, line ranges and code maps within a context budget. For a contribution decision, keep links to primary sources available to the reader. Give the coding assistant a short task brief and only the relevant evidence, with explicit gaps where a constraint or entry point is unknown.
