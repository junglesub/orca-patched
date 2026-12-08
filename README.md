# Orca Patched

Orca with a few tunings on top, released for Windows x64 from this repository. This branch holds no Orca source code: only the patches, the release workflow and the notes.

## Install and updates

Download `orca-windows-setup.exe` from the [latest release](../../releases/latest) and run it. It is built to install over an existing Orca and keep its settings and workspaces; the [install checklist](.orca-patched/windows-install-checklist.md) covers checking that first. The installer is unsigned, so Windows SmartScreen asks once (**More info → Run anyway**).

After that, the app checks this repository's latest release (`releases/latest/download/latest.yml`) for updates and installs them like regular Orca updates.

## Tunings

| Patch                                          | What it does                                                                                        |
| ---------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| `patches/0001-restore-inline-mini-graph.patch` | Adds a collapsible **Commits** section with a mini graph at the bottom of Source Control → Changes. |
| `patches/9001-fork-windows-updates.patch`      | Release settings: app updates come from this repository, and Windows builds are unsigned.           |

## How a release is made

[`.github/workflows/orca-patched-release.yml`](.github/workflows/orca-patched-release.yml) runs every 6 hours, on every push to `main` that changes the patches or the pipeline, and by hand from the Actions tab.

1. It looks up the newest stable Orca release and stops if this repository already has it.
2. It checks out that version and applies `patches/*.patch` in file-name order with [`.orca-patched/scripts/apply-patches.sh`](.orca-patched/scripts/apply-patches.sh).
3. It typechecks, runs the unit tests for the patched areas, builds, and packages the Windows installer.
4. It publishes a release with the same version number (for example `v1.4.298`) as the latest release, with the installer, its blockmap and `latest.yml`.

If a patch no longer applies or any check fails, nothing is published and the previous release stays latest. A push for a version that is already released runs the checks and the build without publishing.

More detail, patch upkeep and the install checklist: [`.orca-patched/README.md`](.orca-patched/README.md).
