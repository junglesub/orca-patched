# Orca Patched

[![Release](https://img.shields.io/github/v/release/junglesub/orca-patched)](https://github.com/junglesub/orca-patched/releases/latest)
[![Release workflow](https://github.com/junglesub/orca-patched/actions/workflows/orca-patched-release.yml/badge.svg)](https://github.com/junglesub/orca-patched/actions/workflows/orca-patched-release.yml)
[![License: MIT](https://img.shields.io/github/license/junglesub/orca-patched)](LICENSE)

Orca with a few patches on top, released for Windows x64 from this repository. This branch holds no Orca source code: only the patches, the release workflow and the notes.

## Install and updates

Download `orca-windows-setup.exe` from the [latest release](../../releases/latest) and run it. It is built to install over an existing Orca and keep its settings and workspaces; the [install checklist](.orca-patched/windows-install-checklist.md) covers checking that first. The installer is unsigned, so Windows SmartScreen asks once (**More info → Run anyway**).

After that, the app checks this repository's latest release (`releases/latest/download/latest.yml`) for updates and installs them like regular Orca updates.

## Patches

| Patch                                          | What it does                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `patches/0001-restore-inline-mini-graph.patch` | Adds a collapsible, resizable **Commits** section with a mini graph at the bottom of Source Control → Changes. Clicking a commit lists its files; a file opens that commit's diff.                                                                                                                                                                                                                                                                                                                                                                     |
| `patches/9001-fork-windows-updates.patch`      | Release settings: app updates come from this repository, and Windows builds are unsigned.                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `patches/9002-fork-branding.patch`             | Names the app "Orca Patched by junglesub" and adds a PATCHED label next to the titlebar logo. The release build also adds a [P] to the app icon (see below).                                                                                                                                                                                                                                                                                                                                                                                           |
| `patches/9004-section-layout.patch`            | Each Source Control section (Changes, Staged, Committed, …) scrolls on its own. A switch in a new **Orca Patched** group in Settings → General, also in the Source Control **⋯** menu, picks between sections that take only the space they need and sections that keep a fixed share, with a draggable border between them.                                                                                                                                                                                                                           |
| `patches/9005-sidebar-idle.patch`              | Projects and worktrees that have seen no activity for a while fold into an **Idle** row at the bottom of their group (or of the list without groups). Activity or opening one brings it back at once. Idle projects sit in a tinted drawer, idle worktrees on a light branch row; items inside are indented on a guide line and dimmed, an idle project is one line with its days since last activity, and an idle worktree shows a dashed circle instead of its dot. Limits (14 days for projects, 7 for worktrees by default), **Move to Idle** in the menus and on a project header's hover button (with Undo), an opt-in switch that also puts worktrees to sleep when they go idle on their own, and a switch that hides a card's branch line when it matches the name. |
| `patches/9006-agent-summary-icons.patch`       | The collapsed agent summary on a card shows an icon for every agent, duplicates included, while they fit, and falls back to one icon per type and +N when they don't. A switch (on by default) also shows the card's open terminals there, and lists them under the agents when the summary is opened; a card with one agent and open terminals gets the summary too. Another switch (off by default) orders a card's agents by their tabs.                                                                                                                                                                                                                                                                                                             |

## How a release is made

[`.github/workflows/orca-patched-release.yml`](.github/workflows/orca-patched-release.yml) runs every 6 hours, on every push to `main` that changes the patches or the pipeline, and by hand from the Actions tab.

1. It looks up the newest stable Orca release and stops if this repository already has it.
2. It checks out that version and applies `patches/*.patch` in file-name order with [`.orca-patched/scripts/apply-patches.sh`](.orca-patched/scripts/apply-patches.sh).
3. It draws a [P] badge on the app icons with [`.orca-patched/scripts/badge-icons.py`](.orca-patched/scripts/badge-icons.py), so no icon images are stored in this repository.
4. It typechecks, runs the unit tests for the patched areas, builds, and packages the Windows installer.
5. It publishes a release with the same version number (for example `v1.4.298`) as the latest release, with the installer, its blockmap and `latest.yml`.

When a push changes `patches/` or `badge-icons.py` for a version that is already released, the rebuild is published as `vX.Y.Z+patched.N` (for example `v1.4.298+patched.1`), and installed apps take it as an update. Any other push for a released version runs the checks and the build without publishing. If a patch no longer applies or any check fails, nothing is published and the previous release stays latest.

A pull request that changes the patches or the pipeline runs the same patch, typecheck and unit test checks against the latest upstream release first, so a failure shows on the PR before it reaches `main`. It builds and publishes nothing.

More detail, patch upkeep and the install checklist: [`.orca-patched/README.md`](.orca-patched/README.md).

## License

MIT, the same license as Orca. [`LICENSE`](LICENSE) keeps Orca's copyright notice and adds one for the changes in this repository.
