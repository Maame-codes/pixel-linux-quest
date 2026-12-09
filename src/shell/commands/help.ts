import { helpText } from '../helpText'
import type { Command } from '../types'
import { BUILTINS } from './type'

export const help: Command = {
  name: 'help',
  summary: 'list the commands you can use',
  usage: 'help [NAME]',
  operands: { first: 'a command built into the shell, like cd or echo, to show its help text' },
  example: { line: 'help', does: 'Lists the commands you can use right now.' },
  description:
    'Shows every command unlocked in this level, with a one-line description. With a NAME, shows the help text of a command that is built into the shell, such as cd or echo, as bash does.',
  run: ({ args, unlocked, lookup }) => {
    const topic = args[0]
    if (topic !== undefined) {
      // As in bash, help NAME only knows the shell's own commands. Programs like ls have --help and man.
      const cmd = BUILTINS.includes(topic) ? lookup(topic) : undefined
      if (cmd) return { stdout: helpText(cmd) }
      return {
        stderr: `bash: help: no help topics match \`${topic}'.  Try \`help help' or \`man -k ${topic}' or \`info ${topic}'.`,
        code: 1,
      }
    }
    const names = Array.from(new Set([...unlocked, 'help', 'clear', 'explain', 'pipsay'])).sort((a, b) =>
      a.localeCompare(b),
    )
    const lines = names.map((name) => {
      const cmd = lookup(name)
      const summary = cmd ? cmd.summary : ''
      return '  ' + name.padEnd(9) + summary
    })
    return {
      stdout:
        'Commands you can use:\n' +
        lines.join('\n') +
        "\n\nTry 'man NAME' or 'NAME --help' for more on any command." +
        "\nPut explain in front of a command line and Pip says what each part does.",
    }
  },
}
