import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { ContextMenu, ContextMenuTrigger } from '@/components/ui/context-menu'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { cn } from '@/lib/class-names'
import { useIntlLocale, useTranslate } from '@/i18n/use-translate'
import {
  buildDefaultGitHistoryColorMap,
  buildGitHistoryViewModels,
  type GitHistoryItemViewModel
} from '../../../../../../shared/git/history/git-history-graph'
import type {
  GitHistoryItem,
  GitHistoryItemRef
} from '../../../../../../shared/git/history/git-history-types'
import { dedupeRemoteTrackingRefs } from '../../../../../../shared/git/history/git-history-ref-display'
import { GitHistoryGraphSvg, graphColor } from '../sync/git-history-graph-svg'
import {
  GitHistoryCommitContextMenu,
  type GitHistoryCommitAction
} from '../sync/git-history-commit-context-menu'
import { SectionHeader } from '../listing/section-header'
import { ALL_CHANGES_SCOPE, commitScopeFromPage, shortCommitId } from './change-scope'
import { commitMetaLine } from './change-scope-menu'
import { useSectionOnScreen } from './section-viewport-presence'
import { useSourceControlScope } from './worktree-scope'
import type { SourceControlPanelModel } from './use-panel-model'

import { COMMITS_SECTION_KEY } from './commits-section-key'

const DEFAULT_COMMITS_LIST_HEIGHT = 256
const MIN_COMMITS_LIST_HEIGHT = 96
const MAX_COMMITS_LIST_HEIGHT = 520
const MAX_COMMITS_LIST_VIEWPORT_HEIGHT = '33vh'

function clampCommitsListHeight(height: number): number {
  return Math.min(MAX_COMMITS_LIST_HEIGHT, Math.max(MIN_COMMITS_LIST_HEIGHT, height))
}

type CommitsResizeSession = {
  startY: number
  startHeight: number
  previousCursor: string
  previousUserSelect: string
}

/** The commit list's height, set by dragging the section's top edge or with the arrow keys. */
function useCommitsListHeight(collapsed: boolean): {
  height: number
  startResize: (event: React.PointerEvent<HTMLDivElement>) => void
  handleResizeKeyDown: (event: React.KeyboardEvent<HTMLDivElement>) => void
} {
  const [height, setHeight] = useState(DEFAULT_COMMITS_LIST_HEIGHT)
  const sessionRef = useRef<CommitsResizeSession | null>(null)

  const stopResize = useCallback((): void => {
    const session = sessionRef.current
    if (!session) {
      return
    }
    sessionRef.current = null
    document.body.style.cursor = session.previousCursor
    document.body.style.userSelect = session.previousUserSelect
  }, [])

  useEffect(() => {
    const handlePointerMove = (event: PointerEvent): void => {
      const session = sessionRef.current
      if (session) {
        // The handle sits on the top edge, so dragging up grows the list.
        setHeight(clampCommitsListHeight(session.startHeight + session.startY - event.clientY))
      }
    }
    window.addEventListener('pointermove', handlePointerMove)
    window.addEventListener('pointerup', stopResize)
    window.addEventListener('pointercancel', stopResize)
    window.addEventListener('blur', stopResize)
    return () => {
      window.removeEventListener('pointermove', handlePointerMove)
      window.removeEventListener('pointerup', stopResize)
      window.removeEventListener('pointercancel', stopResize)
      window.removeEventListener('blur', stopResize)
      stopResize()
    }
  }, [stopResize])

  const startResize = useCallback(
    (event: React.PointerEvent<HTMLDivElement>): void => {
      if (collapsed) {
        return
      }
      event.preventDefault()
      sessionRef.current = {
        startY: event.clientY,
        startHeight: height,
        previousCursor: document.body.style.cursor,
        previousUserSelect: document.body.style.userSelect
      }
      document.body.style.cursor = 'row-resize'
      document.body.style.userSelect = 'none'
      event.currentTarget.setPointerCapture(event.pointerId)
    },
    [collapsed, height]
  )

  const handleResizeKeyDown = useCallback((event: React.KeyboardEvent<HTMLDivElement>): void => {
    const step = event.shiftKey ? 32 : 16
    const next =
      event.key === 'ArrowUp'
        ? (value: number) => value + step
        : event.key === 'ArrowDown'
          ? (value: number) => value - step
          : event.key === 'Home'
            ? () => MIN_COMMITS_LIST_HEIGHT
            : event.key === 'End'
              ? () => MAX_COMMITS_LIST_HEIGHT
              : null
    if (next) {
      event.preventDefault()
      setHeight((value) => clampCommitsListHeight(next(value)))
    }
  }, [])

  return { height, startResize, handleResizeKeyDown }
}

