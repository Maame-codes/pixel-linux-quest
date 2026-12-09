import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it } from 'vitest'

import { App } from '../App'
import { Pip } from '../components/Pip'
import { getLevelsByWorld } from '../content/levels'
import { defaultProgress, type Progress } from './progress'
import { clearSavedData } from './savedData'
import {
  chooseWearing,
  getWardrobeItem,
  isItemSecret,
  isItemUnlocked,
  loadWearing,
  SECRET_BADGE_IDS,
  unlockText,
  WARDROBE,
} from './wardrobe'

const SWEETIE_16 = [
  '#1a1c2c', '#0f1020', '#333c57', '#29366f', '#3b5dc9', '#41a6f6', '#73eff7', '#f4f4f4',
  '#c5d2db', '#94b0c2', '#566c86', '#ffcd75', '#ef7d57', '#a7f070', '#38b764',
]

/** Progress with whole worlds cleared (and so their badges earned). */
function withWorlds(worlds: number[], secrets: string[] = []): Progress {
  const completed: Record<string, true> = {}
  for (const world of worlds) for (const level of getLevelsByWorld(world)) completed[level.id] = true
  return { ...defaultProgress(), completed, secrets: Object.fromEntries(secrets.map((id) => [id, true as const])) }
}

function save(progress: Progress) {
  localStorage.setItem('plq.progress', JSON.stringify(progress))
}

const item = (id: string) => {
  const found = getWardrobeItem(id)
  if (!found) throw new Error(`no item ${id}`)
  return found
}

beforeEach(() => localStorage.clear())

describe('the items', () => {
  it('have unique ids and names', () => {
    expect(new Set(WARDROBE.map((i) => i.id)).size).toBe(WARDROBE.length)
    expect(new Set(WARDROBE.map((i) => i.name)).size).toBe(WARDROBE.length)
    expect(WARDROBE.length).toBeGreaterThanOrEqual(4)
    expect(WARDROBE.some((i) => i.kind === 'hat')).toBe(true)
    expect(WARDROBE.some((i) => i.kind === 'scarf')).toBe(true)
  })

  it('are drawn in the Sweetie 16 palette, on whole pixels', () => {
    for (const i of WARDROBE) {
      expect(i.pixels.length, i.id).toBeGreaterThan(0)
      for (const [x, y, w, h, fill] of i.pixels) {
        expect(SWEETIE_16, `${i.id}: ${fill}`).toContain(fill)
        for (const n of [x, y, w, h]) expect(Number.isInteger(n), i.id).toBe(true)
        expect(w).toBeGreaterThan(0)
        expect(h).toBeGreaterThan(0)
      }
    }
  })

  it('stay on Pip: inside the 16 columns, at most 3 rows above the head', () => {
    for (const i of WARDROBE) {
      for (const [x, y, w, h] of i.pixels) {
        expect(x, i.id).toBeGreaterThanOrEqual(0)
        expect(x + w, i.id).toBeLessThanOrEqual(16)
        expect(y, i.id).toBeGreaterThanOrEqual(-3)
        expect(y + h, i.id).toBeLessThanOrEqual(16)
      }
    }
  })

  it('never cover Pip’s eyes or beak (rows 3 to 6)', () => {
    for (const i of WARDROBE) {
      for (const [, y, , h] of i.pixels) {
        const rows = Array.from({ length: h }, (_, k) => y + k)
        expect(rows.some((row) => row >= 3 && row <= 6), i.id).toBe(false)
      }
    }
  })

  it('each belong to a badge that exists', () => {
    for (const i of WARDROBE) {
      if (i.unlock.by === 'code') continue // the supporter hat: a code, not a badge (supporter.test.tsx)
      if (i.unlock.by === 'world') expect(getLevelsByWorld(i.unlock.world).length, i.id).toBeGreaterThan(0)
      else expect(SECRET_BADGE_IDS, i.id).toContain(i.unlock.id)
    }
  })
})

