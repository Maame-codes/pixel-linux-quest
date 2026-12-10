import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { getLevelsByWorld } from '../content/levels'
import { ProgressProvider } from '../game/ProgressContext'
import { BadgesPage } from './BadgesPage'
import { WorldCardPage } from './WorldCardPage'

const originalGetContext = HTMLCanvasElement.prototype.getContext

beforeEach(() => {
  localStorage.clear()
  HTMLCanvasElement.prototype.getContext = (() => ({
    fillRect() {},
    fillText() {},
    measureText: (t: string) => ({ width: t.length * 10 }),
    imageSmoothingEnabled: true,
  })) as unknown as HTMLCanvasElement['getContext']
})
afterEach(() => {
  HTMLCanvasElement.prototype.getContext = originalGetContext
})

/** Save a game with these worlds cleared, every level on 20 November 2026. */
function clearWorlds(worlds: number[], skippedTo?: number) {
  const ids = worlds.flatMap((w) => getLevelsByWorld(w).map((l) => l.id))
  localStorage.setItem(
    'plq.progress',
    JSON.stringify({
      version: 2,
      completed: Object.fromEntries(ids.map((id) => [id, true])),
      clearedAt: Object.fromEntries(ids.map((id) => [id, '2026-11-20T12:00:00.000Z'])),
      introSeen: true,
      secrets: {},
      bonusXp: 0,
      ...(skippedTo ? { skippedTo } : {}),
    }),
  )
}

function open(path: string) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <ProgressProvider>
        <Routes>
          <Route path="/card/:world" element={<WorldCardPage />} />
          <Route path="/badges" element={<BadgesPage />} />
        </Routes>
      </ProgressProvider>
    </MemoryRouter>,
  )
}

describe('the world card page', () => {
  it('shows the card of a cleared world again, dated the day it was finished', () => {
    clearWorlds([1, 2])
    open('/card/2')
    expect(screen.getByRole('heading', { level: 1, name: 'Command Caves card' })).toBeInTheDocument()
    expect(
      screen.getByRole('img', { name: /World complete card: World 2, Command Caves\..*Finished on 20 November 2026/ }),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Save image' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Share' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Back to badges' })).toHaveAttribute('href', '/badges')
  })

  it('shows no card for a world that is not cleared, also after skipping ahead', () => {
    clearWorlds([1], 3)
    open('/card/2')
    expect(screen.queryByRole('img', { name: /World complete card/ })).not.toBeInTheDocument()
    expect(screen.getByText(/Clear every level of Command Caves to get its card/)).toBeInTheDocument()
    expect(screen.getByText(/You have cleared 0 of 5 so far/)).toBeInTheDocument()
  })

  it('says so for a world with no levels yet, or an address that is no world', () => {
    for (const path of ['/card/6', '/card/9', '/card/banana']) {
      if (path === '/card/6' && getLevelsByWorld(6).length > 0) continue
      open(path)
    }
    expect(screen.getAllByText('There is no card for this world yet.').length).toBeGreaterThanOrEqual(2)
  })

  it('never calls the card a certificate', () => {
    clearWorlds([1])
    open('/card/1')
    expect(document.body.textContent).not.toMatch(/certif/i)
  })
})

describe('the badges page', () => {
  it('links to the card of every earned world badge, and only those', () => {
    clearWorlds([1, 2])
    open('/badges')
    expect(screen.getByRole('link', { name: 'View card for Penguin Island' })).toHaveAttribute('href', '/card/1')
    expect(screen.getByRole('link', { name: 'View card for Command Caves' })).toHaveAttribute('href', '/card/2')
    expect(screen.queryByRole('link', { name: 'View card for File Forest' })).not.toBeInTheDocument()
  })
})
