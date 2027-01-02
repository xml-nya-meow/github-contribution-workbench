# GitHub Contribution Workbench

[中文安装与使用](docs/zh.md) · [Evaluation](evaluation/README.md) · [Design](docs/design.md) · [Related work](docs/related-work.md) · [Cases](docs/cases.md)

Before spending an evening on a fix, check what the project asks of contributors, whether someone has already started and what changed since your first look.

This is a read-only Chromium side panel for public GitHub pages. The interface is in Simplified Chinese. The rule detector handles a limited set of English patterns and a few Chinese phrases. Read the linked sources before acting.

**Development snapshot.** On the [final unseen sample](evaluation/blind/results.md) the detector matched 10 of 28 explicit decisions. It missed an invitation requirement for opening PRs and an adopted AI policy. Check the contribution and PR sections yourself, including referenced policies. For the current development version use [main](https://github.com/xml-nya-meow/github-contribution-workbench/archive/refs/heads/main.zip). The published release predates these checks.

<img align="right" width="246" alt="Side panel showing an open PR that may cover the issue. Synthetic demo project." src="docs/side-panel.png">

## Try it

1. Download the [latest release](https://github.com/xml-nya-meow/github-contribution-workbench/releases/latest) or clone this repository. Extract the ZIP first.
2. In Chrome 116 or later, open `chrome://extensions`, enable Developer mode and choose **Load unpacked**. Select the **extension** directory containing manifest.json. No build, package install, sign-in or token is required.
3. Open a public [repository](https://github.com/github/gitignore), [issue](https://github.com/pandas-dev/pandas/issues/72622) or [PR](https://github.com/pandas-dev/pandas/pull/72505). Click the extension icon. Check the target and optionally specify a code directory.
4. Select **检查贡献条件** to read public evidence. Expand each rule to inspect its source. The screenshot shows a synthetic issue where a PR already proposes a fix.
5. Look for **待人工判断** to inspect passages with no automatic verdict. For PRs, verify the target branch and pinned commit. Use **提交前重查** to compare against the first check. **给 Codex 的摘要** lets you enter your own goal and preview a brief before copying it.

No comments, claims, pushes or model calls are made. The panel suggests whether to investigate, discuss, start local reproduction or wait. The decision stays with you.

<br clear="right">

## What to verify

* **Scope** — project files take priority per supported community-file type. Directory instructions follow the selected path. The panel links to pinned revisions and distinguishes coding assistance, public writing, disclosure and agent actions.
* **Activity** — assignments, possible claims, related commits and PRs are different signals. A textual mention alone cannot establish a duplicate. Search may miss work.
* **Freshness** — the panel retains the last eight target and directory combinations in memory. Rechecks refresh current task data and branch tips. Closing the panel ends the session. Failed lookups are shown separately.
* **Limits** — no rule found means unknown. Only a subset of policy language and linked documents is recognized. The [first unseen evaluation](evaluation/first-run.md) shows why reading the source matters.

## Privacy and requests

The extension reads the active GitHub URL to detect the page. Only a requested check sends anonymous GET requests to api.github.com and raw.githubusercontent.com. The repository and task identifier go to GitHub. The optional goal stays in the panel unless you copy it. No trackers, credentials, background scans, remote scripts or external model services. The checker reads public content as untrusted text. Review any source before using its advice.

Anonymous REST requests have a [shared budget](https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api). We observed 12 regular API calls, one search and five raw reads for a cold issue check. See the [full measurements](evaluation/README.md). A check can fail or return only part of the evidence.

## Test and package

Use Node 22 or newer. The runtime and default tests have no package dependencies.

```sh
npm test
node scripts/package.mjs
```

The packager uses Git archive on a clean checkout and prints the commit and ZIP checksum. The extension in the archive is the source you can inspect. [Optional acceptance runs](evaluation/README.md) cover a native browser panel, pinned documents, live requests and offline comparisons.

## Next

The first priority is broader independent evaluation of missed rules, exceptions and incomplete work links. A local PR preflight, maintainer policy preview and CLI or MCP clients can build on the [core](extension/core) later.

[Apache-2.0](LICENSE). The referenced projects retain their own licenses.