describe('unlocking', () => {
  it('nothing is unlocked for a new player', () => {
    for (const i of WARDROBE) expect(isItemUnlocked(i, defaultProgress()), i.id).toBe(false)
  })

  it('a world badge unlocks its item, and only its item', () => {
    const progress = withWorlds([1])
    expect(isItemUnlocked(item('bobble-hat'), progress)).toBe(true)
    expect(isItemUnlocked(item('cave-helmet'), progress)).toBe(false)
    expect(isItemUnlocked(item('forest-scarf'), progress)).toBe(false)
    expect(isItemUnlocked(item('party-hat'), progress)).toBe(false)
  })

  it('a world with one level left has no badge, so no item', () => {
    const progress = withWorlds([2])
    delete progress.completed[getLevelsByWorld(2)[0].id]
    expect(isItemUnlocked(item('cave-helmet'), progress)).toBe(false)
  })

  it('skipping ahead earns no badge, so it unlocks nothing', () => {
    const skipped: Progress = { ...defaultProgress(), skippedTo: 3 }
    for (const i of WARDROBE) expect(isItemUnlocked(i, skipped), i.id).toBe(false)
  })

  it('the secret badge unlocks the party hat', () => {
    expect(isItemUnlocked(item('party-hat'), withWorlds([], ['chaos-penguin']))).toBe(true)
  })

  it('says which badge unlocks an item, without naming a secret badge', () => {
    expect(unlockText(item('bobble-hat'))).toBe('Earn the Penguin Island badge to unlock it.')
    expect(unlockText(item('forest-scarf'))).toBe('Earn the File Forest badge to unlock it.')
    expect(unlockText(item('party-hat'))).toBe('Unlocked by a secret badge.')
    expect(unlockText(item('party-hat'))).not.toMatch(/chaos/i)
    expect(isItemSecret(item('party-hat'), defaultProgress())).toBe(true)
    expect(isItemSecret(item('party-hat'), withWorlds([], ['chaos-penguin']))).toBe(false)
    expect(isItemSecret(item('bobble-hat'), defaultProgress())).toBe(false)
  })
})

describe('choosing', () => {
  it('Pip wears nothing to begin with', () => {
    expect(loadWearing()).toBeNull()
  })

  it('an unlocked item can be chosen, and is saved under plq.wardrobe', () => {
    expect(chooseWearing('bobble-hat', withWorlds([1]))).toBe(true)
    expect(loadWearing()).toBe('bobble-hat')
    expect(JSON.parse(localStorage.getItem('plq.wardrobe') ?? '{}')).toEqual({ version: 1, wearing: 'bobble-hat' })
  })

  it('a locked item is refused', () => {
    expect(chooseWearing('cave-helmet', withWorlds([1]))).toBe(false)
    expect(chooseWearing('party-hat', withWorlds([1, 2, 3]))).toBe(false)
    expect(loadWearing()).toBeNull()
  })

  it('an item that does not exist is refused', () => {
    expect(chooseWearing('crown', withWorlds([1, 2, 3]))).toBe(false)
    localStorage.setItem('plq.wardrobe', JSON.stringify({ version: 1, wearing: 'crown' }))
    expect(loadWearing()).toBeNull()
    localStorage.setItem('plq.wardrobe', 'not json')
    expect(loadWearing()).toBeNull()
  })

  it('choosing nothing takes the item off', () => {
    const progress = withWorlds([1])
    chooseWearing('bobble-hat', progress)
    expect(chooseWearing(null, progress)).toBe(true)
    expect(loadWearing()).toBeNull()
  })

  it('Clear my saved data takes it off', () => {
    chooseWearing('bobble-hat', withWorlds([1]))
    clearSavedData()
    expect(localStorage.getItem('plq.wardrobe')).toBeNull()
    expect(loadWearing()).toBeNull()
  })
})

describe('Pip', () => {
  it('wears nothing by default: the plain sprite and the plain label', () => {
    render(<Pip />)
    const pip = screen.getByRole('img', { name: 'Pip the penguin' })
    expect(pip).not.toHaveAttribute('data-wearing')
  })

  it('wears the chosen item, and says so', () => {
    const plain = render(<Pip />)
    const plainRects = plain.container.querySelectorAll('rect').length
    plain.unmount()

    chooseWearing('bobble-hat', withWorlds([1]))
    const { container } = render(<Pip />)
    const pip = screen.getByRole('img', { name: 'Pip the penguin, wearing the bobble hat' })
    expect(pip).toHaveAttribute('data-wearing', 'bobble-hat')
    expect(container.querySelectorAll('rect').length).toBe(plainRects + item('bobble-hat').pixels.length)
  })

  it('every Pip on the page changes when the choice changes', () => {
    const progress = withWorlds([1, 2])
    render(
      <>
        <Pip title="First Pip" />
        <Pip title="Second Pip" />
      </>,
    )
    expect(screen.getAllByRole('img').every((img) => !img.hasAttribute('data-wearing'))).toBe(true)
    act(() => void chooseWearing('cave-helmet', progress))
    expect(screen.getAllByRole('img', { name: /wearing the cave helmet/ })).toHaveLength(2)
  })

  it('can be told what to wear, for previews', () => {
    chooseWearing('bobble-hat', withWorlds([1]))
    render(
      <>
        <Pip title="Bare" wear={null} />
        <Pip title="Scarf" wear="forest-scarf" />
      </>,
    )
    expect(screen.getByRole('img', { name: 'Bare' })).not.toHaveAttribute('data-wearing')
    expect(screen.getByRole('img', { name: 'Scarf, wearing the forest scarf' })).toHaveAttribute('data-wearing', 'forest-scarf')
  })
})

