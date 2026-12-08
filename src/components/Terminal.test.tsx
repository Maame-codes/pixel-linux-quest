import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { complete, createShellState, dir, file } from '../shell'
import { Terminal } from './Terminal'
import terminalCss from './Terminal.module.css?raw'

const state = createShellState({
  seedFs: dir({
    home: dir({ pip: dir({ cave: dir({}), 'cat.txt': file('meow'), 'notes.txt': file('hi') }) }),
  }),
})

function setup({ history = [] as string[], disabled = false } = {}) {
  const onSubmit = vi.fn()
  const onPrint = vi.fn()
  const onClearScreen = vi.fn()
  render(
    <Terminal
      lines={[]}
      prompt="pip@island:~$"
      title="pip@island: ~"
      history={history}
      onSubmit={onSubmit}
      disabled={disabled}
      onComplete={(before) => complete(before, state, ['cat', 'cd', 'ls'])}
      onPrint={onPrint}
      onClearScreen={onClearScreen}
    />,
  )
  const input = screen.getByRole('textbox') as HTMLInputElement
  const typeText = (value: string) => {
    fireEvent.change(input, { target: { value } })
    input.setSelectionRange(value.length, value.length)
  }
  return { input, typeText, onSubmit, onPrint, onClearScreen }
}

