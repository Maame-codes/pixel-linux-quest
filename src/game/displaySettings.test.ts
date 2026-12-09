import { beforeEach, describe, expect, it } from 'vitest'

import { reloadSettings, setSetting, TEXT_SIZES } from '../arcade/settings'
import { applyDisplaySettings, keepDisplaySettingsApplied } from './displaySettings'
import { clearSavedData } from './savedData'

function attrs(el: HTMLElement) {
  return { size: el.getAttribute('data-text-size'), motion: el.getAttribute('data-motion') }
}

describe('applyDisplaySettings', () => {
  it('writes the text size and reduce motion on the element', () => {
    const el = document.createElement('html')
    applyDisplaySettings({ textSize: 'large', reduceMotion: true }, el)
    expect(attrs(el)).toEqual({ size: 'large', motion: 'reduce' })
    applyDisplaySettings({ textSize: 'xlarge', reduceMotion: false }, el)
    expect(attrs(el)).toEqual({ size: 'xlarge', motion: null })
    applyDisplaySettings({ textSize: 'normal', reduceMotion: false }, el)
    expect(attrs(el)).toEqual({ size: null, motion: null })
  })
})

describe('keepDisplaySettingsApplied', () => {
  beforeEach(() => {
    localStorage.clear()
    reloadSettings()
  })

  it('applies the saved settings, follows changes and stops when asked', () => {
    localStorage.setItem('plq.settings', JSON.stringify({ textSize: 'large' }))
    reloadSettings()
    const el = document.createElement('html')
    const stop = keepDisplaySettingsApplied(el)
    expect(attrs(el)).toEqual({ size: 'large', motion: null })
    setSetting('reduceMotion', true)
    setSetting('textSize', 'xlarge')
    expect(attrs(el)).toEqual({ size: 'xlarge', motion: 'reduce' })
    clearSavedData()
    expect(attrs(el)).toEqual({ size: null, motion: null })
    stop()
    setSetting('textSize', 'large')
    expect(attrs(el)).toEqual({ size: null, motion: null })
  })
})

describe('the script in index.html (before the first paint)', () => {
  const html = Object.values(import.meta.glob<string>('/index.html', { query: '?raw', import: 'default', eager: true }))[0] ?? ''
  const script = /<script>([\s\S]*?)<\/script>/.exec(html)?.[1] ?? ''

  /** Run the script against a pretend page with `saved` under plq.settings. */
  function run(saved: string | null, storageWorks = true) {
    const el = document.createElement('html')
    const storage = {
      getItem: (key: string) => {
        if (!storageWorks) throw new Error('blocked')
        return key === 'plq.settings' ? saved : null
      },
    }
    new Function('localStorage', 'document', script)(storage, { documentElement: el })
    return attrs(el)
  }

  it('is there', () => {
    expect(script).toContain('plq.settings')
  })

  it('does the same as applyDisplaySettings for every text size, with motion on and off', () => {
    for (const textSize of TEXT_SIZES) {
      for (const reduceMotion of [true, false]) {
        const el = document.createElement('html')
        applyDisplaySettings({ textSize, reduceMotion }, el)
        expect(run(JSON.stringify({ textSize, reduceMotion }))).toEqual(attrs(el))
      }
    }
  })

  it('leaves the page alone with nothing saved, broken data or blocked storage', () => {
    const plain = { size: null, motion: null }
    expect(run(null)).toEqual(plain)
    expect(run('{not json')).toEqual(plain)
    expect(run('null')).toEqual(plain)
    expect(run(JSON.stringify({ textSize: 'huge', reduceMotion: 'yes' }))).toEqual(plain)
    expect(run(JSON.stringify({ textSize: 'xlarge' }), false)).toEqual(plain)
  })
})
