import { act, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { App } from '../App'
import { LEVELS, getLevelsByWorld } from '../content/levels'
import { routeOf } from '../pageViews'
import { SITE_URL } from '../site'
import {
  CERTIFICATE_TITLE,
  NOT_AN_EXAM,
  certificateData,
  certificateDate,
  certificateEarned,
  certificateShareText,
  cleanName,
  linkedInUrl,
  loadCertificateName,
  releasedWorlds,
  saveCertificateName,
} from './certificate'
import { defaultProgress, type Progress } from './progress'
import { clearSavedData } from './savedData'

const TODAY = new Date(2026, 11, 9, 12)

function allCleared(clearedAt: Record<string, string> = {}): Progress {
  return {
    ...defaultProgress(),
    introSeen: true,
    completed: Object.fromEntries(LEVELS.map((level) => [level.id, true as const])),
    clearedAt,
  }
}

function save(progress: Progress) {
  localStorage.setItem('plq.progress', JSON.stringify(progress))
}

const fillText = vi.fn()
const originalGetContext = HTMLCanvasElement.prototype.getContext
const originalToBlob = HTMLCanvasElement.prototype.toBlob

beforeEach(() => {
  localStorage.clear()
  fillText.mockReset()
  HTMLCanvasElement.prototype.getContext = (() => ({
    fillRect() {},
    fillText,
    measureText: (t: string) => ({ width: t.length * 10 }),
    imageSmoothingEnabled: true,
  })) as unknown as HTMLCanvasElement['getContext']
})
afterEach(() => {
  HTMLCanvasElement.prototype.getContext = originalGetContext
  HTMLCanvasElement.prototype.toBlob = originalToBlob
  vi.restoreAllMocks()
})

describe('earning the certificate', () => {
  it('is not earned by a new player', () => {
    expect(certificateEarned(defaultProgress())).toBe(false)
    expect(certificateData(defaultProgress(), 'Ada', TODAY)).toBeNull()
  })

  it('is earned when every released world is finished', () => {
    expect(certificateEarned(allCleared())).toBe(true)
  })

  it('is not earned with one level left', () => {
    const progress = allCleared()
    delete progress.completed[LEVELS[LEVELS.length - 1].id]
    expect(certificateEarned(progress)).toBe(false)
  })

  it('is not earned by skipping ahead', () => {
    expect(certificateEarned({ ...defaultProgress(), skippedTo: 3 })).toBe(false)
  })

  it('lists only worlds that have levels, with how far the player is', () => {
    const worlds = releasedWorlds(defaultProgress())
    expect(worlds.length).toBeGreaterThan(0)
    for (const world of worlds) {
      expect(world.total).toBe(getLevelsByWorld(world.num).length)
      expect(world.total).toBeGreaterThan(0)
      expect(world.cleared).toBe(0)
      expect(world.done).toBe(false)
    }
    expect(releasedWorlds(allCleared()).every((w) => w.done)).toBe(true)
  })
})

describe('the date', () => {
  it('is the day the last level was cleared', () => {
    const progress = allCleared({
      [LEVELS[0].id]: '2026-11-02T10:00:00.000Z',
      [LEVELS[1].id]: '2026-12-05T10:00:00.000Z',
      [LEVELS[2].id]: '2026-11-20T10:00:00.000Z',
    })
    expect(certificateDate(progress, TODAY).toISOString()).toBe('2026-12-05T10:00:00.000Z')
    expect(certificateData(progress, 'Ada', TODAY)?.date).toBe('5 DEC 2026')
    expect(certificateData(progress, 'Ada', TODAY)?.issueMonth).toBe('December 2026')
  })

  it('is today when no level has a date (an older save)', () => {
    expect(certificateDate(allCleared(), TODAY)).toBe(TODAY)
    expect(certificateData(allCleared(), 'Ada', TODAY)?.date).toBe('9 DEC 2026')
  })
})

describe('the name', () => {
  it('is tidied: one line, single spaces, at most 40 characters', () => {
    expect(cleanName('  Ada   Lovelace')).toBe('Ada Lovelace')
    expect(cleanName('Ada\nLovelace\t!')).toBe('Ada Lovelace !')
    expect(cleanName('x'.repeat(60))).toHaveLength(40)
    // A space being typed at the end is kept, so the next word can follow.
    expect(cleanName('Ada ')).toBe('Ada ')
  })

  it('is saved under plq.certificate and read back', () => {
    saveCertificateName('Ada Lovelace')
    expect(JSON.parse(localStorage.getItem('plq.certificate') ?? '{}')).toEqual({ version: 1, name: 'Ada Lovelace' })
    expect(loadCertificateName()).toBe('Ada Lovelace')
  })

  it('an empty name removes the saved one', () => {
    saveCertificateName('Ada')
    saveCertificateName('  ')
    expect(localStorage.getItem('plq.certificate')).toBeNull()
    expect(loadCertificateName()).toBe('')
  })

  it('damaged saved data gives an empty name', () => {
    localStorage.setItem('plq.certificate', 'not json')
    expect(loadCertificateName()).toBe('')
    localStorage.setItem('plq.certificate', JSON.stringify({ version: 1, name: 7 }))
    expect(loadCertificateName()).toBe('')
  })

  it('Clear my saved data removes it', () => {
    saveCertificateName('Ada')
    clearSavedData()
    expect(loadCertificateName()).toBe('')
  })
})

describe('what the certificate says', () => {
  it('names the player, every finished world and the date, and says it is not an exam', () => {
    const data = certificateData(allCleared(), ' Ada Lovelace ', TODAY)
    if (!data) throw new Error('expected a certificate')
    expect(data.name).toBe('Ada Lovelace')
    expect(data.worlds.map((w) => w.num)).toEqual(releasedWorlds(allCleared()).map((w) => w.num))
    expect(data.caption).toContain('Certificate of completion.')
    expect(data.caption).toContain('Ada Lovelace finished every world of Pixel Linux Quest')
    for (const world of data.worlds) expect(data.caption).toContain(`World ${world.num}, ${world.name}`)
    expect(data.caption).toContain('Finished on 9 December 2026.')
    expect(data.alt).toContain(data.caption)
    expect(data.alt).toContain('It is not an exam')
    expect(NOT_AN_EXAM).toMatch(/certificate of completion/)
    expect(data.fileName).toBe('pixel-linux-quest-certificate.png')
  })

  it('has no em dashes', () => {
    const data = certificateData(allCleared(), 'Ada', TODAY)
    expect(`${data?.alt}${NOT_AN_EXAM}${CERTIFICATE_TITLE}${certificateShareText(3)}`).not.toMatch(/—|–/)
  })

  it('the share text does not include the name', () => {
    expect(certificateShareText(3)).toBe(
      `I finished all 3 worlds of Pixel Linux Quest and earned my certificate of completion! Learn Linux in your browser: ${SITE_URL}`,
    )
  })
})

describe('the LinkedIn link', () => {
  it('opens the add certification form for the Pixel Linux Quest page', () => {
    const url = new URL(linkedInUrl(new Date(2026, 11, 5)))
    expect(url.origin + url.pathname).toBe('https://www.linkedin.com/profile/add')
    expect(Object.fromEntries(url.searchParams)).toEqual({
      startTask: 'CERTIFICATION_NAME',
      name: 'Pixel Linux Quest, Certificate of Completion',
      organizationId: '147080670',
      issueYear: '2026',
      issueMonth: '12',
      certUrl: SITE_URL,
    })
  })

  it('never holds the player’s name', () => {
    const data = certificateData(allCleared(), 'Zebedee Quux', TODAY)
    expect(data?.linkedInUrl).not.toMatch(/Zebedee|Quux/)
  })
})

describe('the certificate page', () => {
  function renderAt(path: string) {
    render(
      <MemoryRouter initialEntries={[path]}>
        <App />
      </MemoryRouter>,
    )
  }

  it('is a counted page', () => {
    expect(routeOf('/certificate')).toBe('/certificate')
  })

  it('before every world is finished: how far each world is, and no certificate', () => {
    renderAt('/certificate')
    expect(screen.getByRole('heading', { name: 'Certificate' })).toBeInTheDocument()
    expect(screen.getByText(/Finish every world to earn your certificate of completion/)).toBeInTheDocument()
    expect(screen.getByText('World 1, Penguin Island')).toBeInTheDocument()
    expect(screen.getAllByText(/0 of \d+ levels cleared/).length).toBeGreaterThan(0)
    expect(screen.queryByLabelText('Your name on the certificate')).toBeNull()
    expect(screen.queryByRole('button', { name: 'Save image' })).toBeNull()
    expect(screen.getByText(NOT_AN_EXAM)).toBeInTheDocument()
  })

  it('the map shows the certificate card only once it is earned', () => {
    renderAt('/map')
    expect(screen.queryByRole('link', { name: 'Get certificate' })).toBeNull()
  })

  it('the map links to the certificate when it is earned', () => {
    save(allCleared())
    renderAt('/map')
    expect(screen.getByRole('link', { name: 'Get certificate' })).toHaveAttribute('href', '/certificate')
  })

  it('asks for a name first: no Save image, share or LinkedIn button until one is typed', () => {
    save(allCleared())
    renderAt('/certificate')
    expect(screen.getByLabelText('Your name on the certificate')).toHaveValue('')
    expect(screen.getByText('Type your name above to finish your certificate.')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Save image' })).toBeNull()
    expect(screen.queryByRole('link', { name: /Add to LinkedIn/ })).toBeNull()
    expect(screen.getByText(/kept only in this browser. It is never sent anywhere/)).toBeInTheDocument()
  })

  it('draws the certificate with the typed name, the worlds, and the not-an-exam line', () => {
    save(allCleared())
    renderAt('/certificate')
    fireEvent.change(screen.getByLabelText('Your name on the certificate'), { target: { value: 'Ada Lovelace' } })
    const img = screen.getByRole('img', { name: /Certificate of completion\. Ada Lovelace finished every world/ })
    expect(img.tagName).toBe('CANVAS')
    expect(img).toHaveAttribute('width', '1200')
    expect(img).toHaveAttribute('height', '630')
    const at = [expect.any(Number), expect.any(Number)]
    expect(fillText).toHaveBeenCalledWith('CERTIFICATE OF COMPLETION', ...at)
    expect(fillText).toHaveBeenCalledWith('Ada Lovelace', ...at)
    expect(fillText).toHaveBeenCalledWith('WORLD 1  PENGUIN ISLAND', ...at)
    expect(fillText).toHaveBeenCalledWith('WORLD 3  FILE FOREST', ...at)
    expect(fillText).toHaveBeenCalledWith('A CERTIFICATE OF COMPLETION, NOT AN EXAM', ...at)
    expect(loadCertificateName()).toBe('Ada Lovelace')
    expect(screen.getByText(NOT_AN_EXAM)).toBeInTheDocument()
  })

  it('remembers the name on the next visit', () => {
    save(allCleared())
    saveCertificateName('Ada Lovelace')
    renderAt('/certificate')
    expect(screen.getByLabelText('Your name on the certificate')).toHaveValue('Ada Lovelace')
    expect(screen.getByRole('button', { name: 'Save image' })).toBeInTheDocument()
  })

  it('Save image downloads a PNG', async () => {
    save(allCleared())
    saveCertificateName('Ada Lovelace')
    HTMLCanvasElement.prototype.toBlob = function (cb: BlobCallback) {
      cb(new Blob(['png'], { type: 'image/png' }))
    }
    const createObjectURL = vi.fn(() => 'blob:certificate')
    Object.defineProperty(URL, 'createObjectURL', { value: createObjectURL, configurable: true })
    Object.defineProperty(URL, 'revokeObjectURL', { value: vi.fn(), configurable: true })
    const clicked: string[] = []
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      clicked.push(this.download)
    })
    renderAt('/certificate')
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Save image' }))
    })
    expect(clicked).toEqual(['pixel-linux-quest-certificate.png'])
  })

  it('says so when the image cannot be saved', async () => {
    save(allCleared())
    saveCertificateName('Ada Lovelace')
    HTMLCanvasElement.prototype.toBlob = function (cb: BlobCallback) {
      cb(null)
    }
    renderAt('/certificate')
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Save image' }))
    })
    expect(screen.getByRole('alert')).toHaveTextContent('Could not save the image. Try a screenshot instead.')
  })

  it('Share copies text without the name', async () => {
    save(allCleared())
    saveCertificateName('Zebedee Quux')
    const writeText = vi.fn((_text: string) => Promise.resolve())
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
    renderAt('/certificate')
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Share' }))
    })
    expect(writeText).toHaveBeenCalledTimes(1)
    expect(writeText.mock.calls[0][0]).toContain('certificate of completion')
    expect(writeText.mock.calls[0][0]).not.toMatch(/Zebedee/)
  })

  it('Add to LinkedIn opens LinkedIn’s form in a new tab, and the details to type are listed', () => {
    save(allCleared({ [LEVELS[0].id]: '2026-12-05T10:00:00.000Z' }))
    saveCertificateName('Ada Lovelace')
    renderAt('/certificate')
    const link = screen.getByRole('link', { name: 'Add to LinkedIn (opens in a new tab)' })
    expect(link).toHaveAttribute('target', '_blank')
    expect(link.getAttribute('href')).toMatch(/^https:\/\/www\.linkedin\.com\/profile\/add\?startTask=CERTIFICATION_NAME&/)
    expect(link.getAttribute('href')).toContain('organizationId=147080670')
    expect(link.getAttribute('href')).not.toContain('Ada')
    expect(screen.getByText(CERTIFICATE_TITLE)).toBeInTheDocument()
    expect(screen.getByText('Issuing organization')).toBeInTheDocument()
    expect(screen.getByText('December 2026')).toBeInTheDocument()
  })
})
