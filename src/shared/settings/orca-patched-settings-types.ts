/**
 * Orca Patched: settings that exist only in this fork. Every key starts with `orcaPatched` so it
 * never collides with an upstream setting.
 */
export type OrcaPatchedSettings = {
  /** Hide the floating workspace button; the shortcut and the status bar launcher still work. */
  orcaPatchedHideFloatingWorkspaceButton?: boolean
}
