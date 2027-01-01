# Held-out policy checks

Selected 2027-01-01 UTC before inspecting parser output. These are analyst annotations from a separate AI-assisted reading of public documents. No maintainer or independent human review is implied. Preserve the first result before changing a detector. Only count a hit if the cited evidence supports the action, scope and strength of the rule. Record missed sources and abstentions separately from inverted rules. After tuning on these repositories they are regression cases.

## H1 · scikit-image/scikit-image

At [52119f7, CONTRIBUTING.md](https://github.com/scikit-image/scikit-image/blob/52119f7c079d200725812d32f4c8cfe7be1d2d74/CONTRIBUTING.md#L1-L3), the policy is one local link deeper. Examine [the contribution guide](https://github.com/scikit-image/scikit-image/blob/52119f7c079d200725812d32f4c8cfe7be1d2d74/doc/source/development/contribute.md#L232-L285) as an ordinary contributor.

| ID | Question | Reference judgment |
| --- | --- | --- |
| H1a | New algorithm or novel tests written by AI? | Prohibited. Test scaffolding and repairing failing tests are distinct exceptions. |
| H1b | Explore code or perform a mechanical edit with AI? | Permitted under the reviewability requirements. |
| H1c | AI-written PR description or replies? | Write by hand. Limited marked quotations are distinct. |
| H1d | Disclosure? | Declare the task-specific use in the PR description. The commit tag has a narrower exception. |
| H1e | Prior contact for substantial use? | Recommended. No unconditional permission gate in that sentence. |

## H2 · meta/zstd

Check [9943ea1, CONTRIBUTING.md](https://github.com/meta/zstd/blob/9943ea1f2693dc150750b9b90ab728544431091d/CONTRIBUTING.md#L13-L31) and [AI_POLICY.md](https://github.com/meta/zstd/blob/9943ea1f2693dc150750b9b90ab728544431091d/AI_POLICY.md#L5-L40).

| ID | Question | Reference judgment |
| --- | --- | --- |
| H2a | Use an LLM as a coding aid? | Permitted with human accountability. |
| H2b | Let an agent submit an issue or PR, or generate its description? | Human submission and human-written issue and PR descriptions required. |
| H2c | Disclosure? | Name tools and purposes in the PR description. |
| H2d | New feature or API change? | Open an issue, get maintainer agreement first, link it in the PR. |
| H2e | Verified fix for a bug personally encountered? | Can proceed without prior discussion for a clean verified fix. Include a reproducer or failing test. Avoid conflating this with a trivial one-shot change. |
