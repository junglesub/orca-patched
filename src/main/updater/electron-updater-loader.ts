import type { autoUpdater as electronUpdaterAutoUpdater } from 'electron-updater'
import { isNewerForkRevision } from './releases/updater-fork-revision'

export type ElectronAutoUpdater = typeof electronUpdaterAutoUpdater

type UpdateAvailabilityCheck = {
  isUpdateAvailable(updateInfo: { version: string }): Promise<boolean>
}

const forkRevisionAware = new WeakSet<object>()

/**
 * Orca Patched: electron-updater compares versions without build metadata, so a rebuild of the
 * running version (1.4.298 → 1.4.298+patched.1) would read as no update. Offer it as one.
 */
export function acceptForkRevisionUpdates(updater: object, getCurrentVersion: () => string): void {
  if (forkRevisionAware.has(updater)) {
    return
  }
  forkRevisionAware.add(updater)
  const target = updater as UpdateAvailabilityCheck
  const isUpdateAvailable = target.isUpdateAvailable.bind(updater)
  target.isUpdateAvailable = async (updateInfo) =>
    isNewerForkRevision(updateInfo.version, getCurrentVersion()) || isUpdateAvailable(updateInfo)
}

export function loadElectronAutoUpdater(): ElectronAutoUpdater {
  // Loading validates app.getVersion(); defer until packaged-update guards pass.
  const updater = (require('electron-updater') as { autoUpdater: ElectronAutoUpdater }).autoUpdater
  const { app } = require('electron') as { app: { getVersion(): string } }
  acceptForkRevisionUpdates(updater, () => app.getVersion())
  return updater
}
