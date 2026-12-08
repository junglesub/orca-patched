/**
 * Orca Patched rebuilds an upstream version when its patches change and marks each rebuild with
 * build metadata: 1.4.298, then 1.4.298+patched.1, 1.4.298+patched.2. Semver ignores build
 * metadata, so comparisons with official versions stay exact; only the fork's own update checks
 * use the revision to order rebuilds of the same version.
 */
const FORK_REVISION = /\+patched\.(\d+)$/

/** The rebuild number of a fork version; 0 for the first build of an upstream version. */
export function forkRevisionOf(version: string): number {
  const match = version.trim().match(FORK_REVISION)
  return match ? Number(match[1]) : 0
}

function withoutBuildMetadata(version: string): string {
  return version.trim().replace(/^v/i, '').replace(/\+.*$/, '')
}

/** True when `candidate` is a later rebuild of the same version as `current`. */
export function isNewerForkRevision(candidate: string, current: string): boolean {
  return (
    withoutBuildMetadata(candidate) === withoutBuildMetadata(current) &&
    forkRevisionOf(candidate) > forkRevisionOf(current)
  )
}
