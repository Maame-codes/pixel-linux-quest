import { aproposOutput, hasManual, noManualEntry } from '../manPages'
import { optionLabel, optionText, parseOptions, specFrom } from '../options'
import type { Command, OptionDoc } from '../types'
import { PIP_MANUAL } from './manPip'

const MAN_OPTIONS: OptionDoc[] = [
  {
    short: 'k',
    long: 'apropos',
    text: 'searches the names and one-line descriptions of all manual pages for a word, and lists the pages it finds (the same as the apropos command)',
  },
]

export const man: Command = {
  name: 'man',
  summary: 'read the manual for a command',
  options: MAN_OPTIONS,
  operands: { first: 'the command whose manual page to show' },
  usage: 'man [-k] NAME',
  example: { line: 'man ls', does: 'Opens the manual page for ls.' },
  description:
    'Shows the manual page for a command: what it does and how to use it. With -k, searches the names and one-line descriptions of all the pages for a word. The pages in this terminal are short ones written for it. On a real system they are longer, and they open in a pager: Space shows the next screen, /word searches, n jumps to the next match and q quits.',
  run: ({ args, lookup, commands }) => {
    const opts = parseOptions('man', args, specFrom(MAN_OPTIONS))
    // man-db's own second line names --usage too.
    if (opts.error) return { stderr: opts.error.replace(/^Try .*$/m, "Try 'man --help' or 'man --usage' for more information."), code: 1 }
    // man -k WORD (or --apropos) is the search that apropos does.
    if (opts.flags.has('k')) return aproposOutput(opts.operands, commands())
    const target = opts.operands[0]
    if (!target) {
      // What man-db prints, word for word.
      return { stderr: "What manual page do you want?\nFor example, try 'man man'.", code: 1 }
    }
    // An easter egg: Pip has a manual page too.
    if (target === 'pip') return { stdout: PIP_MANUAL }
    const cmd = lookup(target)
    // A command that lives only inside the shell has no page of its own.
    if (!cmd || !hasManual(cmd)) {
      return { stderr: noManualEntry(target), code: 16 }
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
