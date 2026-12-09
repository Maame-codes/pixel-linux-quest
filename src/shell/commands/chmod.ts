import { joinPath, joinShown, listDir } from '../fs'
import { tryHelp } from '../options'
import { resolvePath } from '../path'
import { ERRNO_TEXT, UMASK, isRoot, lookup, permString, statNode } from '../perm'
import { isDir, type Command, type FsNode, type OptionDoc, type ShellState } from '../types'

const WHO_BITS = { u: 0o4700, g: 0o2070, o: 0o1007 } as const

/**
 * Work out a new mode from a numeric mode (644, 0755) or a symbolic one
 * (u+x, go-r, a=r, u=rw,go=). Returns null if the mode is not valid.
 */
export function applyMode(spec: string, current: number, isDirectory: boolean): number | null {
  if (/^[0-7]+$/.test(spec)) {
    if (spec.length > 4) return null
    return parseInt(spec, 8)
  }
  let mode = current
  for (const clause of spec.split(',')) {
    const m = /^([ugoa]*)((?:[-+=][rwxXstugo]*)+)$/.exec(clause)
    if (!m) return null
    const whoText = m[1]
    let who = 0
    for (const w of whoText.includes('a') ? 'ugo' : whoText) who |= WHO_BITS[w as 'u' | 'g' | 'o']
    // No u, g, o or a: like "a", but the bits in the umask are left alone.
    const masked = whoText === ''
    if (masked) who = 0o7777
    for (const action of m[2].match(/[-+=][rwxXstugo]*/g) ?? []) {
      const op = action[0]
      const perms = action.slice(1)
      let bits = 0
      for (const p of perms) {
        if (p === 'r') bits |= 0o444
        else if (p === 'w') bits |= 0o222
        else if (p === 'x') bits |= 0o111
        else if (p === 'X') bits |= isDirectory || (current & 0o111) !== 0 ? 0o111 : 0
        else if (p === 's') bits |= 0o6000
        else if (p === 't') bits |= 0o1000
        else {
          // Copy another class's bits: g=u gives the group what the owner has.
          const shift = p === 'u' ? 6 : p === 'g' ? 3 : 0
          const t = (mode >> shift) & 7
          bits |= t * 0o111
        }
      }
      let affect = bits & who
      if (masked) affect &= ~UMASK
      if (op === '+') mode |= affect
      else if (op === '-') mode &= ~affect
      else {
        // "=": clear this class's permission bits, then set the given ones.
        const clear = masked ? 0o777 & ~UMASK : who & 0o777
        mode = (mode & ~clear) | affect
      }
    }
  }
  return mode
}

const octal = (mode: number) => mode.toString(8).padStart(4, '0')

const CHMOD_OPTIONS: OptionDoc[] = [
  { short: 'R', long: 'recursive', text: 'changes a directory and everything inside it' },
  { short: 'v', long: 'verbose', text: 'prints a line for each file, saying what it did' },
]

/**
 * Which words are chmod's options: -R, -v, both bunched (-Rv), their long
 * names and "--". Any other word starting with - is a mode, like -x, as in GNU chmod.
 */
export function chmodOptionWord(word: string): boolean {
  return /^-[Rv]+$/.test(word) || word === '--recursive' || word === '--verbose' || word === '--'
}

const PERM_NAMES: Record<string, string> = { r: 'read', w: 'write', x: 'execute' }

