import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react'

import type { TerminalLine, TerminalTone } from '../game/useShellSession'
import { heightForLastCommand, scrollTopFor } from '../game/terminalView'
import { deleteWord, insertPiece, type Piece, type PieceGroup } from '../game/tapPieces'
import type { Completion } from '../shell'
import styles from './Terminal.module.css'

type TerminalProps = {
  lines: TerminalLine[]
  /** Prompt label for the live input row, e.g. "pip@island:~$". */
  prompt: string
  /** Title shown in the window bar, e.g. "pip@island: ~". */
  title: string
  /** Past command lines, oldest first, for up/down recall. */
  history: string[]
  onSubmit: (input: string) => void
  disabled?: boolean
  /** Sandbox collapse: the text tumbles off the screen. */
  collapsing?: boolean
  /** Tab completion for the text before the cursor. */
  onComplete?: (before: string) => Completion
  /** Add lines to the scrollback (Ctrl+C, the list of Tab matches). */
  onPrint?: (texts: string[], tone: TerminalTone) => void
  /** Ctrl+L. */
  onClearScreen?: () => void
  /**
   * Tap to build: the pieces to offer under the input for the line as it
   * stands. The row only shows on touch screens. Left out, there is no row.
   */
  pieces?: (input: string) => PieceGroup[]
  /** A small terminal that fills the height it is given (the embed page). */
  compact?: boolean
}

const toneClass: Record<TerminalLine['tone'], string> = {
  in: '',
  out: styles.out,
  err: styles.err,
  info: styles.info,
}