describe('Terminal shortcuts', () => {
  it('Tab completes a single match', () => {
    const { input, typeText } = setup()
    typeText('cd ca')
    fireEvent.keyDown(input, { key: 'Tab' })
    expect(input.value).toBe('cd cave/')
  })

  it('a second Tab lists several matches', () => {
    const { input, typeText, onPrint } = setup()
    typeText('c')
    fireEvent.keyDown(input, { key: 'Tab' })
    expect(input.value).toBe('c')
    expect(onPrint).not.toHaveBeenCalled()
    fireEvent.keyDown(input, { key: 'Tab' })
    expect(onPrint).toHaveBeenCalledWith(['pip@island:~$ c'], 'in')
    expect(onPrint).toHaveBeenCalledWith(['cat  cd'], 'out')
  })

  it('lists right after a Tab that filled in the shared letters', () => {
    const { input, typeText, onPrint } = setup()
    typeText('cat ')
    fireEvent.keyDown(input, { key: 'Tab' })
    fireEvent.keyDown(input, { key: 'Tab' })
    expect(onPrint).toHaveBeenCalledWith(['cat.txt  cave/  notes.txt'], 'out')
  })

  it('Tab on an empty line is left alone, so focus can move on', () => {
    const { input } = setup()
    const event = fireEvent.keyDown(input, { key: 'Tab' })
    // fireEvent returns false when the default was prevented.
    expect(event).toBe(true)
  })

  it('Ctrl+C cancels the line and prints ^C', () => {
    const { input, typeText, onPrint, onSubmit } = setup()
    typeText('ls -la')
    fireEvent.keyDown(input, { key: 'c', ctrlKey: true })
    expect(onPrint).toHaveBeenCalledWith(['pip@island:~$ ls -la^C'], 'in')
    expect(input.value).toBe('')
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('Ctrl+C with text selected copies as usual instead', () => {
    const { input, typeText, onPrint } = setup()
    typeText('ls -la')
    input.setSelectionRange(0, 2)
    fireEvent.keyDown(input, { key: 'c', ctrlKey: true })
    expect(onPrint).not.toHaveBeenCalled()
    expect(input.value).toBe('ls -la')
  })

  it('Ctrl+L clears the screen and keeps the line', () => {
    const { input, typeText, onClearScreen } = setup()
    typeText('pwd')
    fireEvent.keyDown(input, { key: 'l', ctrlKey: true })
    expect(onClearScreen).toHaveBeenCalled()
    expect(input.value).toBe('pwd')
  })

  // The button only shows on touch screens; jsdom ignores the media query, so it counts as hidden.
  it('the TAB button completes too', () => {
    const { input, typeText } = setup()
    typeText('cat no')
    fireEvent.click(screen.getByText('TAB'))
    expect(input.value).toBe('cat notes.txt ')
  })
})

describe('Terminal phone keys', () => {
  const history = ['pwd', 'ls -la', 'cd cave']
  const previous = () => screen.getByLabelText('Previous command')
  const next = () => screen.getByLabelText('Next command')
  const cancel = () => screen.getByLabelText('^C, cancel the line')

  // The keys are display: none off touch screens, so find them by aria-label, not by role.
  it('show ↑, ↓ and ^C with their labels', () => {
    setup()
    for (const key of [previous(), next(), cancel()]) expect(key.tagName).toBe('BUTTON')
    // Like TAB's "Tab, complete the name", the ^C label starts with the text on the key.
    expect(cancel().getAttribute('aria-label')).toBe('^C, cancel the line')
    expect(previous().textContent).toBe('↑')
    expect(next().textContent).toBe('↓')
    expect(cancel().textContent).toBe('^C')
  })

  it('↑ steps back through history like ArrowUp, and stops at the oldest', () => {
    const { input } = setup({ history })
    fireEvent.click(previous())
    expect(input.value).toBe('cd cave')
    fireEvent.click(previous())
    expect(input.value).toBe('ls -la')
    fireEvent.click(previous())
    fireEvent.click(previous())
    expect(input.value).toBe('pwd')
  })

  it('↓ steps forward like ArrowDown, then back to an empty line', () => {
    const { input } = setup({ history })
    fireEvent.click(previous())
    fireEvent.click(previous())
    fireEvent.click(next())
    expect(input.value).toBe('cd cave')
    fireEvent.click(next())
    expect(input.value).toBe('')
  })

  it('the keys and the arrow keys share one place in history', () => {
    const { input } = setup({ history })
    fireEvent.keyDown(input, { key: 'ArrowUp' })
    fireEvent.click(previous())
    expect(input.value).toBe('ls -la')
    fireEvent.keyDown(input, { key: 'ArrowDown' })
    expect(input.value).toBe('cd cave')
  })

  it('↑ and ↓ do nothing with no history', () => {
    const { input, typeText } = setup()
    typeText('ech')
    fireEvent.click(previous())
    fireEvent.click(next())
    expect(input.value).toBe('ech')
  })

  it('^C cancels the line and prints ^C, like Ctrl+C', () => {
    const { input, typeText, onPrint, onSubmit } = setup({ history })
    typeText('rm notes.txt')
    fireEvent.click(cancel())
    expect(onPrint).toHaveBeenCalledWith(['pip@island:~$ rm notes.txt^C'], 'in')
    expect(input.value).toBe('')
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('^C also leaves history browsing, so ↑ starts again from the newest', () => {
    const { input } = setup({ history })
    fireEvent.click(previous())
    fireEvent.click(previous())
    fireEvent.click(cancel())
    fireEvent.click(previous())
    expect(input.value).toBe('cd cave')
  })

  it('keep the keyboard and caret in the input, like TAB', () => {
    const { input } = setup({ history })
    for (const key of [previous(), next(), cancel()]) {
      // fireEvent returns false when the default was prevented.
      expect(fireEvent.pointerDown(key)).toBe(false)
      input.blur()
      fireEvent.click(key)
      expect(document.activeElement).toBe(input)
    }
  })

  it('are disabled when the terminal is', () => {
    setup({ history, disabled: true })
    expect(previous()).toBeDisabled()
    expect(next()).toBeDisabled()
    expect(cancel()).toBeDisabled()
  })

  // jsdom is not a touch screen, so the keys stay hidden there. The stylesheet shows them on one.
  it('are hidden unless the screen is a touch screen', () => {
    setup()
    for (const key of [previous(), next(), cancel()]) expect(getComputedStyle(key).display).toBe('none')
    const hidden = /\.touchKey \{[^}]*display: none;/
    const coarse = /@media \(pointer: coarse\) \{[^}]*\.touchKey \{\s*display: inline-block;/
    expect(terminalCss).toMatch(hidden)
    expect(terminalCss).toMatch(coarse)
  })
})

describe('Terminal output for screen readers', () => {
  const props = {
    prompt: 'pip@island:~$',
    title: 'pip@island: ~',
    history: [],
    onSubmit: () => {},
  }

  it('puts the output in a polite log that announces only new lines', () => {
    const first = [
      { id: 1, text: 'pip@island:~$ ls', tone: 'in' as const },
      { id: 2, text: 'cave cat.txt', tone: 'out' as const },
    ]
    const { rerender } = render(<Terminal {...props} lines={first} />)
    const log = screen.getByRole('log', { name: 'Terminal output' })
    expect(log).toHaveAttribute('aria-live', 'polite')
    expect(log).toHaveAttribute('aria-relevant', 'additions')
    expect(log).not.toHaveAttribute('aria-atomic', 'true')
    expect(log).toHaveTextContent('cave cat.txt')
    const oldLine = screen.getByText('cave cat.txt')

    rerender(
      <Terminal
        {...props}
        lines={[...first, { id: 3, text: 'pip@island:~$ pwd', tone: 'in' }, { id: 4, text: '/home/pip', tone: 'out' }]}
      />,
    )
    // The old line is the same element, so it is not announced again; the new ones are added after it.
    expect(screen.getByText('cave cat.txt')).toBe(oldLine)
    expect(log.lastElementChild).toHaveTextContent('/home/pip')
    expect(log.children).toHaveLength(4)
  })

  it('keeps the input row out of the log, so typing is not announced as output', () => {
    render(<Terminal {...props} lines={[]} />)
    const log = screen.getByRole('log', { name: 'Terminal output' })
    expect(log).not.toContainElement(screen.getByRole('textbox'))
    expect(log).not.toContainElement(screen.getByRole('button', { name: 'RUN' }))
  })
})
