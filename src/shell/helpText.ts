// The text "COMMAND --help" prints, laid out like GNU tools do: a usage
// line, one line saying what the command does, then its options. Only what
// the command documents is listed, and a command reads its options from the
// same list (specFrom in options.ts), so help never shows an option this
// terminal does not support.

import { optionLabel, optionText } from './options'
import type { Command } from './types'

/** "list what is here" as a sentence: "List what is here." */
export function summarySentence(cmd: Command): string {
  const text = cmd.summary.trim()
  const sentence = text.charAt(0).toUpperCase() + text.slice(1)
  return /[.!?]$/.test(sentence) ? sentence : `${sentence}.`
}

const row = (label: string, text: string) => `  ${label.padEnd(22)} ${label.length >= 22 ? ' ' : ''}${text}`

/** The help text of a command: usage, what it does, and the options it supports. */
export function helpText(cmd: Command): string {
  const lines = [`Usage: ${cmd.usage ?? cmd.name}`, summarySentence(cmd)]
  const options = (cmd.options ?? []).map((o) => row(optionLabel(o), optionText(o)))
  // bash's echo prints the words --help instead of showing help.
  if (!cmd.noHelpOption) options.push(row('    --help', 'show this help and stop'))
  if (options.length > 0) lines.push('', 'Options:', ...options)
  if (cmd.expression?.length) {
    lines.push('', 'Tests:')
    for (const e of cmd.expression) lines.push(row(`${e.word}${e.value ? ` ${e.value}` : ''}`, optionText(e)))
  }
  return lines.join('\n')
}
