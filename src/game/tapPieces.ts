// Tap to build: on a touch screen, a row of pieces under the terminal that
// put text into the command line, so a phone keyboard (where - and / are two
// taps away) is not needed for every character. Pure: this file only works
// out which pieces to offer and what a tap does to the line.

import { availableCommands, getDir, listDir, registry, resolvePath, type ShellState } from '../shell'
import { escapeName } from '../shell/complete'

export type PieceKind = 'command' | 'option' | 'place' | 'folder' | 'file'

export type Piece = {
  /** The text a tap inserts, and what the button shows. */
  text: string
  kind: PieceKind
  /** What a screen reader says for the button. It starts with the text on the button. */
  label: string
}

export type PieceGroup = {
  /** Short heading over the group. */
  title: string
  pieces: Piece[]
}

/** The most options and names offered at once, so the row stays a few lines tall. */
export const MAX_OPTIONS = 8
export const MAX_NAMES = 12

const PLACES: Piece[] = [
  { text: '..', kind: 'place', label: '.. the folder above' },
  { text: '~', kind: 'place', label: '~ your home folder' },
  { text: '/', kind: 'place', label: '/ the root folder' },
]

/** The word being typed: everything after the last space. Empty when the line ends in a space. */
function currentWord(input: string): string {
  return input.slice(input.search(/\S*$/))
}

/** The finished words before the one being typed, without any sudo in front. */
function finishedWords(input: string): string[] {
  const before = input.slice(0, input.length - currentWord(input).length)
  const words = before.split(/\s+/).filter(Boolean)
  while (words[0] === 'sudo') words.shift()
  return words
}

function commandPieces(commands: readonly string[], typed: string): Piece[] {
  const all = availableCommands(commands)
  const fitting = all.filter((name) => name.startsWith(typed))
  return (typed !== '' && fitting.length > 0 ? fitting : all).map((name) => ({
    text: name,
    kind: 'command',
    label: `${name}, command`,
  }))
}

function optionPieces(command: string): Piece[] {
  const doc = Object.hasOwn(registry, command) ? registry[command] : undefined
  if (!doc) return []
  const pieces: Piece[] = []
  for (const option of doc.options ?? []) {
    const text = option.short ? `-${option.short}` : option.long ? `--${option.long}` : null
    if (!text) continue
    const what = typeof option.text === 'string' ? `: ${option.text}` : ''
    pieces.push({ text, kind: 'option', label: `${text}, option${what}` })
  }
  for (const word of doc.expression ?? []) {
    pieces.push({ text: word.word, kind: 'option', label: `${word.word}, option` })
  }
  return pieces.slice(0, MAX_OPTIONS)
}

/** Files and folders (folders first, hidden names left out) in the folder the typed word points into. */
function namePieces(state: ShellState, word: string): Piece[] {
  const inside = word.endsWith('/') ? resolvePath(state.cwd, word, state.home) : state.cwd
  const folder = getDir(state.fs, inside)
  if (!folder) return []
  const names = listDir(folder).filter((name) => !name.startsWith('.'))
  const isFolder = (name: string) => folder.children[name].kind === 'dir'
  const sorted = [...names.filter(isFolder), ...names.filter((name) => !isFolder(name))]
  return sorted.slice(0, MAX_NAMES).map((name) =>
    isFolder(name)
      ? { text: `${escapeName(name, null)}/`, kind: 'folder', label: `${escapeName(name, null)}/, folder` }
      : { text: escapeName(name, null), kind: 'file', label: `${escapeName(name, null)}, file` },
  )
}

/**
 * The pieces to offer for the line as it stands. At the start of a line (or
 * after sudo): the commands unlocked here. After a command: its options, the
 * names in the current folder, and the short ways to say "up", "home" and
 * "root". After a path that ends in a slash: the names inside that folder.
 */
export function tapPieces(input: string, state: ShellState, commands: readonly string[]): PieceGroup[] {
  const word = currentWord(input)
  const words = finishedWords(input)
  if (words.length === 0) return [{ title: 'Commands', pieces: commandPieces(commands, word) }]

  const groups: PieceGroup[] = []
  const names = namePieces(state, word)
  if (word.endsWith('/')) {
    // In the middle of a path: only what can come next in it.
    if (names.length > 0) groups.push({ title: `IN ${word}`, pieces: names })
    return groups
  }
  const options = optionPieces(words[0])
  if (options.length > 0) groups.push({ title: 'Options', pieces: options })
  if (names.length > 0) groups.push({ title: 'Here', pieces: names })
  groups.push({ title: 'Places', pieces: PLACES })
  return groups
}

/**
 * The line after a tap on a piece.
 * - A piece that finishes the word being typed replaces it ("mk" + mkdir).
 * - After a path ending in a slash, a name carries the path on (docs/ + guide.txt).
 * - Otherwise the piece is added as a new word.
 * A space follows, ready for the next word, except after a folder or a slash,
 * so the path can go on.
 */
export function insertPiece(input: string, piece: Piece): string {
  const word = currentWord(input)
  const before = input.slice(0, input.length - word.length)
  const inPath = word.endsWith('/') && (piece.kind === 'folder' || piece.kind === 'file')
  let line: string
  if (inPath) line = input + piece.text
  else if (word !== '' && piece.text.startsWith(word)) line = before + piece.text
  else if (word !== '') line = `${input} ${piece.text}`
  else line = input + piece.text
  return piece.text.endsWith('/') ? line : `${line} `
}

/** The line without its last word (and the spaces around it gone), for the delete key of the row. */
export function deleteWord(input: string): string {
  const trimmed = input.replace(/\s+$/, '')
  const kept = trimmed.slice(0, trimmed.length - currentWord(trimmed).length)
  return kept
}

// ---- The on/off choice ------------------------------------------------------

const KEY = 'plq.tapPieces'

/** Whether the row is shown on touch screens. On unless the player turned it off. */
export function loadTapPieces(): boolean {
  try {
    return localStorage.getItem(KEY) !== 'off'
  } catch {
    return true
  }
}

export function saveTapPieces(on: boolean): void {
  try {
    localStorage.setItem(KEY, on ? 'on' : 'off')
  } catch {
    // Storage may be blocked (private mode). The choice lasts for this page only.
  }
}
