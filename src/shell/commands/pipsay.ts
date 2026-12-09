import type { Command } from '../types'

/** The widest line of text inside the bubble, so it fits a phone screen. */
export const BUBBLE_WIDTH = 22

/** Pip, drawn with text characters. The two strokes above lead up to the bubble. */
const PIP = ['    \\', '     \\    _', "        ('v')", '       /(   )\\', '         ^ ^']

const NOTHING_TO_SAY = 'Give me something to say! Try: pipsay hello'

/** Break text into lines of at most `width` characters, cutting a word only when it is longer than a line. */
export function wrapText(text: string, width: number): string[] {
  const lines: string[] = []
  let line = ''
  for (const whole of text.split(/\s+/).filter(Boolean)) {
    let word = whole
    while (word.length > width) {
      if (line !== '') lines.push(line)
      lines.push(word.slice(0, width))
      word = word.slice(width)
      line = ''
    }
    if (line === '') line = word
    else if (line.length + 1 + word.length <= width) line += ` ${word}`
    else {
      lines.push(line)
      line = word
    }
  }
  if (line !== '') lines.push(line)
  return lines
}

/** A speech bubble made of text characters, with Pip under it. */
export function pipSays(text: string): string {
  const lines = wrapText(text, BUBBLE_WIDTH)
  const inner = Math.max(...lines.map((l) => l.length))
  const bubble = [
    ` .${'-'.repeat(inner + 2)}.`,
    ...lines.map((l) => ` | ${l.padEnd(inner)} |`),
    ` '${'-'.repeat(inner + 2)}'`,
  ]
  return [...bubble, ...PIP].join('\n')
}

// pipsay is Pip's own command, an easter egg. It is not a standard Linux command.
export const pipsay: Command = {
  name: 'pipsay',
  summary: "make Pip say something in a speech bubble (Pip's own command, not a standard Linux command)",
  operands: { rest: 'a word for Pip to say' },
  usage: 'pipsay TEXT',
  example: { line: 'pipsay hello', does: 'Draws Pip saying hello in a speech bubble made of text characters.' },
  description:
    "Draws Pip with a speech bubble made of text characters, with TEXT inside it. Long text is wrapped onto several lines. pipsay only exists in Pip's terminal. It is not a standard Linux command.",
  run: ({ args }) => {
    const text = args.join(' ').trim()
    return { stdout: pipSays(text === '' ? NOTHING_TO_SAY : text) }
  },
}
