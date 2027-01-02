# Sequential repository evaluation

Freeze 54bdc3f before reviewing cases. Keep the three directed regressions (Luanti, QEMU and Godot) out of both samples. Use A for diagnosis. Freeze all inference code before commissioning B. Keep owners distinct across policy splits. The sample is purposive. It cannot estimate prevalence.

## Fixed scoring rules

Check the 12 fields in run.mjs per repository, once per action regardless of the number of relevant clauses. Each positive reference has a status and primary citation. The note records conditions. Omitted fields mean unknown in the named documents. An independent model reading gets the same documents and vocabulary without the labels or engine output. The reference labels are also model-assisted. No independent human sign-off.

* **Exact** means agreement with a non-unknown status. **Anchored** further requires the same file and an evidence span within two lines of the primary citation. That can penalize alternative valid sources. Neither verifies every exception.
* **Miss** means abstention on an explicit rule. **Wrong** means returning a different non-unknown status. **Unsupported** means asserting a rule in an unknown cell. **Silent** counts both abstaining. Seemingly unsupported results need review because labels can miss evidence too.
* **Direct** supplies every named file. **Reachable** runs source selection with at most four followed links on the partial inventory provided. It measures documented routes, without claiming coverage of the entire live tree.
* **Pairs** scores real short PR excerpts plus state and target branch. Relation and state must agree where a relationship exists. Search recall is outside this test.
* **Model** scores a single recorded independent reading. The separate fixhunt classifier has a different output space. We record its headline and signal counts without treating absent workflow fields as errors.

Source links use https://github.com/OWNER/REPO/blob/REV/PATH#LLINE with the JSON fields. SHA-256 digests cover the supplied documents. The PR excerpts are attributed in each round's pairs.md.

## Run

From the repository root with Node 22+, run `node evaluation/blind/run.mjs A`. It fetches pinned public raw documents and checks each digest. Supply a trusted frozen checkout root as the second argument to compare an older engine. For offline use, also pass a third argument pointing at a corpus arranged as OWNER/REPO/PATH. Use Git archive to extract the extension in a scratch directory.

For headline comparison obtain the reviewed fixhunt module from the [original instructions](../fixhunt.md), then run `python -I -B -S evaluation/blind/headlines.py A /path/to/policy.py /path/to/corpus`. This checks the code and documents before running the pinned classifier offline.
