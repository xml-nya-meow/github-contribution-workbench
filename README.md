# GitHub Contribution Workbench

[中文](docs/zh.md) · [Design](docs/design.md) · [Related work](docs/related-work.md) · [Reference cases](docs/cases.md)

Before spending an evening on a fix, check what the project asks of contributors, whether someone is already working on the issue and what changed since you started.

**First workflow under development** — open a public GitHub repository, issue or pull request in a Chromium browser. Open the side panel, inspect the detected target, choose the relevant directory and run a read-only check. Follow the evidence links. Recheck before submitting. Hand a short brief to your coding assistant only if you want to.

The engine keeps the sources, dates and scope of each finding. Rules about coding assistance, writing public text and acting on someone’s behalf are separate. A missing rule stays unknown. A matching issue number alone cannot establish that a PR fixes it.

The decision stays with the contributor. The extension has no posting, claiming, PR creation, telemetry or model service. Public repository text is untrusted data.

## Roadmap

1. Resolve policy sources and surface conflicting requirements.
2. Check the task, assignment, possible claims, linked work and changes over time.
3. Read public GitHub data and present the evidence in a side panel with a separate assistant brief.
4. Validate on documented examples and previously unseen repositories. Publish misses and limits.

Local diff review, structured maintainer policies, a personal queue and CLI or MCP clients are follow-up options. See the [design and acceptance plan](docs/design.md).

## License

[Apache-2.0](LICENSE). External projects and their documentation retain their own licenses.
