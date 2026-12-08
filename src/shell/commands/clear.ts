import type { Command } from '../types'

export const clear: Command = {
  name: 'clear',
  summary: 'clear the terminal screen',
  usage: 'clear',
  example: { line: 'clear', does: 'Wipes the screen. Your files and your history stay.' },
  description: 'Wipes the visible scrollback. Your files and location are unchanged.',
  run: () => ({ clear: true }),
}
