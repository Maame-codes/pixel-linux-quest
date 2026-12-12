import type { Command } from '../types'
import { LS_OPTIONS, listing } from './ls'

// GNU coreutils really ships dir: it lists a directory like ls does. It is
// `ls -C -b`, so a name with a space is printed with a backslash before the
// space (trip\ plan), where ls on a terminal prints it in quotes.
export const dir: Command = {
  name: 'dir',
  summary: 'list what is here (a cousin of ls)',
  options: LS_OPTIONS,
  operands: { rest: 'a file or directory to list', paths: true },
  usage: 'dir [path]',
  example: { line: 'dir /etc', does: 'Lists what is in /etc, like ls does.' },
  description: 'Lists a directory, much like ls. It is part of GNU coreutils.',
  run: (ctx) => {
    const out = listing(ctx, 'escape')
    return {
      ...out,
      stderr: out.stderr?.replace(/^ls:/, 'dir:'),
    }
  },
}
