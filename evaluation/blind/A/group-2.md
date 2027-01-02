# Blind sample A2

An AI annotator selected six public projects under different owners, covering C, Rust, Go and JavaScript. The sample deliberately includes differences in permission to generate code, draft text and publish a contribution. It also includes a label-only disclosure instruction and a contribution guide with ordinary authorship and testing guidance but no explicit AI rule. These are targeted controls. The sample cannot estimate prevalence.

The GitHub connector supplied each public repository's default branch and commit SHA. Source bytes came from raw.githubusercontent.com at that SHA. Each case includes its README and contribution guide, plus the separate AI policy and PR template where relevant. To inspect a citation, use https://github.com/{repo}/blob/{rev}/{path}#L{line} with the fields in policies.json.

All twelve dimensions were considered per case. An omitted key means unknown within the listed files. A rule that applies only to specific changes retains its force within that scope, which the note identifies. Optional tests alone do not establish a testing recommendation. A pre-PR assignment rule establishes a claim deadline only. A general obligation to own code does not establish a specific AI review procedure. The contributor's ability to publish personally and the agent's ability to publish are separate questions.

The annotations were prepared without inspecting the implementation, test fixtures, predictions or other samples. They have not been independently reviewed by people. The local source copies retain their upstream terms.
