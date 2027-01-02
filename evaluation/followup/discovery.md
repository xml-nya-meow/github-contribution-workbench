# What did the ordinary GitHub scan supply?

This is a live check outside the fixed-input comparison. On 2027-01-02, we scanned Quarkus [#59677](https://github.com/quarkusio/quarkus/issues/59677), [#59581](https://github.com/quarkusio/quarkus/issues/59581) and #59677 again. The scanner used the same in-memory file cache throughout the sequence. No Codex request ran in this check.

| Issue | API | Search | Raw | Reused immutable entries | Recorded scan time |
| --- | ---: | ---: | ---: | ---: | ---: |
| #59677 | 12 | 1 | 5 | 0 | 1.718 s |
| #59581 | 6 | 1 | 0 | 11 | 0.884 s |
| #59677 again | 6 | 1 | 0 | 11 | 0.532 s |

[Recorded checks](discovery.json) show that the repository pin and all three listed study files matched on each visit. The live scanner also collected README.md and the linked [AI usage policy](https://github.com/quarkusio/quarkus/blob/388550513673af15d1cce079abbf1f7f881a7ad2/AI_POLICY.md). Among other things that policy distinguishes assistance from autonomous publication and discusses commit authorship. Neither experimental arm received it. The [documentation guide link](https://github.com/quarkusio/quarkus/blob/388550513673af15d1cce079abbf1f7f881a7ad2/CONTRIBUTING.md#L766) remained unchecked. As a result, `profile.verified` was false. The immutable downloads could be reused but the rule reading could not carry over to a different issue.

An earlier manual check of the same three scans found the same counts and took 8.00, 2.43 and 0.51 seconds respectively. Timings vary and the table shows the subsequent instrumented run. File discovery, fetching, identifying instructions and interpreting their scope are distinct steps.

To check the current public state with anonymous GitHub API calls, run this command from the project root. Current revisions, missing files, network conditions and quotas may change the results.

```sh
node evaluation/incremental/discovery.mjs --github quarkusio/quarkus --followup
```
