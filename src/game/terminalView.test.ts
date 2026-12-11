import { describe, expect, it } from 'vitest'

import { heightForLastCommand, scrollTopFor } from './terminalView'

describe('the height the last command needs', () => {
  it('is nothing before the first command', () => {
    expect(heightForLastCommand({ scrollHeight: 340, commandTop: null, padding: 18 })).toBe(0)
  })

  it('runs from the command line to the end of the box, with the padding above it', () => {
    // The command starts 600px down in 1100px of text: 500px, and 18px of padding.
    expect(heightForLastCommand({ scrollHeight: 1100, commandTop: 600, padding: 18 })).toBe(518)
  })
})

describe('where the box scrolls after new lines', () => {
  it('stays at the top while everything fits', () => {
    expect(scrollTopFor({ scrollHeight: 340, clientHeight: 340, commandTop: 18, padding: 18 })).toBe(0)
  })

  it('goes to the end when the last command and its output fit in the box', () => {
    expect(scrollTopFor({ scrollHeight: 1100, clientHeight: 460, commandTop: 900, padding: 18 })).toBe(640)
  })

  it('goes to the end before any command has run', () => {
    expect(scrollTopFor({ scrollHeight: 700, clientHeight: 460, commandTop: null, padding: 18 })).toBe(240)
  })

  it('puts the command line at the top when its output is longer than the box', () => {
    // 800px of output in a 460px box: the end would hide the first lines.
    expect(scrollTopFor({ scrollHeight: 1700, clientHeight: 460, commandTop: 900, padding: 18 })).toBe(896)
  })

  it('shows a first command with long output from its command line', () => {
    expect(scrollTopFor({ scrollHeight: 900, clientHeight: 460, commandTop: 18, padding: 18 })).toBe(14)
  })
})
