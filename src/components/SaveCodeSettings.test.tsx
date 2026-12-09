import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { ProgressProvider, useProgress } from '../game/ProgressContext'
import { readProgress, completedCount } from '../game/progress'
import { makeSaveCode, PROBLEM_TEXT, readSaveCode } from '../game/saveCode'
import { SettingsMenu } from './SettingsMenu'

const PROGRESS = JSON.stringify({
  version: 1,
  completed: { 'w1-l1-what-is-linux': true, 'w1-l2-distro-families': true, 'w1-l3-how-it-boots': true },
  introSeen: true,
  secrets: {},
  bonusXp: 0,
  skippedTo: 0,
})
const CODE = makeSaveCode({ 'plq.progress': PROGRESS })

function Cleared() {
  const { progress } = useProgress()
  return <p>cleared: {completedCount(progress)}</p>
}

/** The same save after the migration to the current format. */
const MIGRATED = JSON.stringify(readProgress(PROGRESS))

function openSettings() {
  render(
    <MemoryRouter>
      <ProgressProvider>
        <Cleared />
        <SettingsMenu />
      </ProgressProvider>
    </MemoryRouter>,
  )
  fireEvent.click(screen.getByRole('button', { name: 'Settings' }))
}

function paste(code: string) {
  fireEvent.click(screen.getByRole('button', { name: 'Import save code' }))
  fireEvent.change(screen.getByLabelText('Paste your save code'), { target: { value: code } })
  fireEvent.click(screen.getByRole('button', { name: 'Check code' }))
}

beforeEach(() => {
  localStorage.clear()
  vi.restoreAllMocks()
})

describe('save code in settings', () => {
  it('Export shows a code with the saved data and copies it', async () => {
    localStorage.setItem('plq.progress', PROGRESS)
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
    openSettings()

    fireEvent.click(screen.getByRole('button', { name: 'Export save code' }))
    const field = screen.getByLabelText(/Your save code/) as HTMLTextAreaElement
    expect(field).toHaveFocus()
    expect(field.readOnly).toBe(true)
    const read = readSaveCode(field.value)
    // The version 1 save was migrated when the page loaded it: the code holds the current format.
    expect(read.ok && read.data['plq.progress']).toBe(MIGRATED)

    fireEvent.click(screen.getByRole('button', { name: 'Copy' }))
    await waitFor(() => expect(screen.getByText('Copied.')).toBeInTheDocument())
    expect(writeText).toHaveBeenCalledWith(field.value)

    fireEvent.click(screen.getByRole('button', { name: 'Done' }))
    expect(screen.getByRole('button', { name: 'Export save code' })).toBeInTheDocument()
  })

  it('says so when the browser will not copy', async () => {
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: vi.fn().mockRejectedValue(new Error('blocked')) },
      configurable: true,
    })
    openSettings()
    fireEvent.click(screen.getByRole('button', { name: 'Export save code' }))
    fireEvent.click(screen.getByRole('button', { name: 'Copy' }))
    await waitFor(() => expect(screen.getByText(/Could not copy for you/)).toBeInTheDocument())
  })

  it('Import asks first, in the page, then loads the save', () => {
    const confirm = vi.spyOn(window, 'confirm')
    openSettings()
    expect(screen.getByText('cleared: 0')).toBeInTheDocument()

    paste(CODE)
    expect(screen.getByText(/This code holds 3 cleared levels/)).toBeInTheDocument()
    expect(screen.getByText(/It cannot be undone/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Yes, replace it' })).toHaveFocus()
    // Nothing is loaded until the player says yes.
    expect(localStorage.getItem('plq.progress')).not.toBe(PROGRESS)

    fireEvent.click(screen.getByRole('button', { name: 'Yes, replace it' }))
    expect(screen.getByText('Save code loaded. Welcome back!')).toBeInTheDocument()
    expect(screen.getByText('cleared: 3')).toBeInTheDocument()
    expect(localStorage.getItem('plq.progress')).toBe(MIGRATED)
    expect(confirm).not.toHaveBeenCalled()
  })

  it('Cancel at the confirm step changes nothing', () => {
    localStorage.setItem('plq.daily', '{"lastSolved":"2026-12-07","streak":4}')
    openSettings()
    paste(CODE)
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(screen.getByText('cleared: 0')).toBeInTheDocument()
    expect(localStorage.getItem('plq.daily')).toBe('{"lastSolved":"2026-12-07","streak":4}')
    expect(screen.getByRole('button', { name: 'Import save code' })).toBeInTheDocument()
  })

  it('refuses a broken code with a friendly message and changes nothing', () => {
    localStorage.setItem('plq.daily', '{"lastSolved":"2026-12-07","streak":4}')
    openSettings()

    paste(CODE.slice(0, -4))
    expect(screen.getByRole('alert')).toHaveTextContent(PROBLEM_TEXT.damaged)
    expect(screen.queryByRole('button', { name: 'Yes, replace it' })).toBeNull()
    expect(screen.getByLabelText('Paste your save code')).toHaveAttribute('aria-invalid', 'true')

    fireEvent.change(screen.getByLabelText('Paste your save code'), { target: { value: 'my progress please' } })
    expect(screen.queryByRole('alert')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Check code' }))
    expect(screen.getByRole('alert')).toHaveTextContent(PROBLEM_TEXT['not-a-code'])

    expect(localStorage.getItem('plq.daily')).toBe('{"lastSolved":"2026-12-07","streak":4}')
    expect(screen.getByText('cleared: 0')).toBeInTheDocument()
  })
})
