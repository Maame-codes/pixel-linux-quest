import { aproposOutput } from '../manPages'
import type { Command } from '../types'

export const apropos: Command = {
  name: 'apropos',
  summary: 'search the manual page names and descriptions',
  operands: { rest: 'a word to look for in the names and one-line descriptions of the manual pages' },
  usage: 'apropos WORD...',
  example: { line: 'apropos copy', does: 'Lists the manual pages whose name or one-line description has the word copy.' },
  description:
    'Searches the names and one-line descriptions of all manual pages for a word, and prints one line for each page it finds. It is the same search as man -k. Use it when you know what you want to do but not what the command is called.',
  run: ({ args, commands }) => aproposOutput(args, commands()),
}
