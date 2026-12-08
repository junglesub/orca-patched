# Orca Tuned working notes

This folder collects Orca Tuned's research documents and verification material. Operating docs, patches and release workflows are versioned on the fork's `main` (the local `orca-tuned` worktree), which holds no official code. Feature development happens on `feat/restore-inline-mini-graph` in a separate worktree. Links to official code are permalinks to a specific upstream commit. Raw conversation logs are kept locally in this folder, and `conversation-*.md` is excluded from Git.

- [Mini graph research and release plan](git-mini-graph-history.md) — removal history, restore scope, fork and release design, Windows install verification plan.
- `conversation-2026-12-08.md` (local file) — from the first issue analysis to the folder cleanup request. Document paths that appeared in the replies at the time are left as they were, to preserve the original.
- [Official feature request #54957](https://github.com/stablyai/orca/issues/54957) · [Request to restore it at the bottom of the right-hand Changes view](https://github.com/stablyai/orca/issues/54957#issuecomment-7502092324)

## Commit rules

- Before committing, run `git_setup.bat` in the repository's parent folder so the repository-local config uses the personal account (`junglesub`) and personal SSH key. Do not commit with the work account from the global config.
- List every coding agent that took part in the work as a `Co-authored-by:` trailer at the end of the commit message.
  - Claude: `Co-authored-by: Claude Opus 5.5 <noreply@anthropic.com>` (use the model actually used)
  - Codex: `Co-authored-by: Codex <noreply@openai.com>`

## Fork and branch management

Only one fork can be created, so [`junglesub/orca-tuned`](https://github.com/junglesub/orca-tuned) handles both releases and upstream PRs.

| remote   | URL                                       | Purpose                                                                                                       |
| -------- | ----------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `origin` | `stablyai/orca`                           | Fetch-only, for official code                                                                                 |
| `fork`   | `git@github.com:junglesub/orca-tuned.git` | Push target. `remote.pushDefault=fork`; fork tags are fetched into `refs/tags/fork/*` with `tagOpt=--no-tags` |

| Fork branch           | Local        | Contents and handling                                                                                                                                                                                                                          |
| --------------------- | ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `main` (default)      | `orca-tuned` | Orphan branch with no official history. Holds only `.orca-tuned/`, `patches/` and `.github/workflows/orca-tuned-*.yml`. Official code is never merged in, so there are no official workflows and no conflicts. Scheduled builds run from here. |
| `feat/<tuning>`       | Same name    | Latest `origin/main` + feature commits. For upstream PRs; rebasing and `--force-with-lease` are allowed, and it is never merged into the fork's `main`. One branch and one patch per tuning.                                                   |
| `fix/patch-<version>` | When needed  | Branched from `main` to fix patch files. Opened as a PR against the fork's `main` when a patch fails to apply to a new official version.                                                                                                       |

- When a feature changes, commit it on `feat/...`, regenerate `patches/000N-<tuning>.patch` with `git format-patch origin/main..feat/<tuning>`, and commit it to `orca-tuned`.
- Release tags use the same `vX.Y.Z` as the official version and are placed on the build commit (official tag + patches).
- The official workflows are not on the fork's `main`, so scheduled runs and pushes to `main` run only `orca-tuned-*`. `feat/*` does contain the official workflows, but every official workflow with a push trigger is limited to the `main` branch or specific tags, so they do not run on pushes to `feat/*` (checked 2026-12-08). Check again if the push triggers of the official workflows change.

## Current status

`feat/restore-inline-mini-graph` has a single commit restoring the mini graph (implementation: a Claude Opus 5.5 worker; verification: a separate Claude session). It has been rebased onto the latest upstream `main`, and a draft PR description is ready. The fork `junglesub/orca-tuned` has been created and connected as the `fork` remote. The fork's `main` was replaced with this orphan branch, and `feat/restore-inline-mini-graph` was pushed to the fork. The upstream PR has not been opened yet. The next step is writing the patch files and the release workflows.
