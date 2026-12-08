# Orca Patched working notes

This folder collects Orca Patched's research documents and verification material. Operating docs, patches and release workflows are versioned on the fork's `main` (the local `orca-patched` worktree), which holds no official code. Feature development happens on `feat/restore-inline-mini-graph` in a separate worktree. Links to official code are permalinks to a specific upstream commit. Raw conversation logs are kept locally in this folder, and `conversation-*.md` is excluded from Git.

- [Mini graph research and release plan](git-mini-graph-history.md) — removal history, restore scope, fork and release design, Windows install verification plan.
- [Windows install checklist](windows-install-checklist.md) — the manual switch from official Orca and the first fork-to-fork auto-update check.
- `conversation-2026-12-08.md` (local file) — from the first issue analysis to the folder cleanup request. Document paths that appeared in the replies at the time are left as they were, to preserve the original.
- [Official feature request #54957](https://github.com/stablyai/orca/issues/54957) · [Request to restore it at the bottom of the right-hand Changes view](https://github.com/stablyai/orca/issues/54957#issuecomment-7502092324)

## Commit rules

- Before committing, run `git_setup.bat` in the repository's parent folder so the repository-local config uses the personal account (`junglesub`) and personal SSH key. Do not commit with the work account from the global config.
- List every coding agent that took part in the work as a `Co-authored-by:` trailer at the end of the commit message.
  - Claude: `Co-authored-by: Claude Opus 5.5 <noreply@anthropic.com>` (use the model actually used)
  - Codex: `Co-authored-by: Codex <noreply@openai.com>`
- Commit messages on this fork, including the messages inside `patches/*.patch`, mention nothing outside this repository: no issue or PR numbers (`#123`), links or other repositories.

## Fork and branch management

Only one fork can be created, so [`junglesub/orca-patched`](https://github.com/junglesub/orca-patched) handles both releases and upstream PRs.

| remote   | URL                                         | Purpose                                                                                                       |
| -------- | ------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `origin` | `stablyai/orca`                             | Fetch-only, for official code                                                                                 |
| `fork`   | `git@github.com:junglesub/orca-patched.git` | Push target. `remote.pushDefault=fork`; fork tags are fetched into `refs/tags/fork/*` with `tagOpt=--no-tags` |

| Fork branch           | Local          | Contents and handling                                                                                                                                                                                                                                           |
| --------------------- | -------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `main` (default)      | `orca-patched` | Orphan branch with no official history. Holds only `README.md`, `.orca-patched/`, `patches/` and `.github/workflows/orca-patched-*.yml`. Official code is never merged in, so there are no official workflows and no conflicts. Scheduled builds run from here. |
| `feat/<tuning>`       | Same name      | Latest `origin/main` + feature commits. For upstream PRs; rebasing and `--force-with-lease` are allowed, and it is never merged into the fork's `main`. One branch and one patch per tuning.                                                                    |
| `fix/patch-<version>` | When needed    | Branched from `main` to fix patch files. Opened as a PR against the fork's `main` when a patch fails to apply to a new official version.                                                                                                                        |

- When a feature changes, commit it on `feat/...`, regenerate `patches/000N-<tuning>.patch` with `git format-patch origin/main..feat/<tuning>`, and commit it to `orca-patched`.
- Release tags use the same `vX.Y.Z` as the official version and are placed on the build commit (official tag + patches).
- The official workflows are not on the fork's `main`, so scheduled runs and pushes to `main` run only `orca-patched-*`. `feat/*` does contain the official workflows, but every official workflow with a push trigger is limited to the `main` branch or specific tags, so they do not run on pushes to `feat/*` (checked 2026-12-08). Check again if the push triggers of the official workflows change.

## Release pipeline

| Path                                           | Role                                                                                                                                                                                                                                    |
| ---------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `patches/0001-restore-inline-mini-graph.patch` | The Commits mini graph, exported from `feat/restore-inline-mini-graph`.                                                                                                                                                                 |
| `patches/9001-fork-windows-updates.patch`      | Fork-only release settings, never sent upstream. Points stable/RC app updates at this fork's releases and builds Windows unsigned (no `publisherName`, no updater signer check).                                                        |
| `.orca-patched/scripts/apply-patches.sh`       | Applies `patches/*.patch` in file-name order with a fixed committer, so every job gets the same build commit SHA.                                                                                                                       |
| `.github/workflows/orca-patched-release.yml`   | Every 6 hours, on pushes to `main` that change `patches/`, `.orca-patched/scripts/` or the workflow, and on manual dispatch, builds the latest upstream stable release with the patches and publishes it as this fork's latest release. |

Workflow jobs:

1. `detect` reads `stablyai/orca` `releases/latest` and refuses a tag older than the fork's latest release. If the fork already has that tag, a scheduled or manual run stops, and a push runs the checks and the Windows build without publishing.
2. `verify` (Ubuntu) applies the patches, runs `pnpm typecheck` and the unit tests for `source-control`, `src/main/updater`, `src/shared/updater` and the Windows packaging config.
3. `build-windows` (windows-2022) applies the patches, runs `pnpm build:release`, checks that the mini graph and the fork update source are in the build, and packages `orca-windows-setup.exe`, its blockmap and `latest.yml`. It then reuses the orcad template (the server SSH and managed hosts get) from the official installer of the same version and rebuilds only the installer around it; if that fails, it publishes the build without the template and says so in the release notes. Finally it checks that `latest.yml` has the right version and `vendor.daemonProtocolVersion`, and that `app-update.yml` points at `junglesub/orca-patched` without a `publisherName`.
4. `publish` rebuilds the same build commit, pushes it as tag `vX.Y.Z` (falling back to tagging `main` if the push is refused), creates the release with `--latest`, and confirms `releases/latest/download/latest.yml` serves the new version.
5. `report-failure` opens one issue per failed tag, or comments on it. Issues are disabled on the fork, so for now it only leaves a warning and the failed run itself is the signal.

Installed apps check `https://github.com/junglesub/orca-patched/releases/latest/download/latest.yml`. Rebuilding a published version with `replace_existing` replaces its files, but installed apps do not see the same version as an update; a fixed patch ships with the next upstream version.

Maintaining the patches:

- `0001`: change `feat/restore-inline-mini-graph`, then `git format-patch -1 --zero-commit --no-signature feat/restore-inline-mini-graph --stdout > patches/0001-restore-inline-mini-graph.patch`. Then drop the issue and PR references from the patch's message (the branch keeps them for the upstream PR).
- `9001`: apply it on an upstream checkout, edit, commit with `--amend`, and export it again the same way. The repository is spelled out in `src/shared/updater/release-channel.ts` (`APP_UPDATE_RELEASE_REPO`), in two regexes that must stay in step with it, and in `config/electron-builder.config.cjs` (`publish`).
- When the mini graph lands in an upstream stable release, delete `0001`; keep `9001` while the fork publishes releases.

Known limits: Windows x64 only. Remote-server updates that the desktop app resolves from the same release feed now also look at the fork, which has no Linux or macOS artifacts. The in-app RC channel also reads the fork, which has no RC releases.

## Current status

`feat/restore-inline-mini-graph` has a single commit restoring the mini graph (implementation: a Claude Opus 5.5 worker; verification: a separate Claude session). The fork `junglesub/orca-patched` has been created and connected as the `fork` remote, and `feat/restore-inline-mini-graph` was pushed to it. The upstream PR has not been opened.

On 2026-12-08 the patches and the release workflow were added to `main`. Both patches apply cleanly to `v1.4.298`. On that tree, `pnpm typecheck` passes, and so do the unit tests for the patched areas (source control 110, updater 213), after updating four updater tests that hard-code the official release URLs. A dev-app check showed the Commits section listing a branch's commits with graph lanes, and picking a commit switched the scope to that commit's files. The Windows build and the first release run in GitHub Actions once Actions is enabled on the fork. After that, do the manual install and update checks in the [Windows install checklist](windows-install-checklist.md).
