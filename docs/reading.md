# Reading and reusing contribution policies

A reading answers questions about a pinned set of public guides. The scanner checks current work independently. Keep the issue, target directory and source list visible when deciding what to do.

## Manual reading

1. Run a check in the side panel and open **用已有 Codex 核对规则**. Read the missing-source warnings. Copy the material to a fresh, read-only Codex chat with no permission to act on the source.
2. Paste the JSON back. For a request, press **核对段落与版本** and **复制补充原文**. Send that text to the same chat. A heading includes its immediate paragraphs up to the next heading. A nested heading has its own ID. A preamble can be requested by paragraph.
3. For a final answer, inspect the cited text, nearby clauses and links. A verified location can still support a different action. Examine especially exceptions to a prohibition, who must approve work and when tests must pass.
4. For a different issue, check it first. Open the rule panel and choose the reuse button if available. The source issue number identifies the origin of the reading. Check the new issue's labels and scope separately. If an old judgment was questionable, request a new reading.

A terminal preview works with the same manual protocol. Keep the initial snapshot ID in every model response. A request has exactly three fields. For example, if heading 17 and paragraph 22 exist and include missing material, a response could be

```json
{"snapshot":"INITIAL_ID","sections":[17],"paragraphs":[22]}
```

Use the real ID returned by the preview. For the first check, pass that JSON on standard input with the original URL, `--demand` and `--verify`. For each later check send a JSON array containing the previous requests and the new response. Do not include the workbench's replies. A completed response has `snapshot` and `findings`. A changed snapshot requires starting over. The preview and manual verification contact GitHub, even when no model is called.

## Automated mode

The Node scripts invoke the installed Codex executable over stdio in an empty temporary directory. Authentication stays with the CLI. The app server must confirm an ephemeral, read-only thread and isolated dynamic tools. There is no fallback to a normal coding session. Compatibility was checked with Codex CLI 0.180.0-alpha.5.1. An older or differently configured CLI may reject these experimental parameters. Use the manual path if that happens.

A reader can ask only for IDs within the current source set. No URL, arbitrary path, GitHub write or command is accepted. The lookup responds from memory. Audits and isolated issue questions have no lookup tools and start without the reading conversation. Each automated request uses the configured account. Check the workbench's usage fields for each turn. The app server reports input including cached input and output including reasoning output. Count each total once. A repeated request for the same paragraph still costs a model step.

The input selector retains headings, relevant sections and short commands adjoining selected prose. It starts with everything on short texts. It also uses full text if the estimated saving is below 1,000 characters or 10% of the numbered length after allowing for the outline and tool schema. This character rule does not predict a token count. The model may ask for up to three local lookups, each with at most 64 heading IDs and 64 paragraph IDs. Each response has a 16,000-character passage budget plus a short status. Check truncation and the remaining ranges. When the guide has no missing paragraphs the lookup is disabled.

## What can cross an issue boundary

The panel and a terminal batch each retain at most eight readings in memory. The reuse key includes source repository, directory, default branch and pinned commits including the account default, page type, reading mode and a fingerprint of the complete indexed materials and initial selection. A PR also binds its number, base branch and commit. No PR or repository-only reading crosses into an issue.

Only located findings and the requests for delivered evidence are stored in the reading receipt. A match replays those requests, reconstructs the final paragraph set and verifies all references. A partially rejected reading stays on its original page. A missing inventory, an unverified source, an absent issue or a changed digest disables cross-issue reuse. The scanner still refreshes public repository metadata, issue state, assignments, timeline and related work. It reports unavailable fields. Mutable observations and your own goal never become policy.

In a batch, `policy.reused` means the cited material was reconstructed. The earlier row identified by `policy.from` and `policy.snapshot` holds the report. `--advise` separately sends the new public issue title (up to 300 characters), labels, state and compact activity flags to Codex. It includes the original cited paragraphs, relevant headings and immediately adjacent delivered paragraphs within the same section. With no references it uses the delivered material. The question assumes an outside human considering a minimal patch, possibly with AI assistance. For closed issues, conditions are hypothetical if work resumes. A response must match the current issue number and cite only evidence available for that question. Check `decision` and `gaps` before interpreting these conditional answers.

These mechanisms cannot prove that a model has read a missing policy, understood a clause or noticed a change in how a maintainer applies it. The batch can preserve a mistaken interpretation or fail to include a decisive uncited passage. Confirm high-impact decisions directly with the original materials.

For a continuous full-text conversation, use `node scripts/issues.mjs --codex --full --advise --share-history` followed by the public issue URLs. This opt-in mode keeps the current full reading and all questions on one temporary thread. Each new question references the earlier numbered text and instructs Codex to disregard other issues. Previous issue facts and answers still occupy context and may influence later reasoning. They also count towards input usage, even when cached. The local evidence check requires the current issue number. A changed or incomplete scan, a rejected policy, a wrong issue number or a failed question prevents reuse on the next issue.

If only an individual issue answer fails citation or field checks, the batch discards that conversation. On a matching new scan it can restore the verified policy in a **new thread**. Look for `policy.restarted` and `policy.from`. The next question sends all originally delivered policy passages, including their outline if needed. It includes no old question, generated finding or task-only supplement. A fresh question can request those missing paragraphs again. The initial policy lookups still count against the new thread's budget. The extra input counts towards the new answer's cost. A restart never retries or upgrades the rejected answer.

## Read the cost report

With `--demand --advise --share-history`, an issue can ask for a missing section or paragraph in the original conversation. There are up to three requests **across the entire reading and its follow-ups**. All returned text stays untrusted. If the initial document was sent in full there is nothing to look up. For a partial reading, `advice.delivery` records the pre-question and post-question digests, new IDs, remaining calls and resulting coverage. A follow-up citation is checked against the actual union delivered so far. Added evidence does not silently amend the earlier policy answer. Revisit that answer if a later issue reveals a relevant exception.

Invalid task rows become unknown. A rejected row includes a `reason` describing the validation failure. Check for an absent, unavailable or duplicate citation, a code block missing its introduction, an unknown answer with extra detail, or a malformed field. The rejected text is discarded. This diagnostic was added after the 12-project comparison and cannot identify the cause of its earlier rejected answers.

Keep each policy rule, condition or exception on one line of at most 600 UTF-16 units. Each issue detail has a limit of 900. Overlong fields fail validation. The prompts also ask Codex to distinguish humans from agents and to cite any linked duty that limits a permission. A valid paragraph number alone cannot establish either point.

For a separate check of a single policy reading, add `--audit` to `scripts/semantic.mjs` with `--codex`. The reviewer sees each claim with its original citations and up to four surrounding lines on either side, even when claims share evidence. Context lines over 800 characters are omitted from the window. Cited paragraphs remain intact. A distant condition may still be missed. A prompt over 90,000 characters stops the audit. Look at `support.reviews` for the verdicts and `needsReview` for anything without a supported verdict. The audit can fail independently of the first reading. A shared table of overlapping excerpts remains an experimental control.

For a single automated reading, `usage` includes the optional audit. In a batch, `usage.first` includes startup and the first check, `usage.later` covers the remaining checks and `usage.total` also includes shutdown. All include their measured GitHub calls. `calls` counts model turns, `requests` counts inferences and `peak` is the largest input for one inference. `uncached` subtracts reported cached input. A failed model reading leaves completed public checks intact and marks missing usage as `incomplete`. The full token total becomes null, with known measurements under `observed`. A batch with unavailable results returns a nonzero exit code after printing the available rows.
