# GitHub Contribution Workbench

[中文安装与使用](docs/zh.md) · [Evaluation](evaluation/README.md) · [Design](docs/design.md) · [Related work](docs/related-work.md) · [Cases](docs/cases.md)

Before spending an evening on a fix, check what the project asks of contributors, whether someone has already started and what changed since your first look.

This is a read-only Chromium side panel for public GitHub pages. The interface is in Simplified Chinese. The rule detector handles a limited set of English patterns and a few Chinese phrases. Read the linked sources before acting.

**Development snapshot.** Download [main](https://github.com/xml-nya-meow/github-contribution-workbench/archive/refs/heads/main.zip) for the optional Codex reader. The published release predates this work. The [local pattern detector](evaluation/blind/results.md) missed an invitation requirement and an adopted policy in earlier tests. Always check the eligibility rules and exceptions yourself.

<img align="right" width="246" alt="Side panel showing an open PR that may cover the issue. Synthetic demo project." src="docs/side-panel.png">

## Try it

1. Download [main](https://github.com/xml-nya-meow/github-contribution-workbench/archive/refs/heads/main.zip) or clone this repository. Extract the ZIP first.
2. In Chrome 116 or later, open `chrome://extensions`, enable Developer mode and choose **Load unpacked**. Select the **extension** directory containing manifest.json. No build, package install, sign-in or token is required.
3. Open a public [repository](https://github.com/github/gitignore), [issue](https://github.com/pandas-dev/pandas/issues/72622) or [PR](https://github.com/pandas-dev/pandas/pull/72505). Click the extension icon. Check the target and optionally specify a code directory.
4. Select **检查贡献条件** to read public evidence. Expand each rule to inspect its source. The screenshot shows a synthetic issue where a PR already proposes a fix.
5. Look for **待人工判断** to inspect passages with no automatic verdict. For PRs, verify the target branch and pinned commit. Use **提交前重查** to compare against the first check. **给 Codex 的摘要** lets you enter your own goal and preview a brief before copying it.

The panel makes no comments, claims, pushes or model calls. It suggests whether to investigate, discuss, start local reproduction or wait. The decision stays with you.

<br clear="right">

## Read the rules with Codex

**Use full text for the first check.** In the [ten-repository comparison](evaluation/numbered/README.md), all eight shortened inputs led to a full reread. Measured input rose 76.9% and elapsed time rose 41.1%. The other two sets were already complete. Original scores and later locator repairs are reported separately.

Open **用已有 Codex 核对规则** after a check. Preview the public guides, copy them to a fresh read-only Codex conversation and paste the JSON back. Select **核对段落与版本**. Codex supplies paragraph numbers. The panel reconstructs the pinned text and links locally. Check the actor, timing, prerequisites and independently cited exceptions in context. Located findings remain separate from the task recommendation. An unchanged recheck can revalidate a previous reading in memory without a new model call. This preserves previous mistakes too.

Full text is the default for the documents found. **改用按需阅读** keeps an outline and selected passages. If Codex asks for more, copy the full prompt and check the new answer. The [quote-based experiment](evaluation/semantic/README.md) remains available for regression. Older answers need a fresh reading.

For a terminal workflow use Node 22.12+ and a compatible signed-in [Codex CLI](https://developers.openai.com/codex/noninteractive/). Only `--codex` sends public source passages for inference. This consumes account usage. The optional `--audit` adds another turn for nearby context when at least one finding has a verified location.

```sh
node scripts/semantic.mjs https://github.com/tj/commander.js
node scripts/semantic.mjs https://github.com/tj/commander.js --codex
node scripts/semantic.mjs https://github.com/tj/commander.js --codex --audit
```

The first command previews the prompt. Use `--verify` with a raw JSON answer on stdin to re-read the sources and check citations. Choose the same mode as the preview. The optional `--demand` mode (alias `--compact`) can request a second, full turn. Adding `--audit` can therefore use up to three calls. Beyond 90,000 source characters, explicitly select `--full` or `--demand` for an automated call. The CLI starts in a temporary directory, ignores user configuration and requests an ephemeral read-only run with tools disabled. Use a trusted CLI installation. Treat all source and model text as untrusted. Check `gaps`, `unknown`, `rejected` and `needsReview`. A valid paragraph number may point to unrelated text. Fenced code may be displayed only as context alongside its preceding paragraph. Inspect that paragraph to distinguish mandatory steps from examples.

## What to verify

* **Scope** — project files take priority per supported community-file type. Directory instructions follow the selected path. The panel links to pinned revisions and distinguishes coding assistance, public writing, disclosure and agent actions.
* **Activity** — assignments, possible claims, related commits and PRs are different signals. A textual mention alone cannot establish a duplicate. Search may miss work.
* **Freshness** — the panel retains the last eight target and directory combinations in memory. Rechecks refresh current task data and branch tips. Closing the panel ends the session. Failed lookups are shown separately.
* **Limits** — no rule found means unknown. Only a subset of policy language and linked documents is recognized. The [first unseen evaluation](evaluation/first-run.md) shows why reading the source matters.

## Privacy and requests

The extension reads the active GitHub URL to detect the page. Only a requested check sends anonymous GET requests to api.github.com and raw.githubusercontent.com. The repository and task identifier go to GitHub. The optional goal stays in the panel unless you copy it. No trackers, credentials, background scans, remote scripts or external model services. The checker reads public content as untrusted text. Review any source before using its advice.

Anonymous REST requests have a [shared budget](https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api). We observed 12 regular API calls, one search and five raw reads for a cold issue check. See the [full measurements](evaluation/README.md). A check can fail or return only part of the evidence.

## Test and package

Use Node 22.12 or newer. The runtime and default tests have no package dependencies.

```sh
npm test
node scripts/package.mjs
```

The packager uses Git archive on a clean checkout and prints the commit and ZIP checksum. The extension in the archive is the source you can inspect. [Optional acceptance runs](evaluation/README.md) cover a native browser panel, pinned documents, live requests and offline comparisons.

## Next

The next research question is how to preserve operational details while avoiding repeated reading and unsupported permissions.

[Apache-2.0](LICENSE). The referenced projects retain their own licenses.
