import { useCallback, useMemo, useState } from 'react'

import { Terminal } from '../components/Terminal'
import { PixelButton } from '../components/PixelButton'
import { availableCommands, complete, type ShellState } from '../shell'
import { FolderMap } from './FolderMap'
import type { FolderMapOptions } from './folderMapModel'
import { useShowMap } from './mapPreference'
import { loadTapPieces, saveTapPieces, tapPieces } from './tapPieces'
import type { TerminalLine, TerminalTone } from './useShellSession'
import styles from './TerminalWithMap.module.css'

type TerminalWithMapProps = {
  lines: TerminalLine[]
  prompt: string
  title: string
  state: ShellState
  onSubmit: (input: string) => void
  /** Commands unlocked here, for Tab completion. */
  commands: readonly string[]
  onPrint: (texts: string[], tone: TerminalTone) => void
  onClearScreen: () => void
  mapOptions?: FolderMapOptions
  disabled?: boolean
  collapsing?: boolean
}

/** The terminal with the live folder map beside it (below it on narrow screens). */
export function TerminalWithMap({
  lines,
  prompt,
  title,
  state,
  onSubmit,
  commands,
  onPrint,
  onClearScreen,
  mapOptions,
  disabled,
  collapsing,
}: TerminalWithMapProps) {
  const [showMap, toggleMap] = useShowMap()
  const runnable = useMemo(() => availableCommands(commands), [commands])
  // Tap to build, for touch screens: on unless the player turned it off.
  const [showPieces, setShowPieces] = useState(loadTapPieces)
  const togglePieces = useCallback(() => {
    setShowPieces((on) => {
      saveTapPieces(!on)
      return !on
    })
  }, [])

  return (
    <div className={styles.wrap}>
      <div className={styles.toolbar}>
        {/* Shown on touch screens only (see the CSS). */}
        <PixelButton variant="secondary" onClick={togglePieces} className={`${styles.toggle} ${styles.touchOnly}`}>
          {showPieces ? 'HIDE TAP PIECES' : 'SHOW TAP PIECES'}
        </PixelButton>
        <PixelButton variant="secondary" onClick={toggleMap} className={styles.toggle}>
          {showMap ? 'HIDE MAP' : 'SHOW MAP'}
        </PixelButton>
      </div>
      <div className={styles.row}>
        <div className={styles.term}>
          <Terminal
            lines={lines}
            prompt={prompt}
            title={title}
            history={state.history}
            onSubmit={onSubmit}
            disabled={disabled}
            collapsing={collapsing}
            onComplete={(before) => complete(before, state, runnable)}
            onPrint={onPrint}
            onClearScreen={onClearScreen}
            pieces={showPieces ? (input) => tapPieces(input, state, commands) : undefined}
          />
        </div>
        {showMap ? (
          <FolderMap
            state={state}
            options={mapOptions}
            collapsing={collapsing}
            className={styles.map}
          />
        ) : null}
      </div>
    </div>
  )
}
