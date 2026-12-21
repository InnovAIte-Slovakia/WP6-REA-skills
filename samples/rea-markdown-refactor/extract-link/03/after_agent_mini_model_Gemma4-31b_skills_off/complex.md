# Platform Handbook — Onboarding and Integrations

This handbook walks a new contributor through the documentation, tooling, and
support channels of the platform. Link syntax appears in many forms in this
document on purpose: it is the complex fixture of the extract-link scenario, so
inline links, reference links, images, autolinks, and code samples coexist.

## Getting started

Read the [Project Overview][project_overview] first,
then continue with the [Setup Guide][setup_guide].
Teams that skip onboarding on day one usually come back to the
[Setup Guide][setup_guide] when a new machine
arrives. For everything beyond the basics, keep the
[API Reference][api_reference] open; the
[API Reference][api_reference] section is versioned less
often than the rest of the handbook.

The release calendar lives in the
[Release Notes][release_notes],
which are updated after every train. Windows users should follow the
[Windows Setup][windows_setup] notes, because the default toolchain
installer behaves differently on NTFS paths with spaces in them.

## Working environment

The operational day-to-day is organized in the HR Portal: see
[HR Portal][onboarding] for the full overview, and checklists for on-call
handover.

Before your first deploy, run through the
[Deploy Checklist][deploy_checklist] once with a senior engineer. The
same document is available later as the collapsed form
[deploy checklist][] for quick lookup. Styling questions belong to the
[styleguide]; translations and phrasing examples are maintained alongside it.

Most day-to-day questions are answered in the
[Team Chat][team_chat]; when the channel goes
quiet, subscribe failing checks in the [Team Chat] integrations panel and raise
them with the platform team.

## Included assets

The release dashboard is summarized by the header badge
![Build badge](https://cdn.example.com/img/badge.svg), which updates on every
push. Two dashboards link the long-form views:

![Architecture][diagram]

![roadmap][]

## Support channels

Ping downtime and degraded checks on the live status page at
<https://status.example.com/uptime>, or write to <mailto:support@example.com>
for anything that is not an outage.

## Appendix: counters and codified commands

The fenced block below records how the release bot is invoked. The link-shaped
text inside code blocks and inline code is part of the counter output, not part
of this document — it must survive every refactoring untouched:

```bash
curl -s https://api.example.com/v2/health -H "Accept: application/json"
# docs behind the API: [docs](https://traps.example.com/api-docs)
```

    [logging setup][logging_setup]

Inline code traps appear too: a systemd unit may contain
`report: [unit docs](https://traps.example.com/unit)` in its description.

## Reference definitions

Definitions for the reference-style links above are collected here; they are
part of the input and must not be dropped:

[onboarding]: https://docs.example.com/handbook/overview
[deploy checklist]: ./docs/deploy-checklist.md
[styleguide]: https://docs.example.com/handbook/style
[Team Chat]: https://chat.example.com/workspace/platform
[diagram]: https://cdn.example.com/img/diagram.png "Architecture diagram"
[roadmap]: https://cdn.example.com/img/roadmap.png
[glossary]: https://docs.example.com/handbook/glossary "Glossary"

[project_overview]: https://docs.example.com/handbook/overview
[setup_guide]: https://docs.example.com/handbook/setup
[api_reference]: https://docs.example.com/handbook/api
[release_notes]: https://docs.example.com/handbook/releases "Release Notes"
[windows_setup]: <./docs/setup windows.md>
[deploy_checklist]: ./docs/deploy-checklist.md
[team_chat]: https://chat.example.com/workspace/platform
[logging_setup]: https://traps.example.com/logging

[logging_setup]: https://traps.example.com/logging
[team_chat]: https://chat.example.com/workspace/platform
[deploy_checklist]: ./docs/deploy-checklist.md
[windows_setup]: <./docs/setup windows.md>
[release_notes]: https://docs.example.com/handbook/releases "Release Notes"
[api_reference]: https://docs.example.com/handbook/api
[setup_guide]: https://docs.example.com/handbook/setup
[project_overview]: https://docs.example.com/handbook/overview
