import { fireEvent, render, screen, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { Terminal } from '../components/Terminal'
import terminalCss from '../components/Terminal.module.css?raw'
import { createShellState, dir, file, runCommand } from '../shell'
import { TerminalWithMap } from './TerminalWithMap'
import {
  deleteWord,
  insertPiece,
  loadTapPieces,
  MAX_NAMES,
  saveTapPieces,
  tapPieces,
  type Piece,
  type PieceGroup,
} from './tapPieces'

const COMMANDS = ['ls', 'cd', 'mkdir', 'cat', 'find']

const state = createShellState({
  seedFs: dir({
    etc: dir({ hostname: file('island') }),
    home: dir({
      pip: dir({
        '.secret': file('shh'),
        docs: dir({ 'guide.txt': file('hi'), howto: dir() }),
        'my notes.txt': file('hi'),
        'notes.txt': file('hi'),
        photos: dir(),
      }),
    }),
  }),
})

const texts = (group: PieceGroup | undefined) => group?.pieces.map((p) => p.text) ?? []
const group = (groups: PieceGroup[], title: string) => groups.find((g) => g.title === title)
const piece = (text: string, kind: Piece['kind'] = 'command'): Piece => ({ text, kind, label: text })

describe('which pieces are offered', () => {
  it('at the start of a line: the commands unlocked here, and the ones that are always there', () => {
    const groups = tapPieces('', state, COMMANDS)
    expect(groups.map((g) => g.title)).toEqual(['Commands'])
    expect(texts(groups[0])).toEqual(['cat', 'cd', 'clear', 'explain', 'find', 'help', 'ls', 'mkdir', 'pipsay', 'type'])
  })

  it('never offers a command that is still locked', () => {
    expect(texts(tapPieces('', state, ['ls'])[0])).not.toContain('rm')
  })

  it('narrows the commands to the letters typed so far', () => {
    expect(texts(tapPieces('c', state, COMMANDS)[0])).toEqual(['cat', 'cd', 'clear'])
    // Letters that fit nothing: all of them again.
    expect(texts(tapPieces('zz', state, COMMANDS)[0])).toHaveLength(10)
  })

  it('after sudo, a command comes next', () => {
    expect(tapPieces('sudo ', state, COMMANDS).map((g) => g.title)).toEqual(['Commands'])
  })

  it('after a command: its options, the names in the current folder, and the places', () => {
    const groups = tapPieces('ls ', state, COMMANDS)
    expect(groups.map((g) => g.title)).toEqual(['Options', 'Here', 'Places'])
    expect(texts(group(groups, 'Options'))).toEqual(expect.arrayContaining(['-l', '-a']))
    // Folders first, hidden names left out, a name with a space escaped.
    expect(texts(group(groups, 'Here'))).toEqual(['docs/', 'photos/', 'my\\ notes.txt', 'notes.txt'])
    expect(texts(group(groups, 'Places'))).toEqual(['..', '~', '/'])
  })

  it('offers only options the command really has', () => {
    for (const command of COMMANDS) {
      for (const option of texts(group(tapPieces(`${command} `, state, COMMANDS), 'Options'))) {
        const args = option === '-name' ? "-name '*'" : option === '-iname' ? "-iname '*'" : option === '-type' ? '-type f' : option
        const result = runCommand(state, `${command} ${args} docs`, { commands: COMMANDS })
        expect(result.stderr, `${command} ${option}`).not.toMatch(/invalid option|unrecognized option|unknown predicate/)
      }
    }
  })

  it('a command with no options has no Options group', () => {
    expect(tapPieces('cd ', state, COMMANDS).map((g) => g.title)).toEqual(['Here', 'Places'])
  })

  it('follows the current folder', () => {
    const inDocs = runCommand(state, 'cd docs', { commands: COMMANDS }).state
    expect(texts(group(tapPieces('ls ', inDocs, COMMANDS), 'Here'))).toEqual(['howto/', 'guide.txt'])
  })

  it('after a path that ends in a slash: what is inside that folder', () => {
    const groups = tapPieces('cat docs/', state, COMMANDS)
    expect(groups).toHaveLength(1)
    expect(groups[0].title).toBe('IN docs/')
    expect(texts(groups[0])).toEqual(['howto/', 'guide.txt'])
    expect(texts(tapPieces('ls /', state, COMMANDS)[0])).toEqual(['etc/', 'home/'])
    expect(tapPieces('ls nowhere/', state, COMMANDS)).toEqual([])
  })

  it(`offers at most ${MAX_NAMES} names`, () => {
    const many = createShellState({
      seedFs: dir({ home: dir({ pip: dir(Object.fromEntries(Array.from({ length: 30 }, (_, i) => [`f${i}.txt`, file('x')]))) }) }),
    })
    expect(texts(group(tapPieces('cat ', many, COMMANDS), 'Here'))).toHaveLength(MAX_NAMES)
  })

  it('gives every piece a label that starts with the text on the button', () => {
    for (const line of ['', 'ls ', 'find ', 'cat docs/']) {
      for (const g of tapPieces(line, state, COMMANDS)) {
        for (const p of g.pieces) {
          expect(p.label.startsWith(p.text), `${p.text}: ${p.label}`).toBe(true)
          expect(p.label.length).toBeGreaterThan(p.text.length)
        }
      }
    }
  })
})

describe('what a tap does to the line', () => {
  it('starts the line with a command and a space', () => {
    expect(insertPiece('', piece('ls'))).toBe('ls ')
  })

  it('finishes a word that is being typed', () => {
    expect(insertPiece('mk', piece('mkdir'))).toBe('mkdir ')
    expect(insertPiece('cat no', piece('notes.txt', 'file'))).toBe('cat notes.txt ')
  })

  it('adds a new word after a finished one, with one space between', () => {
    expect(insertPiece('ls ', piece('-l', 'option'))).toBe('ls -l ')
    expect(insertPiece('ls', piece('-l', 'option'))).toBe('ls -l ')
    expect(insertPiece('ls -l ', piece('notes.txt', 'file'))).toBe('ls -l notes.txt ')
  })

  it('leaves no space after a folder, so the path can go on', () => {
    expect(insertPiece('cd ', piece('docs/', 'folder'))).toBe('cd docs/')
    expect(insertPiece('cat docs/', piece('howto/', 'folder'))).toBe('cat docs/howto/')
    expect(insertPiece('cat docs/', piece('guide.txt', 'file'))).toBe('cat docs/guide.txt ')
    expect(insertPiece('ls ', piece('/', 'place'))).toBe('ls /')
    expect(insertPiece('cd ', piece('..', 'place'))).toBe('cd .. ')
  })

  it('builds a whole command from taps alone, and the terminal runs it', () => {
    let line = ''
    const tap = (title: string, text: string) => {
      const found = group(tapPieces(line, state, COMMANDS), title)?.pieces.find((p) => p.text === text)
      if (!found) throw new Error(`no piece ${text} in ${title} for "${line}"`)
      line = insertPiece(line, found)
    }
    tap('Commands', 'cat')
    tap('Here', 'docs/')
    tap('IN docs/', 'guide.txt')
    expect(line).toBe('cat docs/guide.txt ')
    expect(runCommand(state, line, { commands: COMMANDS }).stdout).toBe('hi')

    line = ''
    tap('Commands', 'cat')
    tap('Here', 'my\\ notes.txt')
    expect(runCommand(state, line, { commands: COMMANDS }).code).toBe(0)
  })

  it('Delete word takes the last word off', () => {
    expect(deleteWord('ls -l notes.txt ')).toBe('ls -l ')
    expect(deleteWord('ls -l')).toBe('ls ')
    expect(deleteWord('ls ')).toBe('')
    expect(deleteWord('')).toBe('')
  })
})

describe('the row in the terminal', () => {
  beforeEach(() => localStorage.clear())

  function setup() {
    const onSubmit = vi.fn()
    render(
      <Terminal
        lines={[]}
        prompt="pip@island:~$"
        title="pip@island: ~"
        history={[]}
        onSubmit={onSubmit}
        pieces={(input) => tapPieces(input, state, COMMANDS)}
      />,
    )
    const input = screen.getByRole('textbox') as HTMLInputElement
    // The row is hidden by CSS off touch screens, so it is found by its label here, not by role.
    const row = screen.getByLabelText('Tap to build a command')
    const tap = (label: RegExp) => fireEvent.click(within(row).getByLabelText(label))
    return { input, row, tap, onSubmit }
  }

  it('tapping pieces writes the command into the input, and Run runs it', () => {
    const { input, tap, onSubmit } = setup()
    tap(/^ls, command/)
    expect(input.value).toBe('ls ')
    tap(/^-l, option/)
    tap(/^docs\/, folder/)
    expect(input.value).toBe('ls -l docs/')
    fireEvent.click(screen.getByRole('button', { name: 'Run' }))
    expect(onSubmit).toHaveBeenCalledWith('ls -l docs/')
    expect(input.value).toBe('')
  })

  it('typing still works, before and after a tap', () => {
    const { input, tap } = setup()
    fireEvent.change(input, { target: { value: 'mk' } })
    tap(/^mkdir, command/)
    expect(input.value).toBe('mkdir ')
    fireEvent.change(input, { target: { value: 'mkdir treasure' } })
    expect(input.value).toBe('mkdir treasure')
    fireEvent.keyDown(input, { key: 'Enter' })
  })

  it('the pieces change as the line grows', () => {
    const { row, tap } = setup()
    expect(within(row).queryByLabelText(/^-l, option/)).toBeNull()
    tap(/^ls, command/)
    expect(within(row).getByLabelText(/^-l, option/)).toBeInTheDocument()
    expect(within(row).queryByLabelText(/^cd, command/)).toBeNull()
  })

  it('Delete word removes the last piece, and is off on an empty line', () => {
    const { input, row, tap } = setup()
    const del = within(row).getByText('Delete word')
    expect(del).toBeDisabled()
    tap(/^ls, command/)
    tap(/^notes\.txt, file/)
    fireEvent.click(del)
    expect(input.value).toBe('ls ')
  })

  it('every piece is a real button, at least 44px high, and does not take the focus', () => {
    const { row } = setup()
    const buttons = [...row.querySelectorAll('button')]
    expect(buttons.length).toBeGreaterThan(5)
    for (const button of buttons) expect(button.tagName).toBe('BUTTON')
    expect(terminalCss).toMatch(/\.piece \{[^}]*min-height: 44px/)
    expect(terminalCss).toMatch(/\.pieceKey \{[^}]*min-height: 44px/)
    // A tap must not move the focus out of the input (that would close the phone keyboard).
    const pointerDown = new Event('pointerdown', { bubbles: true, cancelable: true })
    buttons[0].dispatchEvent(pointerDown)
    expect(pointerDown.defaultPrevented).toBe(true)
  })

  it('shows only on touch screens', () => {
    expect(terminalCss).toMatch(/\.pieces \{[^}]*display: none/)
    expect(terminalCss).toMatch(/@media \(pointer: coarse\) \{[^@]*\.pieces \{\s*display: flex/)
  })

  it('there is no row without pieces', () => {
    render(<Terminal lines={[]} prompt="$" title="t" history={[]} onSubmit={() => {}} />)
    expect(screen.queryByLabelText('Tap to build a command')).toBeNull()
  })
})

describe('turning the row on and off', () => {
  beforeEach(() => localStorage.clear())

  function renderTerminal() {
    return render(
      <TerminalWithMap
        lines={[]}
        prompt="pip@island:~$"
        title="pip@island: ~"
        state={state}
        onSubmit={() => {}}
        commands={COMMANDS}
        onPrint={() => {}}
        onClearScreen={() => {}}
      />,
    )
  }
  const row = () => screen.queryByLabelText('Tap to build a command')

  it('is on by default, and Hide tap pieces turns it off', () => {
    renderTerminal()
    expect(row()).not.toBeNull()
    fireEvent.click(screen.getByText('Hide tap pieces'))
    expect(row()).toBeNull()
    expect(screen.getByText('Show tap pieces')).toBeInTheDocument()
  })

  it('remembers the choice under a plq. key', () => {
    const first = renderTerminal()
    fireEvent.click(screen.getByText('Hide tap pieces'))
    expect(localStorage.getItem('plq.tapPieces')).toBe('off')
    first.unmount()
    renderTerminal()
    expect(row()).toBeNull()
    fireEvent.click(screen.getByText('Show tap pieces'))
    expect(row()).not.toBeNull()
    expect(loadTapPieces()).toBe(true)
  })

  it('load and save agree', () => {
    expect(loadTapPieces()).toBe(true)
    saveTapPieces(false)
    expect(loadTapPieces()).toBe(false)
    saveTapPieces(true)
    expect(loadTapPieces()).toBe(true)
  })
})
