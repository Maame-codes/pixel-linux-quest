import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeAll, beforeEach, describe, expect, it } from 'vitest'

import { App } from '../App'
import { defaultProgress } from './progress'
import { clearSavedData, exportSaveCode, importSaveCode } from './savedData'
import { SupporterCode } from './SupporterCode'
import {
  checkSupporterCode,
  isSupporter,
  normaliseCode,
  redeemSupporterCode,
  saveSupporter,
  sha256Hex,
  SUPPORTER_CODE_HASH,
} from './supporter'
import { chooseWearing, getWardrobeItem, isItemUnlocked, loadWearing, unlockText } from './wardrobe'

// A code made up for these tests. The real supporter code is never written
// in this repository: only its hash is, in supporter.ts.
const TEST_CODE = 'TEST-ABCD-2345'
let TEST_HASH = ''
// Published SHA-256 test values: the empty text, and "abc".
const SHA_OF_NOTHING = 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855'
const SHA_OF_ABC = 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad'

beforeAll(async () => {
  TEST_HASH = await sha256Hex('TESTABCD2345')
})

const hat = () => {
  const item = getWardrobeItem('supporter-hat')
  if (!item) throw new Error('no supporter hat')
  return item
}

beforeEach(() => localStorage.clear())

describe('the shipped hash', () => {
  it('is a SHA-256 hash in hex, and not the hash of nothing', () => {
    expect(SUPPORTER_CODE_HASH).toMatch(/^[0-9a-f]{64}$/)
    expect(SUPPORTER_CODE_HASH).not.toBe(SHA_OF_NOTHING)
  })

  it('is not the hash of the test code', () => {
    expect(SUPPORTER_CODE_HASH).not.toBe(TEST_HASH)
  })
})

describe('checking a code', () => {
  it('hashes with SHA-256', async () => {
    expect(await sha256Hex('abc')).toBe(SHA_OF_ABC)
    expect(await sha256Hex('')).toBe(SHA_OF_NOTHING)
  })

  it('ignores case, spaces and hyphens', () => {
    expect(normaliseCode('  test-abcd 2345 \n')).toBe('TESTABCD2345')
    expect(normaliseCode(' - ')).toBe('')
  })

  it('takes the right code however it is typed', async () => {
    expect(await checkSupporterCode(TEST_CODE, TEST_HASH)).toBe('right')
    expect(await checkSupporterCode('  test abcd 2345', TEST_HASH)).toBe('right')
    expect(await checkSupporterCode('testabcd2345', TEST_HASH.toUpperCase())).toBe('right')
  })

  it('refuses a wrong code and an empty one', async () => {
    expect(await checkSupporterCode('TEST-ABCD-2346', TEST_HASH)).toBe('wrong')
    expect(await checkSupporterCode('', TEST_HASH)).toBe('empty')
    expect(await checkSupporterCode(' - - ', TEST_HASH)).toBe('empty')
    // Nothing typed never matches, even against the hash of nothing.
    expect(await checkSupporterCode('', SHA_OF_NOTHING)).toBe('empty')
  })

  it('the test code does not open the real hat', async () => {
    expect(await checkSupporterCode(TEST_CODE)).toBe('wrong')
  })
})

describe('unlocking', () => {
  it('the hat is locked to begin with, and says how it unlocks', () => {
    expect(isSupporter()).toBe(false)
    expect(isItemUnlocked(hat(), defaultProgress())).toBe(false)
    expect(unlockText(hat())).toBe('Unlocked with a supporter code.')
    expect(chooseWearing('supporter-hat', defaultProgress())).toBe(false)
  })

  it('a wrong code changes nothing', async () => {
    expect(await redeemSupporterCode('nope', TEST_HASH)).toBe('wrong')
    expect(localStorage.getItem('plq.supporter')).toBeNull()
    expect(isSupporter()).toBe(false)
  })

  it('the right code unlocks it, saved under plq.supporter, with no badge needed', async () => {
    expect(await redeemSupporterCode(TEST_CODE, TEST_HASH)).toBe('right')
    expect(JSON.parse(localStorage.getItem('plq.supporter') ?? '{}')).toEqual({ version: 1, unlocked: true })
    expect(isItemUnlocked(hat(), defaultProgress())).toBe(true)
    expect(chooseWearing('supporter-hat', defaultProgress())).toBe(true)
    expect(loadWearing()).toBe('supporter-hat')
    // What was typed is not kept anywhere.
    expect(JSON.stringify({ ...localStorage })).not.toMatch(/TEST|ABCD|2345/i)
  })

  it('unlocks nothing else, and leaves progress alone', async () => {
    await redeemSupporterCode(TEST_CODE, TEST_HASH)
    for (const id of ['bobble-hat', 'cave-helmet', 'forest-scarf', 'party-hat']) {
      const item = getWardrobeItem(id)
      expect(item && isItemUnlocked(item, defaultProgress()), id).toBe(false)
    }
    expect(localStorage.getItem('plq.progress')).toBeNull()
  })

  it('saved data that is damaged or from another version counts as locked', () => {
    for (const raw of ['not json', 'null', '{"version":2,"unlocked":true}', '{"version":1,"unlocked":"yes"}']) {
      localStorage.setItem('plq.supporter', raw)
      expect(isSupporter(), raw).toBe(false)
    }
  })

  it('Clear my saved data locks it again, and a save code carries it', () => {
    saveSupporter()
    const code = exportSaveCode()
    clearSavedData()
    expect(localStorage.getItem('plq.supporter')).toBeNull()
    expect(isSupporter()).toBe(false)
    expect(importSaveCode(code)).toEqual({ ok: true })
    expect(isSupporter()).toBe(true)
  })
})

