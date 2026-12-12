import { writableParent } from '../io'
import { parseOptions, specFrom } from '../options'
import { basename, dirname, resolvePath } from '../path'
import { ERRNO_TEXT, lookup, newDir, touched } from '../perm'
import { isDir, type Command, type OptionDoc, type ShellState } from '../types'

/**
 * The name in mkdir's error, as GNU mkdir (coreutils 9.4) prints it where the
 * terminal uses UTF-8: between the curved quotes ‘ and ’. Most other tools
 * (ls, touch, rm, and mkdir -v itself) print a name between straight quotes.
 * Checked on Ubuntu 24.04 by the checking job.
 */
const curly = (name: string) => `\u2018${name}\u2019`

/** Make one directory (and with -p, its missing parents). Returns an error text, or null. */
function makeOne(state: ShellState, abs: string, shown: string, parents: boolean, said: string[]): string | null {
  const found = lookup(state, abs)
  if (found.node) {
    if (parents && isDir(found.node)) return null
    return `mkdir: cannot create directory ${curly(shown)}: File exists`
  }
  const parent = writableParent(state, abs)
  if (!parent.ok) {
    if (parents && parent.errno === 'ENOENT') {
      const upShown = shown.replace(/\/+$/, '').replace(/\/[^/]*$/, '') || dirname(abs)
      const e = makeOne(state, dirname(abs), upShown, true, said)
      return e ?? makeOne(state, abs, shown, true, said)
    }
    return `mkdir: cannot create directory ${curly(shown)}: ${ERRNO_TEXT[parent.errno]}`
  }
  parent.dir.children[basename(abs)] = newDir(state)
  touched(parent.dir)
  said.push(`mkdir: created directory '${shown}'`)
  return null
}

const MKDIR_OPTIONS: OptionDoc[] = [
  {
    short: 'p',
    long: 'parents',
    text: 'also makes any missing parent directories, and does not complain if the directory is already there',
  },
  { short: 'v', long: 'verbose', text: 'prints a line for each directory it creates' },
]

export const mkdir: Command = {
  name: 'mkdir',
  summary: 'make a directory',
  options: MKDIR_OPTIONS,
  operands: { rest: 'a directory to create', paths: true },
  usage: 'mkdir [-p] NAME...',
  example: { line: 'mkdir treasure', does: 'Makes a new directory called treasure.' },
  description:
    'Creates a new, empty directory for each name you give it. -p also makes any missing parent directories, and does not mind if the directory is already there.',
  run: ({ args, state }) => {
    const opts = parseOptions('mkdir', args, specFrom(MKDIR_OPTIONS))
    if (opts.error) return { stderr: opts.error, code: 1 }
    if (opts.operands.length === 0) {
      return { stderr: "mkdir: missing operand\nTry 'mkdir --help' for more information.", code: 1 }
    }
    const err: string[] = []
    const said: string[] = []
    for (const target of opts.operands) {
      const e = makeOne(state, resolvePath(state.cwd, target, state.home), target, opts.flags.has('p'), said)
      if (e) err.push(e)
    }
    return {
      state,
      stdout: opts.flags.has('v') ? said.join('\n') || undefined : undefined,
      stderr: err.join('\n') || undefined,
      code: err.length > 0 ? 1 : 0,
    }
  },
}
