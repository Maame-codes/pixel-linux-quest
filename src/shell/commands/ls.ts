import { fileBytes, joinPath, listDir } from '../fs'
import { parseOptions, specFrom } from '../options'
import { resolvePath } from '../path'
import { ERRNO_TEXT, lookup, modeString, permits, statNode } from '../perm'
import { isDir, type Command, type OptionDoc, type DirNode, type FsNode, type ShellState } from '../types'

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const SIX_MONTHS_MS = 15_778_476_000

/** ls -l's date: "Nov 20 09:14", or "Nov 20  2025" when older than six months or in the future. */
export function lsDate(mtime: number, now = Date.now()): string {
  const d = new Date(mtime)
  const day = `${MONTHS[d.getMonth()]} ${String(d.getDate()).padStart(2, ' ')}`
  const recent = now - mtime < SIX_MONTHS_MS && mtime <= now + 60_000
  if (recent) return `${day} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
  return `${day}  ${d.getFullYear()}`
}

/** Hard links: 1 for a file; for a directory, 2 plus one per subdirectory. */
function linkCount(node: FsNode): number {
  if (!isDir(node)) return 1
  return 2 + Object.values(node.children).filter(isDir).length
}

function sizeOf(node: FsNode): number {
  return isDir(node) ? 4096 : fileBytes(node.content)
}

/** Disk blocks (1K each) for "total": a 4K block for each directory and non-empty file. */
function blocksOf(node: FsNode): number {
  return sizeOf(node) === 0 ? 0 : 4 * Math.ceil(sizeOf(node) / 4096)
}

type Entry = { name: string; abs: string; node: FsNode }

/** Characters that make GNU ls put a name in quotes when it prints to a terminal. */
const NEEDS_QUOTES = /[\s!"$&'()*;<=>?[\\^`|]/

/**
 * A name as GNU ls prints it on a terminal (its default there is the quoting
 * style "shell-escape"): a name with a space, or another character the shell
 * would read specially, is printed in single quotes, so that it can be copied
 * back into a command. A name with a single quote in it gets double quotes.
 */
