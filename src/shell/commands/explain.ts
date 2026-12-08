import { explainLine, type LineExplanation, type PartKind } from '../explainLine'
import { tryHelp } from '../options'
import type { Command } from '../types'

const KIND_LABEL: Record<PartKind, string> = {
  command: 'command',
  sudo: 'sudo',
  option: 'option',
  argument: 'argument',
  end: 'end of options',
  operator: 'shell operator',
  unknown: 'unknown',
}

const INDENT = '    '

/** An explanation as the terminal prints it: each part on its own line, what it does underneath. */
export function formatExplanation(result: LineExplanation): string {
  if (!result.ok) return `${result.error}\n${INDENT}${result.explanation}`
  const lines: string[] = []
  for (const part of result.parts) {
    lines.push(`${part.text}  (${KIND_LABEL[part.kind]})`, `${INDENT}${part.explanation}`)
    for (const note of part.notes) lines.push(`${INDENT}${note}`)
  }
  return lines.join('\n')
}

/** The command line after the word explain, exactly as typed (quotes, * and | included). */
export function lineToExplain(raw: string): string {
  return raw.trim().replace(/^(?:sudo\s+)*explain(?:\s+|$)/, '')
}

// explain is Pip's own helper. Real Linux has no explain command.
export const explain: Command = {
  name: 'explain',
  summary: "explain a command line, part by part (Pip's helper, not a real Linux command)",
  operands: { rest: 'part of the command line to explain' },
  usage: 'explain COMMAND [WORD]...',
  example: { line: 'explain ls -la', does: 'Says what ls, -l and -a each do, without running anything.' },
  description:
    "Splits a command line into its parts (the command, each option, each argument) and says what each one does. Nothing is run. explain is a helper that only exists in Pip's terminal. A real Linux system has no explain command: there, read man pages and --help.",
  run: ({ raw }) => {
    const line = lineToExplain(raw)
    if (line === '') return { stderr: `explain: missing command to explain\n${tryHelp('explain')}`, code: 1 }
    return { stdout: formatExplanation(explainLine(line)) }
  },
}