function RefBadge({ itemRef }: { itemRef: GitHistoryItemRef }): React.JSX.Element {
  const color = itemRef.color ? graphColor(itemRef.color) : undefined
  return (
    <span
      className="max-w-[8rem] truncate rounded-full border border-border px-1.5 py-0.5 text-2xs leading-none text-muted-foreground"
      style={color ? { borderColor: color, color } : undefined}
      title={itemRef.name}
    >
      {itemRef.name}
    </span>
  )
}

function CommitRow({
  viewModel,
  selected,
  preserveRefIds,
  onSelect,
  onCommitAction
}: {
  viewModel: GitHistoryItemViewModel
  selected: boolean
  preserveRefIds?: readonly string[]
  onSelect: () => void
  onCommitAction: (action: GitHistoryCommitAction, item: GitHistoryItem) => void
}): React.JSX.Element {
  const t = useTranslate()
  const intlLocale = useIntlLocale()
  const item = viewModel.historyItem
  const refs = dedupeRemoteTrackingRefs(item.references ?? [], { preserveRefIds })
  return (
    <ContextMenu>
      <Tooltip>
        <TooltipTrigger asChild>
          <ContextMenuTrigger asChild>
            <button
              type="button"
              aria-pressed={selected}
              aria-label={t(
                'auto.components.right.sidebar.SourceControl.commitsSectionShowCommit',
                'Show changes in commit {{value0}}: {{value1}}',
                { value0: shortCommitId(item), value1: item.subject }
              )}
              data-testid="source-control-commits-row"
              className={cn(
                'grid h-6 w-full min-w-0 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-1.5 px-3 text-left text-xs outline-none transition-colors hover:bg-accent/40 focus-visible:bg-accent/40',
                selected && 'bg-accent text-accent-foreground hover:bg-accent'
              )}
              onClick={onSelect}
            >
              <GitHistoryGraphSvg viewModel={viewModel} />
              <span className="min-w-0 truncate">{item.subject}</span>
              {refs.length > 0 ? (
                <span className="flex shrink-0 items-center gap-1 overflow-hidden">
                  {refs.slice(0, 2).map((ref) => (
                    <RefBadge key={ref.id} itemRef={ref} />
                  ))}
                  {refs.length > 2 ? (
                    <span className="text-2xs leading-none text-muted-foreground">
                      +{refs.length - 2}
                    </span>
                  ) : null}
                </span>
              ) : null}
            </button>
          </ContextMenuTrigger>
        </TooltipTrigger>
        <TooltipContent
          side="top"
          collisionPadding={8}
          className="max-w-[min(76ch,var(--radix-tooltip-content-available-width))] break-words whitespace-pre-wrap"
        >
          {item.message || item.subject}
          <div className="text-muted-foreground">{commitMetaLine(item, intlLocale)}</div>
        </TooltipContent>
      </Tooltip>
      <GitHistoryCommitContextMenu item={item} onAction={onCommitAction} />
    </ContextMenu>
  )
}

