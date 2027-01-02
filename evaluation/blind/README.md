# Sequential repository evaluation

See [the sequential results](results.md). We kept the three directed regressions (Luanti, QEMU and Godot) outside the five samples. A through D became development data after the first scores were recorded. E remains the final holdout. The samples are purposive. They cannot estimate prevalence.

## Fixed scoring rules

Check the 12 fields in run.mjs per repository, once per action regardless of the number of relevant clauses. Each positive reference has a status and primary citation. The note records conditions. Omitted fields mean unknown in the named documents. An independent model reading gets the same documents and vocabulary without the labels or engine output. The reference labels are also model-assisted. No independent human sign-off.

* **Exact** means agreement with a non-unknown status. **Anchored** further requires the same file and an evidence span within two lines of the primary citation. That can penalize alternative valid sources. Neither verifies every exception.
* **Miss** means abstention on an explicit rule. **Wrong** means returning a different non-unknown status. **Unsupported** means asserting a rule in an unknown cell. **Silent** counts both abstaining. Seemingly unsupported results need review because labels can miss evidence too.
* **Direct** supplies every named file. **Reachable** runs source selection with at most four followed links on the partial inventory provided. It measures documented routes, without claiming coverage of the entire live tree.
* **Pairs** scores real short PR excerpts plus state and target branch. Relation and state must agree where a relationship exists. Search recall is outside this test.
* **Model** scores a single recorded independent reading. The separate fixhunt classifier has a different output space. We record its headline and signal counts without treating absent workflow fields as errors.
* **Leads** counts separate suggestions to read a passage when the rule remains unknown. The three counters record a nearby primary citation, a different passage for a marked field and a suggestion for an unmarked field. These do not raise the exact score.

Source links use https://github.com/OWNER/REPO/blob/REV/PATH#LLINE with the JSON fields. SHA-256 digests cover the supplied documents. The PR excerpts are attributed in each round's pairs.md.

## Run

Use A–E for policies. A–C also include PR pairs. Run `node evaluation/blind/audit.mjs` to compare the current tree against the recorded 1633125 results using public raw files. A full audit fetches 89 documents. To check an offline frozen revision, run e.g. `node evaluation/blind/audit.mjs /path/to/unpacked-engine /path/to/corpus ab5ee7c`. The corpus directory contains A-cache to E-cache, each with the layout below. The audit checks disjoint owners across repository sets, model and reference citations, frozen digests, aggregate metrics, missing routes and pair counts. Use run.mjs to inspect individual predictions and failures. A matching aggregate still permits different individual errors.

From the repository root with Node 22+, run `node evaluation/blind/run.mjs A`. It fetches pinned public raw documents and checks each digest. Supply a trusted frozen checkout root as the second argument to compare an older engine. For offline use, also pass a third argument pointing at a corpus arranged as OWNER/REPO/PATH. Use Git archive to extract the extension in a scratch directory.

For headline comparison obtain the reviewed fixhunt module from the [original instructions](../fixhunt.md), then run `python -I -B -S evaluation/blind/headlines.py A /path/to/policy.py /path/to/corpus`. This checks the code and documents before running the pinned classifier offline.
