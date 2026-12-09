// Orca Patched: settings that exist only in this fork. Each one carries a PATCHED badge, and its
// key starts with `orcaPatched` so it never collides with an upstream setting. Copy is plain
// English on purpose: fork-only strings stay out of the upstream locale catalogs.
import type React from 'react'
import type { GlobalSettings } from '../../../../../shared/settings/global-settings-types'
import { matchesSettingsSearch, type SettingsSearchEntry } from '../search/settings-search'
import { SearchableSetting } from '../section-layout/SearchableSetting'
import { SettingsGroup } from '../section-layout/SettingsGroup'
import { SettingsSwitchRow } from '../form-controls/SettingsFormControls'

export function PatchedSettingBadge(): React.JSX.Element {
  return (
    <span
      className="ml-2 inline-flex items-center rounded border border-border bg-muted px-1.5 py-px align-middle text-[9px] font-bold tracking-wider text-muted-foreground"
      title="Added by Orca Patched"
      data-testid="orca-patched-setting-badge"
    >
      PATCHED
    </span>
  )
}

const HIDE_FLOATING_BUTTON: SettingsSearchEntry = {
  title: 'Hide floating workspace button',
  description:
    'Removes the round button in the bottom-right corner. The keyboard shortcut and the status bar launcher still open the floating workspace.',
  keywords: ['patched', 'orca patched', 'floating', 'workspace', 'button', 'fab', 'hide', 'remove']
}

export function getOrcaPatchedSettingsSearchEntries(): SettingsSearchEntry[] {
  return [HIDE_FLOATING_BUTTON]
}

export function OrcaPatchedSettingsSection({
  query,
  settings,
  updateSettings
}: {
  query: string
  settings: GlobalSettings
  updateSettings: (updates: Partial<GlobalSettings>) => void
}): React.JSX.Element | null {
  if (!matchesSettingsSearch(query, getOrcaPatchedSettingsSearchEntries())) {
    return null
  }
  const hidden = settings.orcaPatchedHideFloatingWorkspaceButton === true
  return (
    <SettingsGroup title="Orca Patched">
      <SearchableSetting {...HIDE_FLOATING_BUTTON}>
        <SettingsSwitchRow
          label={
            <>
              {HIDE_FLOATING_BUTTON.title}
              <PatchedSettingBadge />
            </>
          }
          ariaLabel={HIDE_FLOATING_BUTTON.title}
          description={HIDE_FLOATING_BUTTON.description}
          checked={hidden}
          onChange={() => updateSettings({ orcaPatchedHideFloatingWorkspaceButton: !hidden })}
        />
      </SearchableSetting>
    </SettingsGroup>
  )
}
