# Windows install checklist

Run these in the separate Windows environment (VM) before switching the main PC. The fork builds are unsigned, so the switch from official Orca is a one-time manual install; after that, Orca Patched updates itself from this fork's latest release.

## 1. Prepare the official baseline

- [ ] Install official Orca of the **same version** as the first fork release (for example `v1.4.298`) from https://github.com/stablyai/orca/releases.
- [ ] Create a dummy project with a Git repository that has a few commits on a branch, open it as a workspace, and change a couple of settings (theme, a keybinding).
- [ ] Note the install folder (default `%LOCALAPPDATA%\Programs\Orca`) and that the profile is in `%APPDATA%\Orca`.

## 2. Switch to Orca Patched (manual, one time)

- [ ] Quit Orca.
- [ ] Download `orca-windows-setup.exe` from the fork's latest release: https://github.com/junglesub/orca-patched/releases/latest
- [ ] Run it. SmartScreen warns because the installer is unsigned: **More info → Run anyway**.
- [ ] It installs over the official app (same `appId` `com.stablyai.orca`, same name and install scope). Confirm only one Orca is listed in **Settings → Apps**.

## 3. Check the switched app

- [ ] The dummy workspace and the changed settings are still there.
- [ ] The version shown in the app (Settings or About) is the fork release version.
- [ ] In Source Control, the **Commits** section at the bottom of Changes is folded; opening it lists the branch commits with graph lanes. Picking a commit shows its files, and **Graph** opens the full Git Graph tab.
- [ ] **Check for updates** says Orca is up to date (it now reads `junglesub/orca-patched`).

## 4. First fork-to-fork auto-update

Wait for the next upstream stable release to be published here (or ask for a test release).

- [ ] **Check for updates** offers the new version.
- [ ] Download and restart to install. No signature error appears.
- [ ] After the restart, the version is the new one, and the workspace, settings and Commits section are intact.

## 5. Decide

- [ ] All checks passed: install the fork release on the main PC the same way as in step 2.
- [ ] Anything failed: keep the main PC on official Orca and record what failed below.

## Going back to official Orca

Install the official installer over Orca Patched. Official builds pin the SignPath signer, so from then on only official releases install automatically.

## Results

| Date | Fork version | Step | Result | Notes |
| ---- | ------------ | ---- | ------ | ----- |
