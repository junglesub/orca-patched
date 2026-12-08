import { describe, expect, it, vi } from 'vitest'
import { acceptForkRevisionUpdates } from '../electron-updater-loader'
import { compareVersions } from './updater-fallback'
import { forkRevisionOf, isNewerForkRevision } from './updater-fork-revision'

describe('Orca Patched rebuild versions', () => {
  it('reads the rebuild number', () => {
    expect(forkRevisionOf('1.4.298')).toBe(0)
    expect(forkRevisionOf('1.4.298+patched.1')).toBe(1)
    expect(forkRevisionOf('v1.4.298+patched.12')).toBe(12)
    expect(forkRevisionOf('1.4.298+build.3')).toBe(0)
  })

  it('treats a later rebuild of the same version as newer', () => {
    expect(isNewerForkRevision('1.4.298+patched.1', '1.4.298')).toBe(true)
    expect(isNewerForkRevision('v1.4.298+patched.2', '1.4.298+patched.1')).toBe(true)
    expect(isNewerForkRevision('1.4.298+patched.1', '1.4.298+patched.1')).toBe(false)
    expect(isNewerForkRevision('1.4.298', '1.4.298+patched.1')).toBe(false)
    expect(isNewerForkRevision('1.4.299+patched.1', '1.4.298')).toBe(false)
  })

  it('orders rebuilds after their version and before the next one', () => {
    const versions = ['1.4.299', '1.4.298+patched.2', '1.4.298', '1.4.298+patched.1', '1.4.297']
    expect([...versions].sort(compareVersions)).toEqual([
      '1.4.297',
      '1.4.298',
      '1.4.298+patched.1',
      '1.4.298+patched.2',
      '1.4.299'
    ])
    expect(compareVersions('1.4.298+patched.1', '1.4.298+patched.1')).toBe(0)
  })

  it('lets electron-updater offer a rebuild of the running version', async () => {
    const original = vi.fn(async ({ version }: { version: string }) => version === '1.4.299')
    const updater = { isUpdateAvailable: original }
    let running = '1.4.298'
    acceptForkRevisionUpdates(updater, () => running)
    acceptForkRevisionUpdates(updater, () => running)

    await expect(updater.isUpdateAvailable({ version: '1.4.298+patched.1' })).resolves.toBe(true)
    await expect(updater.isUpdateAvailable({ version: '1.4.299' })).resolves.toBe(true)
    await expect(updater.isUpdateAvailable({ version: '1.4.298' })).resolves.toBe(false)
    running = '1.4.298+patched.1'
    await expect(updater.isUpdateAvailable({ version: '1.4.298+patched.1' })).resolves.toBe(false)
    expect(original).toHaveBeenCalledTimes(3)
  })
})