describe('the wardrobe on the badges page', () => {
  function renderBadges() {
    render(
      <MemoryRouter initialEntries={['/badges']}>
        <App />
      </MemoryRouter>,
    )
    return screen.getByRole('list', { name: "Pip's wardrobe" })
  }
  const row = (picker: HTMLElement, id: string) => picker.querySelector(`[data-item="${id}"]`) as HTMLElement

  it('shows every item locked for a new player, with the badge that unlocks it', () => {
    const picker = renderBadges()
    expect(screen.getByText(`0 of ${WARDROBE.length} unlocked`)).toBeInTheDocument()
    expect(within(picker).getAllByRole('listitem')).toHaveLength(WARDROBE.length + 1)
    expect(row(picker, 'nothing')).toHaveAttribute('data-state', 'wearing')
    expect(within(row(picker, 'nothing')).getByText('Wearing')).toBeInTheDocument()
    // A locked item has no Wear button, and says which badge unlocks it.
    expect(within(picker).queryByRole('button', { name: /Wear/ })).toBeNull()
    expect(row(picker, 'bobble-hat')).toHaveTextContent(/Bobble hat.*Earn the Penguin Island badge.*Locked/)
    expect(row(picker, 'cave-helmet')).toHaveTextContent(/Cave helmet.*Earn the Command Caves badge.*Locked/)
    // The secret item is not named.
    expect(row(picker, 'party-hat')).toHaveTextContent(/\?\?\?.*Unlocked by a secret badge.*Locked/)
    expect(within(picker).queryByText(/Party hat/)).toBeNull()
    expect(screen.getByText('Just Pip')).toBeInTheDocument()
  })

  it('lets the player choose an unlocked item, and every Pip on the page puts it on', () => {
    save(withWorlds([1]))
    const picker = renderBadges()
    expect(screen.getByText(`1 of ${WARDROBE.length} unlocked`)).toBeInTheDocument()
    expect(row(picker, 'bobble-hat')).toHaveTextContent('From the Penguin Island badge.')
    fireEvent.click(within(picker).getByRole('button', { name: 'Wear the bobble hat' }))
    expect(row(picker, 'bobble-hat')).toHaveAttribute('data-state', 'wearing')
    expect(within(picker).queryByRole('button', { name: 'Wear the bobble hat' })).toBeNull()
    expect(within(picker).getByRole('button', { name: 'Wear nothing' })).toBeInTheDocument()
    expect(screen.getByText('Pip in the bobble hat')).toBeInTheDocument()
    expect(loadWearing()).toBe('bobble-hat')
    // The large Pip and the top menu's Pip wear it too.
    const pips = document.querySelectorAll('svg[role="img"][data-wearing="bobble-hat"]')
    expect(pips.length).toBeGreaterThan(1)
  })

  it('Nothing takes it off again', () => {
    save(withWorlds([1]))
    chooseWearing('bobble-hat', withWorlds([1]))
    const picker = renderBadges()
    expect(row(picker, 'bobble-hat')).toHaveAttribute('data-state', 'wearing')
    fireEvent.click(within(picker).getByRole('button', { name: 'Wear nothing' }))
    expect(loadWearing()).toBeNull()
    // Only the previews in the list still show a hat: the bobble hat's own row.
    expect(document.querySelectorAll('svg[data-wearing="bobble-hat"]')).toHaveLength(1)
  })

  it('names the secret item once its badge is found', () => {
    save(withWorlds([], ['chaos-penguin']))
    const picker = renderBadges()
    expect(within(picker).getByRole('button', { name: 'Wear the party hat' })).toBeEnabled()
  })

  it('Pip keeps the item on other pages', () => {
    save(withWorlds([1]))
    chooseWearing('bobble-hat', withWorlds([1]))
    render(
      <MemoryRouter initialEntries={['/map']}>
        <App />
      </MemoryRouter>,
    )
    expect(screen.getAllByRole('img', { name: /wearing the bobble hat/ }).length).toBeGreaterThan(0)
  })
})
