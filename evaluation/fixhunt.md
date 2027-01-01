# Offline policy comparison with fixhunt

On 2027-01-01 we ran [fixhunt’s `classify`](https://github.com/Claniel/fixhunt/blob/4b0991a5f4eefc15fc33f46d0581b992f78e1bba/src/fixhunt/policy.py#L395-L434) on five pinned files grouped by repository. We supplied the files directly, with their original paths, and used no curated overrides. This isolates the classifier. File discovery, remote lookups and the CLI are outside this experiment.

| Input | Headline label | Evidence entries | Median ms | Reading the evidence |
| --- | --- | ---: | ---: | --- |
| pandas [agent rules](https://github.com/pandas-dev/pandas/blob/b83d7d153b6dc6c7c101120cefc161b47d34b49a/AGENTS.md#L6-L23) and [guide](https://github.com/pandas-dev/pandas/blob/b83d7d153b6dc6c7c101120cefc161b47d34b49a/doc/source/development/contributing.rst#L19-L50) | `forbids` | 7 | 6.911 | The ban signal starts at line 39. The guide allows assisted coding under conditions and restricts speaking for a contributor. |
| [LLVM policy](https://github.com/llvm/llvm-project/blob/fe404658d9689f8efdd67eb0fefd7f1127774b26/llvm/docs/AIToolPolicy.md#L5-L28) | `forbids` | 10 | 6.248 | Both ban signals (238, 241) come from the [references section](https://github.com/llvm/llvm-project/blob/fe404658d9689f8efdd67eb0fefd7f1127774b26/llvm/docs/AIToolPolicy.md#L225-L247), including another project’s policy. LLVM requires a responsible human reviewer and disclosure. PR descriptions must be human-written. |
| [Qiskit guide](https://github.com/Qiskit/qiskit/blob/9ad9bd0b632f441f89349dda53954987a8744688/docs/devguide/contributing.md#L367-L393) | `forbids` | 10 | 17.111 | The ban signals concern work consisting only of prompting (380) and content generation on issues labeled `good first issue` (386). Applying the second rule requires the current labels. |
| [Music Blocks README](https://github.com/sugarlabs/musicblocks-v4/blob/5664f3c7427b7cb12447159b5a1fcb3ba76b64cc/README.md#L74-L85) | `none` | 0 | 1.489 | This input has no detected AI rule. The assignment prerequisite is a separate question. |

All four returned no `closed` finding. The first three also returned disclosure and conditional evidence. The headline alone loses distinctions in actor, action or scope. No error rate or ranking of tools follows from these four deliberately selected cases.

## Reproduce

Use Python 3.12. The comparison script has no network client. List the six public source URLs, inspect them, then save each exact response body under the printed filename in a separate folder outside the checkout. The script verifies all six byte digests before running the reviewed [MIT-licensed module](https://github.com/Claniel/fixhunt/blob/4b0991a5f4eefc15fc33f46d0581b992f78e1bba/LICENSE).

```sh
python -I -B -S compare_fixhunt.py --sources
python -I -B -S compare_fixhunt.py /path/to/inputs
```

The output includes each evidence file, line and signal. Line zero represents the presence of an agent file. The observed run used CPython 3.12.14 on Windows, one warmup per case and 11 measured calls with equal outputs. Timing covers in-memory classification only. It excludes startup, file reads, network access and human interpretation. A repeat run agreed on labels and evidence. A changed input failed verification.
