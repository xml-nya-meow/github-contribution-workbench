# Public issue and pull request sample

Collected on 2027-01-02 UTC, before viewing implementation code, tests, model predictions or any other sample. The sample covers four active public repositories with different primary languages. GitHub reported recent pushes, no archival flag and a default branch of `main` for all four.

I searched public PR descriptions for common linking phrases, related work, negations, qualified references and non-default targets. I read each PR and local issue through the GitHub connector, checking the base branch, merge status, issue number and object type. Each `body` is a verbatim excerpt of the raw PR description. I checked the surrounding description for other references that could change the interpretation. The negation excerpt starts within a sentence. Whitespace, including a leading byte order mark in one description and a trailing space in another, is preserved. `updatedAt` is the PR update timestamp from GitHub.

The labels describe the evidence for the selected local issue. Following [GitHub's linking rules](https://docs.github.com/en/issues/tracking-your-work-with-issues/using-issues/linking-a-pull-request-to-an-issue), `closing` requires an affirmative closing phrase and the default branch. The phrase can survive in a closed, unmerged PR. `mention` covers related work, explicit denial of closure and references on maintenance branches. The denial is a human reading of intent. `none` covers two deliberately paired negative controls, a same-number issue in a different repository and a prefix of a longer issue number. Both local control issues exist.

This purposive sample tests interpretation of short descriptions. It cannot estimate population prevalence, validate discovery or reconstruct historical branch settings. No manual links, commit messages, issue outcomes or undocumented GitHub parsing behavior were inferred. Live records may change.

## Sources

Each row links the two public records for the corresponding item in `pairs.json`. The last column records the PR target.

| Repository | Local issue | Pull request | Base |
| --- | --- | --- | --- |
| dotnet/runtime | [#137660](https://github.com/dotnet/runtime/issues/137660) | [#140098](https://github.com/dotnet/runtime/pull/140098) | `main` |
| dotnet/runtime | [#139522](https://github.com/dotnet/runtime/issues/139522) | [#139967](https://github.com/dotnet/runtime/pull/139967) | `release/11.0` |
| dotnet/runtime | [#123572](https://github.com/dotnet/runtime/issues/123572) | [#135975](https://github.com/dotnet/runtime/pull/135975) | `main` |
| dotnet/runtime | [#13520](https://github.com/dotnet/runtime/issues/13520) | [#139866](https://github.com/dotnet/runtime/pull/139866) | `main` |
| rails/rails | [#55133](https://github.com/rails/rails/issues/55133) | [#61361](https://github.com/rails/rails/pull/61361) | `main` |
| rails/rails | [#60925](https://github.com/rails/rails/issues/60925) | [#60996](https://github.com/rails/rails/pull/60996) | `main` |
| rails/rails | [#61143](https://github.com/rails/rails/issues/61143) | [#61320](https://github.com/rails/rails/pull/61320) | `main` |
| swiftlang/swift | [#95887](https://github.com/swiftlang/swift/issues/95887) | [#95888](https://github.com/swiftlang/swift/pull/95888) | `main` |
| swiftlang/swift | [#95911](https://github.com/swiftlang/swift/issues/95911) | [#95919](https://github.com/swiftlang/swift/pull/95919) | `main` |
| swiftlang/swift | [#95789](https://github.com/swiftlang/swift/issues/95789) | [#95804](https://github.com/swiftlang/swift/pull/95804) | `main` |
| swiftlang/swift | [#95731](https://github.com/swiftlang/swift/issues/95731) | [#95775](https://github.com/swiftlang/swift/pull/95775) | `main` |
| spring-projects/spring-boot | [#53190](https://github.com/spring-projects/spring-boot/issues/53190) | [#53191](https://github.com/spring-projects/spring-boot/pull/53191) | `main` |
| spring-projects/spring-boot | [#32918](https://github.com/spring-projects/spring-boot/issues/32918) | [#53285](https://github.com/spring-projects/spring-boot/pull/53285) | `4.1.x` |
| spring-projects/spring-boot | [#20837](https://github.com/spring-projects/spring-boot/issues/20837) | [#53275](https://github.com/spring-projects/spring-boot/pull/53275) | `main` |
| spring-projects/spring-boot | [#5304](https://github.com/spring-projects/spring-boot/issues/5304) | [#53050](https://github.com/spring-projects/spring-boot/pull/53050) | `main` |