export function Terminal({
  lines,
  prompt,
  title,
  history,
  onSubmit,
  disabled,
  collapsing = false,
  onComplete,
  onPrint,
  onClearScreen,
  pieces,
  compact = false,
}: TerminalProps) {
  const [input, setInput] = useState('')
  // null = editing a fresh line; otherwise an index into history.
  const [histPos, setHistPos] = useState<number | null>(null)
  const scrollRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  // The tallest "last command and its output" seen so far, in pixels.
  const tallest = useRef(0)
  // The line as it was after a Tab that found several matches: one more Tab lists them.
  const listOnNextTab = useRef<string | null>(null)
  // Where to put the caret after a completion changes the line.
  const caretRef = useRef<number | null>(null)

  useEffect(() => {
    const el = inputRef.current
    if (el && caretRef.current !== null) {
      el.setSelectionRange(caretRef.current, caretRef.current)
      caretRef.current = null
    }
  }, [input])

  // After new lines: let the box grow to hold the last command and all it
  // printed (the style sheet caps that at the height of the screen), then
  // scroll. The box only grows during a visit, so the page does not jump back.
  useLayoutEffect(() => {
    const el = scrollRef.current
    if (!el) return
    const commands = el.querySelectorAll<HTMLElement>('[data-tone="in"]')
    const command = commands.length > 0 ? commands[commands.length - 1] : null
    const padding = parseFloat(getComputedStyle(el).paddingTop) || 0
    const commandTop = command
      ? command.getBoundingClientRect().top - el.getBoundingClientRect().top - el.clientTop + el.scrollTop
      : null
    const needed = heightForLastCommand({ scrollHeight: el.scrollHeight, commandTop, padding })
    if (needed > tallest.current) {
      tallest.current = needed
      // The border is part of the box's height (border-box).
      el.style.setProperty('--last-command', `${Math.ceil(needed + el.offsetHeight - el.clientHeight)}px`)
    }
    el.scrollTop = scrollTopFor({ scrollHeight: el.scrollHeight, clientHeight: el.clientHeight, commandTop, padding })
  }, [lines])

  function run() {
    const value = input
    if (value.trim() === '') {
      setInput('')
      return
    }
    onSubmit(value)
    setInput('')
    setHistPos(null)
  }

  /** Tab: finish the word when one thing fits; a second Tab lists them when several do. */
  function tab() {
    if (!onComplete) return
    const cursor = inputRef.current?.selectionStart ?? input.length
    const before = input.slice(0, cursor)
    const after = input.slice(cursor)
    const { insert, matches } = onComplete(before)
    if (insert) {
      const next = before + insert + after
      caretRef.current = cursor + insert.length
      setInput(next)
      listOnNextTab.current = matches.length > 1 ? next : null
      return
    }
    if (matches.length < 2) return
    if (listOnNextTab.current === input) {
      onPrint?.([`${prompt} ${input}`], 'in')
      onPrint?.([matches.join('  ')], 'out')
      listOnNextTab.current = null
    } else {
      listOnNextTab.current = input
    }
  }

  /** Ctrl+C or the ^C key: drop the line, like bash, and print it with ^C. */
  function cancelLine() {
    onPrint?.([`${prompt} ${input}^C`], 'in')
    setInput('')
    setHistPos(null)
    listOnNextTab.current = null
  }

  /** ArrowUp or the ↑ key: the previous command from history. */
  function previousCommand() {
    if (history.length === 0) return
    const pos = histPos === null ? history.length - 1 : Math.max(0, histPos - 1)
    setHistPos(pos)
    setInput(history[pos])
  }

  /** ArrowDown or the ↓ key: the next command, then back to an empty line. */
  function nextCommand() {
    if (histPos === null) return
    const pos = histPos + 1
    if (pos >= history.length) {
      setHistPos(null)
      setInput('')
    } else {
      setHistPos(pos)
      setInput(history[pos])
    }
  }

  /** A touch key: run the action, then hand focus back to the input. */
  function pressKey(action: () => void) {
    action()
    inputRef.current?.focus()
  }

  /** A tap on a piece: put it on the line, with the caret after it. Typing carries on as usual. */
  function tapPiece(piece: Piece) {
    const next = insertPiece(input, piece)
    caretRef.current = next.length
    setInput(next)
    setHistPos(null)
    listOnNextTab.current = null
  }

  function tapDeleteWord() {
    const next = deleteWord(input)
    caretRef.current = next.length
    setInput(next)
  }

  const pieceGroups = pieces ? pieces(input) : []

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    const ctrlOnly = e.ctrlKey && !e.altKey && !e.metaKey && !e.shiftKey
    if (ctrlOnly && e.key.toLowerCase() === 'c') {
      // With text selected, Ctrl+C copies as usual.
      const el = e.currentTarget
      if (el.selectionStart !== el.selectionEnd) return
      e.preventDefault()
      cancelLine()
      return
    }
    if (ctrlOnly && e.key.toLowerCase() === 'l') {
      e.preventDefault()
      onClearScreen?.()
      return
    }
    // Tab completes only when there is something typed, so an empty line still lets
    // keyboard users Tab out of the terminal. Shift+Tab always moves focus.
    if (e.key === 'Tab' && !e.shiftKey && !e.ctrlKey && !e.altKey && !e.metaKey && input !== '' && onComplete) {
      e.preventDefault()
      tab()
      return
    }
    if (e.key === 'Enter') {
      e.preventDefault()
      run()
      return
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault()
      previousCommand()
      return
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      nextCommand()
    }
  }

  return (
    <section className={compact ? `${styles.terminal} ${styles.compact}` : styles.terminal} aria-label="Terminal">
      <div className={styles.bar}>
        <span className={`${styles.dot} ${styles.dotRed}`} aria-hidden="true" />
        <span className={`${styles.dot} ${styles.dotYellow}`} aria-hidden="true" />
        <span className={`${styles.dot} ${styles.dotGreen}`} aria-hidden="true" />
        <span className={styles.barTitle}>{title}</span>
      </div>

      <div className={`${styles.screen} ${collapsing ? styles.collapsing : ''}`} ref={scrollRef}>
        {/* A log: screen readers announce each new line once, as it is added,
            without reading the scrollback again. The input row stays outside it. */}
        <div className={styles.log} role="log" aria-live="polite" aria-relevant="additions" aria-label="Terminal output">
          {lines.map((line, i) => (
            <div
              key={line.id}
              className={`${styles.line} ${toneClass[line.tone]}`}
              data-tone={line.tone}
              style={collapsing ? ({ '--i': lines.length - i } as CSSProperties) : undefined}
            >
              {line.text === '' ? ' ' : line.text}
            </div>
          ))}
        </div>

        <div className={styles.inputRow}>
          <label htmlFor="terminal-input" className={styles.promptLabel}>
            {prompt}
          </label>
          <input
            id="terminal-input"
            ref={inputRef}
            className={styles.input}
            type="text"
            autoComplete="off"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            value={input}
            disabled={disabled}
            placeholder="type a command"
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={onKeyDown}
          />
          {onComplete ? (
            <button
              type="button"
              className={styles.tab}
              aria-label="Tab, complete the name"
              disabled={disabled}
              // Keep the keyboard focus (and caret) in the input.
              onPointerDown={(e) => e.preventDefault()}
              onClick={() => pressKey(tab)}
            >
              Tab
            </button>
          ) : null}
          {/* Keys a phone keyboard lacks. Like TAB, they keep the focus and caret in the input. */}
          <button
            type="button"
            className={styles.touchKey}
            aria-label="Previous command"
            disabled={disabled}
            onPointerDown={(e) => e.preventDefault()}
            onClick={() => pressKey(previousCommand)}
          >
            ↑
          </button>
          <button
            type="button"
            className={styles.touchKey}
            aria-label="Next command"
            disabled={disabled}
            onPointerDown={(e) => e.preventDefault()}
            onClick={() => pressKey(nextCommand)}
          >
            ↓
          </button>
          <button
            type="button"
            className={styles.touchKey}
            aria-label="^C, cancel the line"
            disabled={disabled}
            onPointerDown={(e) => e.preventDefault()}
            onClick={() => pressKey(cancelLine)}
          >
            ^C
          </button>
          <button type="button" className={styles.run} onClick={run} disabled={disabled}>
            Run
          </button>
        </div>
      </div>

      {pieces ? (
        // Only shown on touch screens (see the CSS). The buttons do not take the
        // focus, so the phone keyboard stays as it was: open or closed.
        <div className={styles.pieces} role="group" aria-label="Tap to build a command">
          {pieceGroups.map((group) => (
            <div key={group.title} className={styles.pieceGroup} role="group" aria-label={group.title}>
              <span className={styles.pieceTitle} aria-hidden="true">
                {group.title}
              </span>
              {group.pieces.map((piece) => (
                <button
                  key={piece.text}
                  type="button"
                  className={`${styles.piece} ${styles[piece.kind]}`}
                  aria-label={piece.label}
                  disabled={disabled}
                  onPointerDown={(e) => e.preventDefault()}
                  onClick={() => tapPiece(piece)}
                >
                  {piece.text}
                </button>
              ))}
            </div>
          ))}
          <div className={styles.pieceGroup}>
            <button
              type="button"
              className={styles.pieceKey}
              disabled={disabled || input === ''}
              onPointerDown={(e) => e.preventDefault()}
              onClick={tapDeleteWord}
            >
              Delete word
            </button>
          </div>
        </div>
      ) : null}
    </section>
  )
}
