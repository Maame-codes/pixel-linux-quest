import { optionLabel, optionText } from '../options'
import type { Command } from '../types'
import { PIP_MANUAL } from './manPip'

export const man: Command = {
  name: 'man',
  summary: 'read the manual for a command',
  operands: { first: 'the command whose manual page to show' },
  usage: 'man COMMAND',
  example: { line: 'man ls', does: 'Opens the manual page for ls.' },
  description: 'Shows the manual page for a command: what it does and how to use it.',
  run: ({ args, lookup }) => {
    const target = args[0]
    if (!target) {
      return { stderr: 'What manual page do you want? For example, try: man ls', code: 1 }
    }
    // An easter egg: Pip has a manual page too.
    if (target === 'pip') return { stdout: PIP_MANUAL }
    const cmd = lookup(target)
    if (!cmd) {
      return { stderr: `No manual entry for ${target}`, code: 16 }
    }
    const parts = [
      `NAME`,
      `  ${cmd.name} - ${cmd.summary}`,
      ``,
      `SYNOPSIS`,
      `  ${cmd.usage ?? cmd.name}`,
    ]
    if (cmd.description) {
      parts.push(``, `DESCRIPTION`, `  ${cmd.description}`)
    }
    if (cmd.options?.length) {
      parts.push(``, `OPTIONS`)
      for (const o of cmd.options) parts.push(`  ${optionLabel(o)}`, `      ${optionText(o)}`)
    }
    if (cmd.expression?.length) {
      parts.push(``, `TESTS`)
      for (const e of cmd.expression) parts.push(`  ${e.word}${e.value ? ` ${e.value}` : ''}`, `      ${optionText(e)}`)
    }
    return { stdout: parts.join('\n') }
  },
}
