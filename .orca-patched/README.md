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
| `feat/<name>`         | Same name      | Latest `origin/main` + feature commits. For upstream PRs; rebasing and `--force-with-lease` are allowed, and it is never merged into the fork's `main`. One branch and one patch per change.                                                                    |
| `fix/patch-<version>` | When needed    | Branched from `main` to fix patch files. Opened as a PR against the fork's `main` when a patch fails to apply to a new official version.                                                                                                                        |

- When a feature changes, commit it on `feat/...`, regenerate `patches/000N-<name>.patch` with `git format-patch origin/main..feat/<name>`, and commit it to `orca-patched`.
- Release tags use the same `vX.Y.Z` as the official version and are placed on the build commit (official tag + patches). A rebuild after a patch change is tagged `vX.Y.Z+patched.N`.
- The official workflows are not on the fork's `main`, so scheduled runs and pushes to `main` run only `orca-patched-*`. `feat/*` does contain the official workflows, but every official workflow with a push trigger is limited to the `main` branch or specific tags, so they do not run on pushes to `feat/*` (checked 2026-12-08). Check again if the push triggers of the official workflows change.

## Release pipeline

| Path                                           | Role                                                                                                                                                                                                                                                             |
| ---------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `patches/0001-restore-inline-mini-graph.patch` | The Commits mini graph (the branch and its base branch history) and its resizable list, exported from `feat/restore-inline-mini-graph`.                                                                                                                          |
| `patches/9001-fork-windows-updates.patch`      | Fork-only release settings, never sent upstream. Points stable/RC app updates at this fork's releases and builds Windows unsigned (no `publisherName`, no updater signer check).                                                                                 |
| `patches/9002-fork-branding.patch`             | Fork-only branding, never sent upstream. "Orca Patched by junglesub" in the About panel, the app menu and the Settings update row, and a PATCHED label next to the titlebar logo. The [P] icons are not in the patch: `badge-icons.py` draws them at build time. |
| `patches/9003-patched-settings.patch`          | Fork-only settings in Settings → General → Orca Patched. Currently: hide the floating workspace button.                                                                                                                                                          |
| `.orca-patched/scripts/apply-patches.sh`       | Applies `patches/*.patch` in file-name order with a fixed committer, so every job gets the same build commit SHA.                                                                                                                                                |
| `.orca-patched/scripts/badge-icons.py`         | Draws the gray [P] badge on the app icons of a patched checkout (Pillow, pinned in the workflow).                                                                                                                                                                |
| `.github/workflows/orca-patched-release.yml`   | Every 6 hours, on pushes to `main` that change `patches/`, `.orca-patched/scripts/` or the workflow, and on manual dispatch, builds the latest upstream stable release with the patches and publishes it as this fork's latest release.                          |
| `.github/workflows/orca-patched-pr-check.yml`  | On pull requests to `main` that change the patches, the scripts or a workflow, runs the `verify` checks against the latest upstream stable release. Builds and publishes nothing.                                                                                |

Workflow jobs:

1. `detect` reads `stablyai/orca` `releases/latest` and refuses a tag older than the fork's latest release. If the fork already has that tag, a scheduled or manual run stops. A push that changes `patches/` or `badge-icons.py` publishes the next revision `vX.Y.Z+patched.N`; any other push runs the checks and the Windows build without publishing.
2. `verify` (Ubuntu) applies the patches, runs `pnpm typecheck` and the unit tests for `source-control`, `src/main/updater`, `src/shared/updater` and the Windows packaging config.
3. `build-windows` (windows-2022) applies the patches, draws the [P] badge on the 7 app icons with `badge-icons.py` (working tree only, so the build commit SHA does not change), runs `pnpm build:release`, checks that the mini graph, the fork update source and the branding are in the build, and packages `orca-windows-setup.exe`, its blockmap and `latest.yml`. It then reuses the orcad template (the server SSH and managed hosts get) from the official installer of the same version and rebuilds only the installer around it; if that fails, it publishes the build without the template and says so in the release notes. Finally it checks that `latest.yml` has the right version and `vendor.daemonProtocolVersion`, and that `app-update.yml` points at `junglesub/orca-patched` without a `publisherName`.
4. `publish` rebuilds the same build commit, pushes it as the release tag (`vX.Y.Z` or `vX.Y.Z+patched.N`) (falling back to tagging `main` if the push is refused), creates the release with `--latest`, and confirms `releases/latest/download/latest.yml` serves the new version.
5. `report-failure` opens one issue per failed tag, or comments on it.

