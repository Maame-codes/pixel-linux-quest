import { useCallback, useRef, useState } from 'react'

import {
  createShellState,
  runCommand,
  shortenPath,
  type CommandResult,
  type DirNode,
  type ShellState,
} from '../shell'

export type TerminalTone = 'in' | 'out' | 'err' | 'info'
export type TerminalLine = { id: number; text: string; tone: TerminalTone }

export type ShellSessionOptions = {
  commands: string[]
  seedFs?: DirNode
  startDir?: string
  /** The machine's name in the prompt. Left out, the engine's own ("island"). */
  host?: string
  /** Commands run quietly before the player starts (they show up in history). Also re-run on reset. */
  preRun?: string[]
  welcome?: string
  /** The Break It sandbox: dangerous commands really run. */
  sandbox?: boolean
  /** Carry on from a saved terminal (state and scrollback) instead of a fresh one. */
  resume?: { state: ShellState; lines: TerminalLine[] } | null
}

export type ShellSession = {
  lines: TerminalLine[]
  state: ShellState
  prompt: string
  /** Run a command line; returns the result and the state it ran in. */
  submit: (input: string) => { result: CommandResult; before: ShellState }
  reset: () => void
  /** Add lines to the scrollback without running anything. */
  print: (texts: string[], tone: TerminalTone) => void
  /** Wipe the scrollback (Ctrl+L), without running a command. */
  clearScreen: () => void
}

function promptFor(state: ShellState): string {
  return `${state.user}@${state.host}:${shortenPath(state.cwd, state.home)}$`
}

function makeInitialState(opts: ShellSessionOptions): ShellState {
  let state = createShellState({ seedFs: opts.seedFs, cwd: opts.startDir, host: opts.host })
  for (const line of opts.preRun ?? []) state = runCommand(state, line, { commands: opts.commands }).state
  return state
}

function welcomeLines(opts: ShellSessionOptions, nextId: () => number): TerminalLine[] {
  if (!opts.welcome) return []
  return opts.welcome.split('\n').map((text) => ({ id: nextId(), text, tone: 'info' as const }))
}

/**
 * React state wrapper around the pure shell engine. Owns the terminal
 * scrollback and the live ShellState, and exposes submit/reset.
 */
export function useShellSession(opts: ShellSessionOptions): ShellSession {
  const resume = opts.resume ?? null
  const idRef = useRef(resume ? Math.max(0, ...resume.lines.map((l) => l.id)) : 0)
  const nextId = useCallback(() => ++idRef.current, [])

  const stateRef = useRef<ShellState>(resume ? resume.state : makeInitialState(opts))
  const [state, setState] = useState<ShellState>(stateRef.current)
  const [lines, setLines] = useState<TerminalLine[]>(() => (resume ? resume.lines : welcomeLines(opts, nextId)))

  const commands = opts.commands
  const sandbox = opts.sandbox ?? false

  const submit = useCallback(
    (input: string): { result: CommandResult; before: ShellState } => {
      const before = stateRef.current
      const result = runCommand(before, input, { commands, sandbox })
      stateRef.current = result.state
      setState(result.state)

      if (result.clear) {
        setLines([])
        return { result, before }
      }

      const added: TerminalLine[] = [
        { id: nextId(), text: `${promptFor(before)} ${input}`, tone: 'in' },
      ]
      if (result.stdout) {
        for (const text of result.stdout.split('\n')) added.push({ id: nextId(), text, tone: 'out' })
      }
      if (result.stderr) {
        for (const text of result.stderr.split('\n')) added.push({ id: nextId(), text, tone: 'err' })
      }
      setLines((prev) => [...prev, ...added])
      return { result, before }
    },
    [commands, sandbox, nextId],
  )

  const reset = useCallback(() => {
    const fresh = makeInitialState(opts)
    stateRef.current = fresh
    setState(fresh)
    setLines(welcomeLines(opts, nextId))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nextId])

  const print = useCallback(
    (texts: string[], tone: TerminalTone) => {
      setLines((prev) => [...prev, ...texts.map((text) => ({ id: nextId(), text, tone }))])
    },
    [nextId],
  )

  const clearScreen = useCallback(() => setLines([]), [])

  return { lines, state, prompt: promptFor(state), submit, reset, print, clearScreen }
}
