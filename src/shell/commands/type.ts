import type { Command } from '../types'

/** Commands that are built into bash itself rather than separate programs. */
export const BUILTINS = ['cd', 'echo', 'help', 'history', 'pwd', 'type']

export const typeCmd: Command = {
  name: 'type',
  summary: 'say what kind of command a name is',
  operands: { rest: 'a command name to look up' },
  usage: 'type NAME...',
  example: { line: 'type cd', does: 'Says whether cd is built into the shell or a program file.' },
  description:
    'Tells you whether a name is a command built into the shell or a program file, and where that program lives.',
  run: ({ args, lookup }) => {
    const out: string[] = []
    const err: string[] = []
    for (const name of args) {
      if (BUILTINS.includes(name)) out.push(`${name} is a shell builtin`)
      // Pip's own helper: a real Linux system has no explain command.
      else if (name === 'explain') out.push("explain is a helper in Pip's terminal (real Linux has no explain command)")
      else if (name === 'pipsay') out.push("pipsay is Pip's own command (not a standard Linux command)")
      else if (lookup(name)) out.push(`${name} is /usr/bin/${name}`)
      else err.push(`bash: type: ${name}: not found`)
    }
    return {
      stdout: out.join('\n') || undefined,
      stderr: err.join('\n') || undefined,
      code: err.length > 0 ? 1 : 0,
    }
  },
}