export function lsQuoted(name: string): string {
  const special = NEEDS_QUOTES.test(name) || /^[#~]/.test(name) || name === '{' || name === '}' || name === ''
  if (!special) return name
  if (name.includes("'") && !/["$`\\]/.test(name)) return `"${name}"`
  return `'${name.replace(/'/g, "'\\''")}'`
}

/** A name as `dir` (ls -C -b) prints it: a backslash before each space and backslash. */
export function dirEscaped(name: string): string {
  return name.replace(/[\\ ]/g, '\\$&')
}

/** How names are printed: ls quotes them for the shell, dir escapes them with backslashes. */
export type NameStyle = 'shell' | 'escape'

/**
 * The names of one listing, quoted where needed. When any name in the listing
 * is quoted, GNU ls puts one space before each name that is not, so that the
 * names themselves still line up.
 */
function shownNames(names: string[], align: boolean, style: NameStyle): string[] {
  // dir prints like ls -b: a backslash before a space or a backslash, and no quotes.
  if (style === 'escape') return names.map(dirEscaped)
  const quoted = names.map(lsQuoted)
  if (!align || quoted.every((q, i) => q === names[i])) return quoted
  return quoted.map((q, i) => (q === names[i] ? ` ${q}` : q))
}

/** The ls -l lines for some entries, with the columns lined up like GNU ls. */
function longLines(state: ShellState, entries: Entry[], style: NameStyle): string[] {
  const names = shownNames(entries.map((e) => e.name), true, style)
  const rows = entries.map(({ abs, node }, i) => {
    const name = names[i]
    const st = statNode(state, abs, node)
    return {
      mode: modeString(node, st.mode),
      links: String(linkCount(node)),
      owner: st.owner,
      group: st.group,
      size: String(sizeOf(node)),
      date: lsDate(st.mtime),
      name,
    }
  })
  const w = (key: 'links' | 'owner' | 'group' | 'size') => Math.max(0, ...rows.map((r) => r[key].length))
  const [wl, wo, wg, ws] = [w('links'), w('owner'), w('group'), w('size')]
  return rows.map(
    (r) =>
      `${r.mode} ${r.links.padStart(wl)} ${r.owner.padEnd(wo)} ${r.group.padEnd(wg)} ${r.size.padStart(ws)} ${r.date} ${r.name}`,
  )
}

/** ls and dir take the same options. */
export const LS_OPTIONS: OptionDoc[] = [
  { short: 'l', text: 'long listing: shows the permissions, owner, group, size and date of each name' },
  {
    short: 'a',
    long: 'all',
    text: 'also shows hidden names that start with a dot, even . (this folder) and .. (the folder above)',
  },
  {
    short: 'A',
    long: 'almost-all',
    text: 'also shows hidden names that start with a dot, except . (this folder) and .. (the folder above)',
  },
  { short: 'd', long: 'directory', text: 'lists a directory itself, not what is inside it' },
  { short: '1', text: 'lists one name per line' },
]

export const ls: Command = {
  name: 'ls',
  summary: 'list what is here',
  options: LS_OPTIONS,
  operands: { rest: 'a file or directory to list', paths: true },
  usage: 'ls [-l] [-a] [path...]',
  example: { line: 'ls -l /etc', does: 'Lists what is in /etc, with permissions, owner, size and date.' },
  description:
    'Lists the files and directories at the given path, or the current directory. -l shows details: permissions, owner, group, size and date. -a also shows hidden names that start with a dot.',
  run: (ctx) => listing(ctx, 'shell'),
}

/** What ls prints, with names in ls's own style or in dir's. */
export function listing({ args, state }: Parameters<Command['run']>[0], style: NameStyle): ReturnType<Command['run']> {
  {
    const opts = parseOptions('ls', args, specFrom(LS_OPTIONS))
    if (opts.error) return { stderr: opts.error, code: 2 }
    const long = opts.flags.has('l')
    const onePerLine = opts.flags.has('1')
    /** Names without -l: one row, or with -1 one name on each line. */
    const short = (entries: Entry[]) => shownNames(entries.map((e) => e.name), !onePerLine, style).join(onePerLine ? '\n' : '  ')
    const all = opts.flags.has('a')
    const almostAll = opts.flags.has('A')
    const operands = opts.operands.length > 0 ? opts.operands : ['.']

    const err: string[] = []
    let code = 0
    const files: Entry[] = []
    const dirs: Entry[] = []
    for (const op of operands) {
      const abs = resolvePath(state.cwd, op, state.home)
      const found = lookup(state, abs)
      if (found.error) {
        err.push(`ls: cannot access '${op}': ${ERRNO_TEXT[found.error]}`)
        code = 2
        continue
      }
      if (isDir(found.node) && !opts.flags.has('d')) dirs.push({ name: op, abs, node: found.node })
      else files.push({ name: op, abs, node: found.node })
    }

    const blocks: string[] = []
    if (files.length > 0) blocks.push(long ? longLines(state, files, style).join('\n') : short(files))

    const showHeaders = operands.length > 1
    for (const d of dirs) {
      const node = d.node as DirNode
      const header = showHeaders ? `${style === 'escape' ? dirEscaped(d.name) : lsQuoted(d.name)}:` : ''
      if (!permits(state, d.abs, node, 'r')) {
        err.push(`ls: cannot open directory '${d.name}': Permission denied`)
        code = 2
        continue
      }
      const entries: Entry[] = listDir(node)
        .filter((name) => all || almostAll || !name.startsWith('.'))
        .map((name) => ({ name, abs: joinPath(d.abs, name), node: node.children[name] }))
      if (all) {
        const parentAbs = resolvePath(d.abs, '..', state.home)
        const parent = lookup(state, parentAbs).node ?? node
        entries.unshift({ name: '.', abs: d.abs, node }, { name: '..', abs: parentAbs, node: parent })
      }
      let body: string
      if (long) {
        const total = entries.filter((e) => e.name !== '.' && e.name !== '..').reduce((n, e) => n + blocksOf(e.node), 0)
        const dots = all ? 8 : 0
        body = [`total ${total + dots}`, ...longLines(state, entries, style)].join('\n')
      } else body = short(entries)
      blocks.push(header && body ? `${header}\n${body}` : header || body)
    }

    return {
      stdout: blocks.join('\n\n') || undefined,
      stderr: err.join('\n') || undefined,
      code,
    }
  }
}
