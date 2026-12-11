import { useEffect, useMemo, useRef, useState } from 'react'

import { Page } from '../components/Page'
import { PageHead } from '../components/PageHead'
import { Pip } from '../components/Pip'
import { PixelButton } from '../components/PixelButton'
import { sandboxFs } from '../content/sandbox'
import { CrashScreen, type WipeStats } from '../game/CrashScreen'
import type { FolderMapOptions } from '../game/folderMapModel'
import { prefersReducedMotion } from '../game/motion'
import { useProgress } from '../game/ProgressContext'
import { TerminalWithMap } from '../game/TerminalWithMap'
import { useShellSession } from '../game/useShellSession'
import { withSudoTip } from '../game/sudoTip'
import {
  ALL_COMMANDS,
  explainMistake,
  isDir,
  type FsNode,
  shortenPath,
  type ShellEvent,
  type ShellState,
} from '../shell'
import { useActivity } from '../pwa/activity'
import styles from './SandboxPage.module.css'

const WELCOME = 'Welcome to the Break It sandbox. Every command Pip knows works here. Type help to list them.'
const START_LINE = 'Nothing here is real, so try anything. Even the commands you should never type on a real computer.'
const CHAOS_BADGE = 'chaos-penguin'

/** How long the collapse plays before the crash screen. */
const FALL_MS = 2400

// The map starts at / here, with only Pip's path opened up.
const MAP_OPTIONS: FolderMapOptions = { root: '/', openDepth: 1 }

/** What bash prints over and over while a fork bomb eats every process slot. */
const FORK_ERROR = 'bash: fork: retry: Resource temporarily unavailable'

type Crash = {
  kind: ShellEvent
  command: string
  newBadge: boolean
  /** HOME FOLDER WIPED: what went and what permissions protected. */
  stats?: WipeStats
  stage: 'falling' | 'screen'
  /** The system just before it broke, so the map has something to tumble. */
  before: ShellState
}

/** Every file and folder in a tree (to count what rm deleted). */
function countNodes(node: FsNode): number {
  return isDir(node) ? Object.values(node.children).reduce((n, c) => n + countNodes(c), 1) : 1
}

export function SandboxPage() {
  const { progress, earnSecret } = useProgress()
  const sessionOpts = useMemo(
    () => ({
      commands: ALL_COMMANDS,
      seedFs: sandboxFs(),
      startDir: '/home/pip',
      welcome: WELCOME,
      sandbox: true,
    }),
    [],
  )
  const session = useShellSession(sessionOpts)
  // A session with typed history is in progress: a new version of the site waits for it.
  const [startHistory] = useState(() => session.state.history.length)
  useActivity('sandbox', session.state.history.length > startHistory)
  const [pipLine, setPipLine] = useState(START_LINE)
  const [crash, setCrash] = useState<Crash | null>(null)
  const timer = useRef<number | undefined>(undefined)

  useEffect(() => () => window.clearTimeout(timer.current), [])

  function handleSubmit(input: string) {
    if (crash) return
    const { result, before } = session.submit(input)
    if (result.event) {
      // Wiping only the home folder (no sudo) is not breaking the system: no badge.
      const home = result.event === 'home-wiped'
      const newBadge = !home && !progress.secrets[CHAOS_BADGE]
      if (!home) earnSecret(CHAOS_BADGE)
      const stats: WipeStats | undefined = home
        ? {
            deleted: countNodes(before.fs) - countNodes(result.state.fs),
            protectedCount: result.stderr.split('\n').filter((l) => l.endsWith('Permission denied')).length,
          }
        : undefined
      if (result.event === 'frozen') session.print(Array.from({ length: 14 }, () => FORK_ERROR), 'err')

      const reduced = prefersReducedMotion()
      setCrash({
        kind: result.event,
        command: input.trim(),
        newBadge,
        stats,
        stage: reduced ? 'screen' : 'falling',
        before,
      })
      setPipLine(
        result.event === 'frozen'
          ? 'Brrr. Everything is s-s-stuck!'
          : home
            ? 'My files! All gone... but look at all those Permission denied lines. Linux is still standing.'
            : 'Uh oh. Uh oh! Uh oh!',
      )
      if (!reduced) {
        timer.current = window.setTimeout(() => {
          setCrash((c) => (c ? { ...c, stage: 'screen' } : c))
        }, FALL_MS)
      }
      return
    }
    const explained = explainMistake(input, result, before, { unlocked: ALL_COMMANDS })
    setPipLine(withSudoTip(input, explained) ?? START_LINE)
  }

  function reset() {
    window.clearTimeout(timer.current)
    session.reset()
    setCrash(null)
    setPipLine(START_LINE)
  }

  if (crash?.stage === 'screen') {
    return (
      <Page>
        <CrashScreen
          kind={crash.kind}
          command={crash.command}
          newBadge={crash.newBadge}
          stats={crash.stats}
          onReset={reset}
        />
      </Page>
    )
  }

  const falling = crash?.stage === 'falling'
  const title = `${session.state.user}@${session.state.host}: ${shortenPath(session.state.cwd, session.state.home)}`

  return (
    <Page>
      <PageHead
        title="Break It sandbox"
        line="A pretend Linux system with every command unlocked and no quests. Explore it, build things, or try to break it."
        aside={
          <PixelButton variant="secondary" onClick={reset}>
            Reset
          </PixelButton>
        }
      />

      <div className={`${styles.play} ${falling && crash?.kind === 'frozen' ? styles.freezing : ''}`}>
        <TerminalWithMap
          lines={session.lines}
          prompt={session.prompt}
          title={title}
          state={falling && crash && crash.kind !== 'home-wiped' ? crash.before : session.state}
          onSubmit={handleSubmit}
          commands={ALL_COMMANDS}
          onPrint={session.print}
          onClearScreen={session.clearScreen}
          mapOptions={MAP_OPTIONS}
          disabled={falling}
          collapsing={falling && crash?.kind === 'destroyed'}
        />

        <div className={styles.pipRow}>
          <span className={falling && crash?.kind !== 'home-wiped' ? styles.panic : undefined}>
            <Pip size={64} mood="happy" className={falling ? undefined : 'pip-bob'} />
          </span>
          <div className={styles.bubble}>
            <span className={styles.label}>Pip says</span>
            <span className={styles.body} aria-live="polite">
              {pipLine}
            </span>
          </div>
        </div>
      </div>
    </Page>
  )
}
