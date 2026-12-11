// How the terminal box shows the last command: pure, so it is tested without
// a browser. The numbers are pixels measured inside the scrolling box.

/** The space between two rows of the terminal (`gap` in Terminal.module.css). */
const ROW_GAP = 4

export type TerminalBox = {
  /** The height of everything in the box: the scrollback and the input row. */
  scrollHeight: number
  /** The height of the box itself. */
  clientHeight: number
  /** Where the last command line starts, from the top of everything in the box. Null before the first command. */
  commandTop: number | null
  /** The box's padding above its first line. */
  padding: number
}

/**
 * The height the box needs to show the last command, all it printed and the
 * input row under it. Zero before the first command.
 */
export function heightForLastCommand(box: Pick<TerminalBox, 'scrollHeight' | 'commandTop' | 'padding'>): number {
  if (box.commandTop === null) return 0
  return Math.max(0, box.scrollHeight - box.commandTop + box.padding)
}

/**
 * Where to scroll the box after new lines. When the last command and its
 * output fit, the end of the box, as a terminal does. When they do not fit,
 * the command line goes to the top, so its output is read from its first line.
 * Only the gap between two rows is left above it, so no part of the line
 * before it shows.
 */
export function scrollTopFor(box: TerminalBox): number {
  const end = Math.max(0, box.scrollHeight - box.clientHeight)
  if (box.commandTop === null) return end
  if (heightForLastCommand(box) <= box.clientHeight) return end
  return Math.min(end, Math.max(0, box.commandTop - ROW_GAP))
}
