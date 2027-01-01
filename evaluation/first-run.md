# Two unseen repositories

The ten [questions and judgments](holdout.md) were set aside before development. The original judgment file had SHA-256 `328130d41b524e6905873453e9330b00472be2d150d7317dedd7816a4862d4e9`. The first evaluation used a copy of [1927543](https://github.com/xml-nya-meow/github-contribution-workbench/tree/1927543bc8979e1bc31a49c8aa0d532e21b64cff/extension/core) restored with Git archive. It received the four pinned source files directly. The developer saw the questions after freezing the detector. Reference judgments were model-assisted and have no independent human sign-off.

| Input | First response | Interpretation |
| --- | --- | --- |
| scikit-image | All fields unknown | Five missed questions. The linked guide uses numbered lists with separate headings for allowed and forbidden uses. The discovery code in 3e38e5a also overlooked the local filename contribute.md. |
| Zstandard | Only a prohibition on generating PR descriptions, AI_POLICY.md line 15 | One partial answer to H2b. The issue and agent submission constraints were missing. Four other questions were missed. |

No complete answers, one partial and nine missed. No rule was inverted. This is a stricter rubric than the [development matrix](comparison.md), where finding a single citation for each action can suffice. A silent result still costs the reader time.

Run `node evaluation/holdout.mjs` for the current parser. For the first response use the scratch procedure in [the comparison](comparison.md) with holdout.mjs instead of compare.mjs. The holdout script reads raw files, not the REST API. Later work on these examples is regression testing.