/** The current branch's recent commits as a mini graph; picking one switches the change scope to it. */
export function SourceControlCommitsSection({
  model,
  graphControl
}: {
  model: SourceControlPanelModel
  graphControl: React.ReactNode
}): React.JSX.Element {
  const t = useTranslate()
  const embedded = useSourceControlScope() !== null
  const {
    changeScope,
    collapsedSections,
    fileListScrollElement,
    gitHistoryState,
    handleCommitAction,
    refreshGitHistory,
    setChangeScope,
    setCommitsSectionOnScreen,
    toggleSection
  } = model
  const collapsed = collapsedSections.has(COMMITS_SECTION_KEY)
  // Folder cards scroll with the workspace pane, not the panel's own scroller.
  const [observeOnScreen, onScreen] = useSectionOnScreen(
    embedded ? 'viewport' : fileListScrollElement
  )
  const sectionRef = useCallback(
    (node: HTMLDivElement | null) => {
      observeOnScreen(node)
    },
    [observeOnScreen]
  )
  const { height: listHeight, startResize, handleResizeKeyDown } = useCommitsListHeight(collapsed)
  useEffect(() => {
    setCommitsSectionOnScreen(onScreen)
  }, [onScreen, setCommitsSectionOnScreen])

  const result = gitHistoryState.result
  const viewModels = useMemo(
    () =>
      result
        ? buildGitHistoryViewModels(
            result.items,
            buildDefaultGitHistoryColorMap(result),
            result.currentRef,
            result.remoteRef,
            result.baseRef
          )
        : [],
    [result]
  )
  const preserveRefIds = useMemo(
    () => (result?.baseRef ? [result.baseRef.id] : undefined),
    [result]
  )
  const selectedId = changeScope.kind === 'commit' ? changeScope.commit.id : null

  let status: string | null = null
  if (gitHistoryState.status === 'error' && !result) {
    status = t(
      'auto.components.right.sidebar.SourceControl.scopeCommitsFailed',
      "Couldn't load commits."
    )
  } else if (!result) {
    status = t(
      'auto.components.right.sidebar.SourceControl.scopeLoadingCommits',
      'Loading commits…'
    )
  } else if (viewModels.length === 0) {
    status = result.branch
      ? t(
          'auto.components.right.sidebar.SourceControl.scopeNoBranchCommitsYet',
          'No commits on this branch yet'
        )
      : t('auto.components.right.sidebar.SourceControl.scopeNoCommitsYet', 'No commits yet')
  }

  return (
    <div
      ref={sectionRef}
      data-testid="source-control-commits-section"
      className={cn(
        'relative mt-auto shrink-0 border-t border-border',
        // Docked as reference context while the file list scrolls above it.
        !embedded && 'sticky bottom-0 z-10 bg-sidebar'
      )}
    >
      {collapsed ? null : (
        <div
          role="separator"
          aria-label={t(
            'auto.components.right.sidebar.SourceControl.commitsSectionResize',
            'Resize commits'
          )}
          aria-orientation="horizontal"
          aria-valuemin={MIN_COMMITS_LIST_HEIGHT}
          aria-valuemax={MAX_COMMITS_LIST_HEIGHT}
          aria-valuenow={listHeight}
          tabIndex={0}
          data-testid="source-control-commits-resize"
          className="absolute inset-x-0 -top-1 z-10 h-2 cursor-row-resize outline-none focus-visible:bg-ring/30"
          onPointerDown={startResize}
          onKeyDown={handleResizeKeyDown}
        />
      )}
      <SectionHeader
        label={t('auto.components.right.sidebar.SourceControl.commitsSection', 'Commits')}
        count={result && !collapsed ? result.items.length : undefined}
        isCollapsed={collapsed}
        onToggle={() => toggleSection(COMMITS_SECTION_KEY)}
        actions={graphControl}
      />
      {collapsed ? null : status ? (
        <div className="flex items-center gap-2 px-4 py-2 text-xs text-muted-foreground">
          <span className="min-w-0 flex-1 truncate" title={gitHistoryState.error}>
            {status}
          </span>
          {gitHistoryState.status === 'error' && !result ? (
            <Button
              type="button"
              variant="ghost"
              size="xs"
              onClick={() => void refreshGitHistory({ wakeWslDistro: true })}
            >
              {t('auto.components.right.sidebar.SourceControl.scopeRetryCommits', 'Retry')}
            </Button>
          ) : null}
        </div>
      ) : (
        <div
          className="overflow-y-auto pb-1 scrollbar-sleek"
          style={{ maxHeight: `min(${listHeight}px, ${MAX_COMMITS_LIST_VIEWPORT_HEIGHT})` }}
        >
          {viewModels.map((viewModel) => {
            const item = viewModel.historyItem
            const selected = item.id === selectedId
            return (
              <CommitRow
                key={item.id}
                viewModel={viewModel}
                selected={selected}
                preserveRefIds={preserveRefIds}
                onCommitAction={handleCommitAction}
                // Picking the shown commit again returns to all changes.
                onSelect={() =>
                  setChangeScope(
                    selected || !result ? ALL_CHANGES_SCOPE : commitScopeFromPage(item, result)
                  )
                }
              />
            )
          })}
        </div>
      )}
    </div>
  )
}