describe('the code field', () => {
  it('has a labelled input, an Unlock button and a live region', () => {
    const { container } = render(<SupporterCode unlocked={false} expectedHash={TEST_HASH} />)
    expect(screen.getByLabelText('Supporter code')).toHaveValue('')
    expect(screen.getByRole('button', { name: 'Unlock' })).toBeInTheDocument()
    expect(container.querySelector('[aria-live="polite"]')).toBeEmptyDOMElement()
  })

  it('answers a wrong code kindly, and keeps the hat locked', async () => {
    render(<SupporterCode unlocked={false} expectedHash={TEST_HASH} />)
    fireEvent.change(screen.getByLabelText('Supporter code'), { target: { value: 'WRONG-ONE' } })
    fireEvent.click(screen.getByRole('button', { name: 'Unlock' }))
    const message = await screen.findByText(/That code did not match/)
    expect(message).toHaveAttribute('aria-live', 'polite')
    expect(isSupporter()).toBe(false)
  })

  it('asks for a code when the field is empty', async () => {
    render(<SupporterCode unlocked={false} expectedHash={TEST_HASH} />)
    fireEvent.click(screen.getByRole('button', { name: 'Unlock' }))
    expect(await screen.findByText('Type your supporter code first.')).toBeInTheDocument()
  })

  it('the right code unlocks the hat and says thanks', async () => {
    const view = render(<SupporterCode unlocked={false} expectedHash={TEST_HASH} />)
    fireEvent.change(screen.getByLabelText('Supporter code'), { target: { value: 'test abcd 2345' } })
    fireEvent.submit(screen.getByLabelText('Supporter code'))
    await screen.findByDisplayValue('')
    expect(isSupporter()).toBe(true)
    view.rerender(<SupporterCode unlocked expectedHash={TEST_HASH} />)
    expect(screen.getByText('Thank you! The supporter hat is unlocked.')).toHaveAttribute('aria-live', 'polite')
    expect(screen.queryByLabelText('Supporter code')).toBeNull()
  })
})

describe('the supporter hat in the wardrobe', () => {
  function renderBadges() {
    render(
      <MemoryRouter initialEntries={['/badges']}>
        <App />
      </MemoryRouter>,
    )
    const picker = screen.getByRole('list', { name: "Pip's wardrobe" })
    return picker.querySelector('[data-item="supporter-hat"]') as HTMLElement
  }

  it('is locked, named, and has the code field in its row', () => {
    const row = renderBadges()
    expect(row).toHaveAttribute('data-state', 'locked')
    expect(row).toHaveTextContent(/Supporter hat.*Unlocked with a supporter code\..*Locked/)
    expect(within(row).getByLabelText('Supporter code')).toBeInTheDocument()
    expect(within(row).getByRole('button', { name: 'Unlock' })).toBeInTheDocument()
    expect(within(row).queryByRole('button', { name: /Wear/ })).toBeNull()
  })

  it('a wrong code typed on the page leaves it locked', async () => {
    const row = renderBadges()
    fireEvent.change(within(row).getByLabelText('Supporter code'), { target: { value: TEST_CODE } })
    fireEvent.click(within(row).getByRole('button', { name: 'Unlock' }))
    expect(await within(row).findByText(/That code did not match/)).toBeInTheDocument()
    expect(row).toHaveAttribute('data-state', 'locked')
  })

  it('once unlocked it can be worn like the others, and the field is gone', () => {
    saveSupporter()
    const row = renderBadges()
    expect(row).toHaveAttribute('data-state', 'unlocked')
    expect(row).toHaveTextContent('A thank you for your support.')
    expect(within(row).queryByLabelText('Supporter code')).toBeNull()
    fireEvent.click(within(row).getByRole('button', { name: 'Wear the supporter hat' }))
    expect(row).toHaveAttribute('data-state', 'wearing')
    expect(screen.getByText('Pip in the supporter hat')).toBeInTheDocument()
    expect(document.querySelectorAll('svg[role="img"][data-wearing="supporter-hat"]').length).toBeGreaterThan(1)
  })

  it('says nothing about money', () => {
    renderBadges()
    expect(document.body.textContent ?? '').not.toMatch(/\b(pay|paid|price|buy|purchase|donat\w*|premium)\b|[$€£]/i)
  })
})
