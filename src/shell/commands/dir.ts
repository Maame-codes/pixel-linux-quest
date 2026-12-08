import type { Command } from '../types'
import { LS_OPTIONS, ls } from './ls'

// GNU coreutils really ships dir: it lists a directory like ls does.
export const dir: Command = {
  name: 'dir',
  summary: 'list what is here (a cousin of ls)',
  options: LS_OPTIONS,
  operands: { rest: 'a file or directory to list', paths: true },
  usage: 'dir [path]',
  example: { line: 'dir /etc', does: 'Lists what is in /etc, like ls does.' },
  description: 'Lists a directory, much like ls. It is part of GNU coreutils.',
  run: (ctx) => {
    const out = ls.run(ctx)
    return {
      ...out,
      stderr: out.stderr?.replace(/^ls:/, 'dir:'),
    }
  },
}
