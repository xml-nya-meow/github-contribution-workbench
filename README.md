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

**Full text is the default.** In a [paired study of 12 new projects and 36 real issues](evaluation/incremental/README.md), reading on demand and using separate issue excerpts cut cumulative input by 52.6% over three issues. Uncached input rose 37.4% and total time rose 2.5%. More issue judgments had complete support overall, but the four projects that actually shortened the first reading lost key conditions. Check permissions, timing and exceptions against the source.

A [separate six-project comparison on long guides](evaluation/continued/README.md) kept the conversation open for both methods. On-demand reading reduced peak input but used 24.2% more cumulative input and took 30.4% longer. Fully supported results fell from 48 to 37 out of 82.

On [three further projects](evaluation/followup/README.md), the updated reader reused the policy for all six later questions. Those questions used 12.5% less input and took about the same time. Including the first visit, total input rose 13.5% and time rose 5.3%. All three net gains in fully supported decisions came from one disclosure clause.

A [per-project check](evaluation/comparison/retention.md) found only one complete batch that saved both input and time while keeping every earlier correct category and strict hit. It began with the full text in both methods. To inspect the three studies separately in Chinese, run `node evaluation/comparison/build.mjs comparison.html --all` with Node 22.12 or later and open the file offline.

Open **用已有 Codex 核对规则** after a check. Preview the public guides, copy them to a fresh read-only Codex conversation and paste the JSON back. Select **核对段落与版本**. Codex supplies paragraph numbers. The panel reconstructs the pinned text and links locally. Check the actor, timing, prerequisites and independently cited exceptions in context. Located findings remain separate from the task recommendation. An unchanged recheck can revalidate a previous reading in memory without a new model call. This preserves previous mistakes too.

**改用按需阅读** offers an outline and selected passages when the reduction is meaningful. Paste each evidence request back, press **核对段落与版本**, then send **复制补充原文** to the **same conversation**. Up to three requests can return newly needed sections or individual paragraphs. A short or dense guide may arrive in full. If coverage, conditions or examples are unclear, switch to full text in a fresh conversation.

On another issue in the same repository, run a fresh check first. **复用同仓规则** is available when the scope, pins, sources, selection and reading format match. The panel replays the original passage requests and resolves the citations again. Review how the conditions apply to this particular task. Your goal, assignments, labels and related work stay with their own issue. A new branch tip, unread policy source or incomplete inventory prevents reuse.

For a terminal workflow use Node 22.12+ and a compatible signed-in [Codex CLI with app server](https://developers.openai.com/codex/app-server/). Automated readings require `--codex` and consume account usage. The optional `--audit` reviews located claims with nearby context in a separate conversation.

```sh
node scripts/semantic.mjs https://github.com/tj/commander.js
node scripts/semantic.mjs https://github.com/tj/commander.js --codex
node scripts/semantic.mjs https://github.com/tj/commander.js --codex --audit
node scripts/semantic.mjs https://github.com/tj/commander.js --demand --codex
node scripts/issues.mjs --codex --full https://github.com/tj/commander.js/issues/2726 https://github.com/tj/commander.js/issues/2722
node scripts/issues.mjs --codex --full --advise --share-history https://github.com/tj/commander.js/issues/2726 https://github.com/tj/commander.js/issues/2722
```

The first command previews the prompt. For manual verification, pipe the JSON answer to the same command with `--verify`. If the model requests evidence, pass a JSON array of its requests in order, appending the final answer when available. Paste each `nextPrompt` into the original chat. The command fetches fresh sources on every verification. Automated `--demand` (alias `--compact`) handles these exchanges within one turn. One turn can involve multiple model requests. For more than 90,000 source characters, choose `--full` or `--demand` explicitly.

The batch command requires public issue URLs from one repository and accepts `--scope=src`. It checks each task on GitHub. Where possible it reuses the first policy reading in memory without another inference. Add `--advise` for one separate Codex question per available issue about prior discussion, assisted coding and tests. This also sends the public title, labels, state, assignment and activity flags. Each question uses original evidence near the earlier citations. An omitted rule may stay missing. Check the issue and its sources directly before acting.

To keep the full source visible throughout, choose `--full --advise --share-history`. This sends just the next question to the same temporary Codex thread after fresh checks. Earlier issue facts **and answers** remain in that conversation. Leave this flag off for separate contexts. A changed reading, missing check or invalid response interrupts sharing. Review the issue number and evidence on every answer.

For a shared conversation that can ask for missing sections even after the first policy answer, use `--demand --advise --share-history`. The three-lookup limit applies to the whole thread. Inspect `advice.delivery` for each expansion. The original policy answer stays fixed.

The automated path requests temporary read-only threads with isolated tools. Only local numbered passages are available for lookup. This uses experimental CLI capabilities tested with 0.180.0-alpha.5.1. If isolation cannot be confirmed the reader stops. The manual workflow remains available. Check `gaps`, `unknown`, `rejected` and `needsReview`. Locating a paragraph does not verify the claim. A code block needs its introductory prose. [Reading and reuse details](docs/reading.md) cover limits, costs and troubleshooting.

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