function listPerms(perms: string): string {
  const names = [...perms].map((p) => PERM_NAMES[p])
  if (names.length === 0) return 'nothing'
  return names.length === 1 ? names[0] : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`
}

/** One digit of a number mode: "can read and write", or "has no permissions" for 0. */
function digitPerms(d: number): string {
  const perms = `${d & 4 ? 'r' : ''}${d & 2 ? 'w' : ''}${d & 1 ? 'x' : ''}`
  return perms === '' ? 'has no permissions' : `can ${listPerms(perms)}`
}

const WHO_NAMES: Record<string, string> = { u: 'the owner', g: 'the group', o: 'everyone else' }

/**
 * A mode in plain English, or null when Pip cannot explain it (special bits
 * like setuid or the sticky bit, X, copying another class, several actions in one).
 */
export function describeMode(spec: string): string | null {
  if (/^[0-7]{1,4}$/.test(spec)) {
    const digits = spec.padStart(4, '0')
    if (digits[0] !== '0') return null
    const [u, g, o] = [...digits.slice(1)].map(Number)
    return `${digits.slice(1)} means: the owner ${digitPerms(u)}, the group ${digitPerms(g)}, everyone else ${digitPerms(o)} (4 = read, 2 = write, 1 = execute, added up)`
  }
  const clauses: string[] = []
  for (const clause of spec.split(',')) {
    const m = /^([ugoa]*)([-+=])([rwx]*)$/.exec(clause)
    if (!m) return null
    const [, whoText, op, perms] = m
    const letters = whoText.includes('a') ? 'ugo' : whoText
    const who =
      whoText === '' || letters.length === 3
        ? 'everyone'
        : [...new Set(letters)].map((w) => WHO_NAMES[w]).join(' and ')
    const what = listPerms([...new Set(perms)].join(''))
    let text: string
    if (op === '=') text = perms === '' ? `takes every permission away from ${who}` : `gives ${who} exactly ${what} permission, and no more`
    else if (perms === '') text = `changes nothing for ${who}`
    else text = op === '+' ? `gives ${who} ${what} permission` : `takes ${what} permission away from ${who}`
    if (whoText === '') text += ' (with no u, g, o or a in front, it leaves alone any permission your umask blocks)'
    clauses.push(`${clause}: ${text}`)
  }
  return clauses.join('; ')
}

export const chmod: Command = {
  name: 'chmod',
  summary: 'change who may read, write or run a file',
  options: CHMOD_OPTIONS,
  optionWord: chmodOptionWord,
  operands: { first: 'the new permissions, called the MODE', rest: 'a file or directory to change', paths: true },
  explainFirst: describeMode,
  usage: 'chmod MODE FILE...',
  example: { line: 'chmod u+x script.sh', does: 'Lets the owner of script.sh run it.' },
  description:
    'Changes the permissions of files and directories. MODE can be three digits, like 600 or 755 (owner, group, others; 4 = read, 2 = write, 1 = execute, added up), or letters like u+x, go-r or a+r (who: u owner, g group, o others, a all; + adds, - removes). Only the owner (or root) may change them.',
  run: ({ args, state }) => {
    let recursive = false
    let verbose = false
    let spec: string | null = null
    const files: string[] = []
    let done = false
    for (const a of args) {
      if (!done && a === '--') done = true
      else if (!done && chmodOptionWord(a)) {
        if (a === '--recursive' || (!a.startsWith('--') && a.includes('R'))) recursive = true
        if (a === '--verbose' || (!a.startsWith('--') && a.includes('v'))) verbose = true
      } else if (spec === null) spec = a
      else files.push(a)
    }
    if (spec === null) return { stderr: `chmod: missing operand\n${tryHelp('chmod')}`, code: 1 }
    if (applyMode(spec, 0o644, false) === null) {
      return { stderr: `chmod: invalid mode: ‘${spec}’\n${tryHelp('chmod')}`, code: 1 }
    }
    if (files.length === 0) return { stderr: `chmod: missing operand after ‘${spec}’\n${tryHelp('chmod')}`, code: 1 }

    const err: string[] = []
    const said: string[] = []
    const change = (s: ShellState, abs: string, shown: string, node: FsNode) => {
      const st = statNode(s, abs, node)
      if (st.owner !== s.user && !isRoot(s)) {
        err.push(`chmod: changing permissions of '${shown}': Operation not permitted`)
        return
      }
      const next = applyMode(spec, st.mode, isDir(node)) ?? st.mode
      node.mode = next
      if (verbose) {
        said.push(
          next === st.mode
            ? `mode of '${shown}' retained as ${octal(next)} (${permString(next)})`
            : `mode of '${shown}' changed from ${octal(st.mode)} (${permString(st.mode)}) to ${octal(next)} (${permString(next)})`,
        )
      }
      if (recursive && isDir(node)) {
        for (const name of listDir(node)) change(s, joinPath(abs, name), joinShown(shown, name), node.children[name])
      }
    }

    for (const shown of files) {
      const abs = resolvePath(state.cwd, shown, state.home)
      const found = lookup(state, abs)
      if (found.error) {
        err.push(`chmod: cannot access '${shown}': ${ERRNO_TEXT[found.error]}`)
        continue
      }
      // Changing permissions does not change the contents, so ls -l keeps the old time.
      change(state, abs, shown, found.node)
    }
    return {
      state,
      stdout: said.join('\n') || undefined,
      stderr: err.join('\n') || undefined,
      code: err.length > 0 ? 1 : 0,
    }
  },
}
