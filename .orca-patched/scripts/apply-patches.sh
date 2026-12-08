#!/usr/bin/env bash
# Apply every patches/*.patch, in file-name order, on top of the checked-out upstream tag.
#
# Usage (from inside the upstream checkout): apply-patches.sh <patch-dir>
#
# The committer identity and date are pinned to the upstream tag commit so that every job that
# applies the same patches to the same tag produces the same build commit SHA.
set -euo pipefail

patch_dir="${1:?usage: apply-patches.sh <patch-dir>}"
shopt -s nullglob
patches=("$patch_dir"/*.patch)
if ((${#patches[@]} == 0)); then
  echo "::error::No patches found in $patch_dir"
  exit 1
fi

GIT_COMMITTER_DATE="$(git log -1 --format=%cI HEAD)"
export GIT_COMMITTER_DATE
export GIT_COMMITTER_NAME='Orca Patched'
export GIT_COMMITTER_EMAIL='orca-patched@users.noreply.github.com'

while IFS= read -r patch; do
  echo "Applying $(basename "$patch")"
  if ! git am --3way "$patch"; then
    git am --abort || true
    echo "::error::$(basename "$patch") does not apply to $(git describe --tags --always HEAD)"
    exit 1
  fi
done < <(printf '%s\n' "${patches[@]}" | LC_ALL=C sort)

git log --oneline -n $((${#patches[@]} + 1))
