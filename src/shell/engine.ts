import { lookupCommand, registry } from './commands'
import { secretOutput } from './commands/secrets'
import { analyzeDanger } from './danger'
import { helpText } from './helpText'
import { parseWords } from './parse'
import { fillMeta } from './perm'
import {
  dir,
  file,
  type CommandResult,
  type DirNode,
  type ShellEvent,
  type ShellState,
} from './types'

/** Commands that always work, even when a level has not unlocked them. */
const ALWAYS_AVAILABLE = ['help', 'clear', 'type', 'explain', 'pipsay']

/** Every command the learner can run with these unlocked (plus the always-on ones). */
export function availableCommands(unlocked: readonly string[]): string[] {
  return [...new Set([...ALWAYS_AVAILABLE, ...unlocked])].sort()
}

/** Friendly Pip messages for powerful commands that unlock later. */
const EASTER_EGGS: Record<string, string> = {
  sudo: 'sudo? Root powers unlock in World 6, Script Castle. Hang tight!',
  rm: "Whoa, rm deletes files for good. You'll unlock it safely in World 3, File Forest.",
  chmod: 'Permissions magic (chmod) is waiting for you in World 3, File Forest.',
}

const SANDBOX_ONLY =
  'Whoa, that would wreck a real computer! Save it for the Break It sandbox, where nothing real can break.'

export type RunOptions = {
  /** Command names unlocked for this level. */
  commands: string[]
  /**
   * The Break It sandbox: dangerous commands really run and report an event.
   * Elsewhere they are stopped with a friendly message.
   */
  sandbox?: boolean
}

const DEFAULT_HOME = '/home/pip'

function defaultFs(): DirNode {
  return dir({
    home: dir({
      pip: dir({
        'readme.txt': file('Welcome to Pip’s pocket terminal.\nType help to get started.'),
      }),
    }),
  })
}

export type CreateStateOptions = {
  seedFs?: DirNode
  cwd?: string
  home?: string
  user?: string
  host?: string
  env?: Record<string, string>
}

export function createShellState(opts: CreateStateOptions = {}): ShellState {
  const home = opts.home ?? DEFAULT_HOME
  const cwd = opts.cwd ?? home
  const user = opts.user ?? 'pip'
  const host = opts.host ?? 'island'
  // Seed files are shared level data, so work on a copy. Anything a seed
  // did not give an owner, mode or time gets the usual ones.
  const fs = structuredClone(opts.seedFs ?? defaultFs())
  const seedTime = Math.floor((Date.now() - 2 * 24 * 60 * 60 * 1000) / 60000) * 60000
  fillMeta(fs, home, seedTime)
  return {
    fs,
    cwd,
    home,
    user,
    host,
    env: {
      HOME: home,
      USER: user,
      SHELL: '/bin/bash',
      PATH: '/usr/local/bin:/usr/bin:/bin',
      PWD: cwd,
      ...opts.env,
    },
    history: [],
  }
}

function result(input: string, state: ShellState, partial: Partial<CommandResult> = {}): CommandResult {
  return {
    input,
    stdout: partial.stdout ?? '',
    stderr: partial.stderr ?? '',
    code: partial.code ?? 0,
    clear: partial.clear ?? false,
    event: partial.event ?? null,
    state,
  }
}

/**
 * A command the shell cannot find. bash reports it under its own name and
 * exits with 127: "bash: apt: command not found". Under sudo it is sudo that
 * looks for the program and fails, so the line starts "sudo: " and the exit
 * status is 1 (sudo(8), "Exit value").
 */
function notFound(name: string, underSudo: boolean): Partial<CommandResult> {
  return underSudo
    ? { stderr: `sudo: ${name}: command not found`, code: 1 }
    : { stderr: `bash: ${name}: command not found`, code: 127 }
}

/**
 * Run one command line against the state. Returns a fresh state (the input
 * state is never mutated) plus stdout/stderr for the terminal UI.
 */
export function runCommand(state: ShellState, input: string, options: RunOptions): CommandResult {
  const line = input.trim()
  const next = structuredClone(state) as ShellState
  if (line !== '') next.history = [...state.history, line]

  if (line === '') {
    return result(input, next)
  }

  // explain only talks about the rest of the line, as typed: nothing in it runs,
  // so quotes, * patterns, pipes and dangerous commands are all safe to ask about.
  const toExplain = /^explain(?:\s+(.*))?$/s.exec(line)
  if (toExplain) {
    if (toExplain[1]?.trim() === '--help') return result(input, next, { stdout: helpText(registry.explain) })
    const out = registry.explain.run({ args: [], raw: line, state: next, unlocked: options.commands, lookup: lookupCommand, commands: () => Object.values(registry) })
    return result(input, next, { stdout: out.stdout, stderr: out.stderr, code: out.code })
  }

  const danger = analyzeDanger(line, state)
  let event: ShellEvent | null = null
  if (danger?.kind === 'fork-bomb') {
    if (!options.sandbox) return result(input, next, { stdout: SANDBOX_ONLY })
    return result(input, next, { event: 'frozen' })
  }

  const parsed = parseWords(line, state)
  if (!parsed.ok) return result(input, next, { stderr: parsed.error, code: 2 })
  const words = parsed.words
  if (words.length === 0) return result(input, next)

  const unlocked = options.commands
  const isUnlocked = (name: string) => ALWAYS_AVAILABLE.includes(name) || unlocked.includes(name)

  // "sudo COMMAND" runs COMMAND (a real system would ask for a password first).
  let start = 0
  // "sudo --help" is sudo's own help, not a command called --help.
  while (words[start] === 'sudo' && start + 1 < words.length && words[start + 1] !== '--help' && isUnlocked('sudo')) start++
  const name = words[start]
  const args = words.slice(start + 1)

  // Easter eggs that work everywhere: the two secret commands, and Pip's own
  // manual page, even in a level that has not unlocked man yet.
  const secret = secretOutput(name)
  if (secret !== null) return result(input, next, { stdout: secret })
  const manPip = name === 'man' && args.length === 1 && args[0] === 'pip'

  if (!isUnlocked(name) && !manPip) {
    if (name in EASTER_EGGS) {
      return result(input, next, { stdout: EASTER_EGGS[name] })
    }
    return result(input, next, notFound(name, start > 0))
  }

  if (danger?.kind === 'wipe') {
    if (!options.sandbox) return result(input, next, { stdout: SANDBOX_ONLY })
    // With sudo, rm runs as root and nothing is protected. Without it, the
    // permissions keep the system files safe and only pip's own files go.
    if (danger.sudo && isUnlocked('sudo')) event = 'destroyed'
    else if (danger.coversHome) event = 'home-wiped'
  }

  const cmd = registry[name]
  if (!cmd) {
    return result(input, next, notFound(name, start > 0))
  }

  if (args[0] === '--help' && !cmd.noHelpOption) {
    return result(input, next, { stdout: helpText(cmd) })
  }

  // Under sudo the command runs as root, then the shell is pip's again.
  const asRoot = start > 0
  if (asRoot) next.user = 'root'
  const out = cmd.run({
    args,
    raw: line,
    state: next,
    unlocked,
    lookup: lookupCommand,
    commands: () => Object.values(registry),
  })

  const finalState = out.state ?? next
  if (asRoot) finalState.user = state.user
  if (out.clear) finalState.history = next.history
  return result(input, finalState, {
    stdout: out.stdout,
    stderr: out.stderr,
    code: out.code,
    clear: out.clear,
    event,
  })
}
