# Design and acceptance plan

## Decision to support

A new contributor has a particular public issue and a possible change in mind. Can they start investigating locally? Is there a prerequisite, another implementation or a reason to wait? An agent can help with code where allowed. Public communication and publication remain separate decisions.

The initial hypothesis is that a source-linked check reduces work lost to missed instructions and stale state. We have no measurement of time saved or PR outcomes. [Prior tools](related-work.md) already offer checks and rechecks. We will test the value of distinguishing applicable sources, actions and changes.

## Small increments

| Module | Contract and failure behavior | Acceptance |
| --- | --- | --- |
| Target | Parse only supported github.com URLs and repository-relative paths. Ignore query strings and fragments. | Reject other hosts, incomplete routes and unsafe paths. |
| Sources | Resolve candidates from a pinned tree per repository. Prefer project files by type, then the owner's public defaults. Carry scope, path, revision and retrieval time. | Local guide plus inherited conduct, local templates, missing listing and nested instructions. |
| Rules | Extract narrow signals with line ranges and action. Preserve unrecognized, conditional and conflicting cases. | Contrast agent posting, generated discussion and coding. Replay the [assignment conflict](cases.md) before and after repair. |
| Work | Inspect issue or PR state, labels, assignments, recent claims, timeline, search results and target branches. Separate closing intent from a mention. | Two implementations, an unrelated mention, a non-default base, changed assignment and a failed search. |
| Decision | Explain hold, discuss, investigate or start locally. Preserve uncertainty even if a stronger reason takes precedence. | Closed and locked work takes priority. No permission or merge forecast from silence. |
| Recheck | Compare the same target and scope against a starting observation. Refresh sources and work independently. | Changes in policy, state, PRs and coverage are visible. No comparison across targets. |
| Brief | Provide a bounded task and only relevant constraints, source pointers, candidate paths and checks. | No raw issue body, pasted commands or automatic model call. |
| Panel | Detect the active page, let the reader start a scan, open sources and recheck. | Switch while a request is pending, lose network, open a real public issue and verify the unpacked extension. |

## Evidence boundaries

GitHub's [community profile](https://docs.github.com/en/rest/metrics/community) summarizes file presence for non-forks. It cannot settle a task decision. Follow [default community files](https://docs.github.com/en/communities/setting-up-your-project-for-healthy-contributions/creating-a-default-community-health-file) per supported type, in .github, root and docs order. A valid local issue template or configuration displaces the default set. README, licenses and AGENTS instructions are local. A directory instruction does not apply to unrelated paths. Distinguish the time of reading a file from the time of a change.

[Closing syntax](https://docs.github.com/en/issues/tracking-your-work-with-issues/using-issues/linking-a-pull-request-to-an-issue) depends on the base branch and the referenced repository. A search match, an assignee or a comment alone cannot prove implementation, ownership or completion. Search indexes and public timeline data can be incomplete. Show skipped pages and failed requests. Never grade maintainers, count stars as suitability or issue a permission certificate.

Use a fixed set of HTTPS origins, anonymous reads, bounded responses and no credentials, tracking or remote scripts. Render untrusted values as text. Do not follow arbitrary links as instructions. Recheck on demand to limit requests. Start with the [Chromium side panel](https://developer.chrome.com/docs/extensions/reference/api/sidePanel) and native modules. A shared core should work without a browser.

## Evaluation

Freeze examples with source pointers and expected actions before testing. Reserve unseen repositories. Record misses, false signals, stale observations, duplicate-work distinctions, request failures and brief length. Separate model-reviewed cases from independently human-labeled cases. For paired comparisons use identical revisions, task, access and elapsed-time definition. Compare an unassisted direct model read and the tools' actual outputs when available. A source review cannot substitute for those runs. Measure reading time with people separately from network time.

Only after this loop works, consider a local preflight for scope, executed tests and disclosure, or a maintainer preview for ambiguous instructions. Any integration must preserve the distinction between evidence and authorization.
