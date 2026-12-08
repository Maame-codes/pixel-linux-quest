import type { Command } from '../types'

export const echo: Command = {
  name: 'echo',
  summary: 'print a line of text',
  // bash's echo has no --help: "echo --help" just prints --help.
  noHelpOption: true,
  operands: { rest: 'text to print. echo prints all its words with one space between them' },
  usage: 'echo [text...]',
  description: 'Writes its arguments back out, separated by spaces.',
  run: ({ args }) => ({ stdout: args.join(' ') }),
}