Pull requests get the same checks first: `orca-patched-pr-check.yml` applies the PR's patches (its merge result) to the latest upstream stable release, draws the badge and checks that exactly 7 icons change, then runs `pnpm typecheck` and the same unit tests as `verify`. The result shows as a check on the PR. It builds no installer, publishes nothing and opens no issue, so a patch that no longer fits upstream shows up before the merge instead of in the release run.

Installed apps check `https://github.com/junglesub/orca-patched/releases/latest/download/latest.yml`. A push that changes `patches/` or `badge-icons.py` for an already released version publishes the rebuild as `vX.Y.Z+patched.N`, one above the last revision. The app version carries the same `+patched.N`, and the fork's updater takes a higher revision of the same version as an update (plain semver ignores build metadata). Rebuilding with `replace_existing` replaces the files of the current release instead, and installed apps do not see that as an update.

Maintaining the patches:

- `0001`: change `feat/restore-inline-mini-graph`, then `git format-patch -3 --zero-commit --no-signature feat/restore-inline-mini-graph --stdout > patches/0001-restore-inline-mini-graph.patch` (three commits: the mini graph, the resizable list, and the base branch history). Then drop the issue and PR references from the patch's message (the branch keeps them for the upstream PR).
- `9001`: apply it on an upstream checkout, edit, commit with `--amend`, and export it again the same way. The repository is spelled out in `src/shared/updater/release-channel.ts` (`APP_UPDATE_RELEASE_REPO`), in two regexes that must stay in step with it, and in `config/electron-builder.config.cjs` (`publish`).
- `9002`: same as `9001`. The badge's look (colors, size, the shape-drawn P) lives in `.orca-patched/scripts/badge-icons.py`; it draws the letter from shapes rather than a font, so CI and a local run give the same pixels. If upstream moves or adds an icon, update its `ICONS` list; the workflow fails unless exactly 7 icons change.
- `9003`: same as `9001`. Every fork-only setting follows two rules: its row shows the PATCHED badge (`PatchedSettingBadge`), and its key starts with `orcaPatched` and is declared in `src/shared/settings/orca-patched-settings-types.ts`, so it never collides with an upstream key. Its copy is plain English and stays out of the upstream locale files.
- When the mini graph lands in an upstream stable release, delete `0001`; keep `9001`, `9002` and `9003` while the fork publishes releases.

Known limits: Windows x64 only. Remote-server updates that the desktop app resolves from the same release feed now also look at the fork, which has no Linux or macOS artifacts. The in-app RC channel also reads the fork, which has no RC releases.

## Current status

`feat/restore-inline-mini-graph` has a single commit restoring the mini graph (implementation: a Claude Opus 5.5 worker; verification: a separate Claude session). The fork `junglesub/orca-patched` has been created and connected as the `fork` remote, and `feat/restore-inline-mini-graph` was pushed to it. The upstream PR has not been opened.

On 2026-12-08 the patches and the release workflow were added to `main`. Both patches apply cleanly to `v1.4.298`. On that tree, `pnpm typecheck` passes, and so do the unit tests for the patched areas (source control 110, updater 213), after updating four updater tests that hard-code the official release URLs. A dev-app check showed the Commits section listing a branch's commits with graph lanes, and picking a commit switched the scope to that commit's files. The Windows build and the first release run in GitHub Actions once Actions is enabled on the fork. After that, do the manual install and update checks in the [Windows install checklist](windows-install-checklist.md).
