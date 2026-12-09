// The ghost player on the title screen: a short command types itself into a
// small terminal, its output appears, and the visitor is invited to type ls.
// Pure: given the time since the page opened, what is on screen. Everything
// the terminal prints comes from the shell engine, on the small seed below.

import { createShellState, dir, file, runCommand, shortenPath, type DirNode, type ShellState } from '../shell'

/** The command the ghost types. */
export const GHOST_COMMAND = 'whoami'

/** The command the visitor is invited to type. */
export const INVITED_COMMAND = 'ls'

/** The only commands the title screen's terminal runs. */
const GHOST_COMMANDS: string[] = [GHOST_COMMAND, INVITED_COMMAND]

/** A short wait before the first letter, so the visitor sees the empty prompt. */
export const START_DELAY_MS = 700
/** One letter every 160ms: about six a second, well under any flashing limit. */
export const LETTER_MS = 160
/** After the last letter, the pause before "Enter" and the output. */
export const OUTPUT_DELAY_MS = 450
/** After the output, the pause before the invitation. */
export const INVITE_DELAY_MS = 600

/** Pip's home on the title screen: a few friendly names for ls to list. */
function ghostFs(): DirNode {
  return dir({
    home: dir({
      pip: dir({
        'hello.txt': file('Hello from Pip!'),
        'map.txt': file('Six worlds, one penguin.'),
        quests: dir(),
        snacks: dir({ 'fish.txt': file('3 fish') }),
      }),
    }),
  })
}

function ghostState(): ShellState {
  return createShellState({ seedFs: ghostFs() })
}

/** The prompt of the title screen's terminal, as the real terminal shows it. */
export function ghostPrompt(): string {
  const state = ghostState()
  return `${state.user}@${state.host}:${shortenPath(state.cwd, state.home)}$`
}

/** What the shell engine prints for a line, as lines of text. */
function engineLines(line: string): string[] {
  const result = runCommand(ghostState(), line, { commands: GHOST_COMMANDS })
  return result.stdout.split('\n').filter((text) => text !== '')
}

/** The engine's output for the ghost's command. */
export function ghostOutput(): string[] {
  return engineLines(GHOST_COMMAND)
}

export type GhostFrame = {
  /** How much of the command has been typed so far. */
  typed: string
  /** The command's output, once "Enter" has been pressed. */
  output: string[]
  /** The invitation to type ls is showing. */
  invite: boolean
  /** Nothing more will change. */
  done: boolean
}

/** When the output appears, and when the invitation does (the end). */
export function ghostTimes(command = GHOST_COMMAND): { output: number; end: number } {
  const output = START_DELAY_MS + command.length * LETTER_MS + OUTPUT_DELAY_MS
  return { output, end: output + INVITE_DELAY_MS }
}

/** What the ghost's terminal shows this many milliseconds after it started. */
export function ghostFrame(elapsedMs: number): GhostFrame {
  const times = ghostTimes()
  const elapsed = Number.isFinite(elapsedMs) ? elapsedMs : times.end
  const letters = Math.max(0, Math.min(GHOST_COMMAND.length, Math.floor((elapsed - START_DELAY_MS) / LETTER_MS) + 1))
  const typed = elapsed < START_DELAY_MS ? '' : GHOST_COMMAND.slice(0, letters)
  const entered = elapsed >= times.output
  const done = elapsed >= times.end
  return { typed, output: entered ? ghostOutput() : [], invite: done, done }
}

/** The still result: everything typed and printed. Used under reduced motion. */
export function finalGhostFrame(): GhostFrame {
  return ghostFrame(ghostTimes().end)
}

/** The whole exchange in one sentence, for screen readers (heard once, not letter by letter). */
export function ghostSummary(): string {
  return `A ghost player typed ${GHOST_COMMAND} and the terminal answered ${ghostOutput().join(' ')}. Now it is your turn.`
}

export type VisitorReply =
  /** Nothing typed: say nothing. */
  | { kind: 'empty' }
  /** They ran ls: the engine's output. */
  | { kind: 'listed'; input: string; output: string[] }
  /** Anything else: a gentle nudge, never an error. */
  | { kind: 'nudge'; input: string; nudge: string }

export const NUDGE_CAPITALS = 'So close! Linux tells capital and small letters apart. Try ls in small letters.'
export const NUDGE_EXTRA = 'Nice, you know your way around! Here, just the two letters will do: ls'
export const NUDGE_OTHER = 'Not that one just yet. Type the two letters ls (a small L and a small S), then press Enter.'

/** What the terminal answers when the visitor presses Enter. */
export function visitorReply(raw: string): VisitorReply {
  const input = raw.trim()
  if (input === '') return { kind: 'empty' }
  if (input === INVITED_COMMAND) return { kind: 'listed', input, output: engineLines(INVITED_COMMAND) }
  if (input.toLowerCase() === INVITED_COMMAND) return { kind: 'nudge', input, nudge: NUDGE_CAPITALS }
  if (input.split(/\s+/)[0] === INVITED_COMMAND) return { kind: 'nudge', input, nudge: NUDGE_EXTRA }
  return { kind: 'nudge', input, nudge: NUDGE_OTHER }
}
