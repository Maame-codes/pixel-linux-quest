import { describe, expect, it } from 'vitest'

import { BRICK_TIPS, BUG_TIPS, FISHING_TIPS, GENERAL_TIPS, SNAKE_TIPS } from '../arcade/tips'
import { crashShareText, worldShareText } from '../game/share'
import { GLOSSARY } from './glossary'
import { INTRO_SCENES } from './intro'
import { LEVELS } from './levels'
import { PRACTICE_TASKS } from './practice'
import { WORLDS } from './worlds'

// CLAUDE.md: no em dashes in any on-screen text. En dashes are blocked too.
// The dashes are written as escapes here so this file never trips itself.
const EM = '—'
const EN = '–'
const DASH = new RegExp(`[${EM}${EN}]`)

// The same dashes spelled as an escape or an HTML entity in the source.
const SPELLED = /\\u201[34]|\\u\{201[34]\}|\\x\{?201[34]|&mdash;|&ndash;|&#821[12];|&#x201[34];/i

/** Every string inside a value, with the path that leads to it. */
function strings(value: unknown, path: string, out: [string, string][] = [], seen = new Set<object>()) {
  if (typeof value === 'string') out.push([path, value])
  else if (value && typeof value === 'object' && !seen.has(value)) {
    seen.add(value)
    for (const [key, child] of Object.entries(value)) strings(child, `${path}.${key}`, out, seen)
  }
  return out
}

function dashed(texts: [string, string][]): string[] {
  return texts.filter(([, text]) => DASH.test(text)).map(([path, text]) => `${path}: ${text.slice(0, 80)}`)
}

describe('no em or en dashes on screen', () => {
  it('finds dashes when they are there', () => {
    expect(dashed(strings({ a: [`one ${EM} two`], b: { c: `1${EN}3` }, d: 'fine - really' }, 'x'))).toHaveLength(2)
    expect(SPELLED.test('\\u2014')).toBe(true)
    expect(SPELLED.test('&ndash;')).toBe(true)
  })

  // Lesson pages, quiz questions, objectives, hints, answers and the files a
  // level starts with, practice tasks, the intro story, tips and share text.
  it('content data has none', () => {
    const content = {
      levels: Object.fromEntries(LEVELS.map((level) => [level.id, level])),
      practice: Object.fromEntries(PRACTICE_TASKS.map((task) => [task.id, task])),
      intro: Object.fromEntries(INTRO_SCENES.map((scene) => [scene.id, scene])),
      worlds: WORLDS,
      glossary: GLOSSARY,
      tips: { GENERAL_TIPS, SNAKE_TIPS, BUG_TIPS, BRICK_TIPS, FISHING_TIPS },
      share: {
        destroyed: crashShareText('sudo rm -rf /*', 'destroyed'),
        frozen: crashShareText(':(){ :|:& };:', 'frozen'),
        worlds: WORLDS.map((world) => worldShareText(world.name)),
      },
    }
    expect(dashed(strings(content, 'content'))).toEqual([])
  })

  // Text written straight into components, Pip's lines, error messages, man
  // pages and anything added later: no source file may hold a dash at all.
  it('source files have none', () => {
    const sources = {
      ...import.meta.glob<string>('/src/**/*.{ts,tsx}', { query: '?raw', import: 'default', eager: true }),
      ...import.meta.glob<string>('/index.html', { query: '?raw', import: 'default', eager: true }),
    }
    const files = Object.entries(sources).filter(([file]) => !/\.test\.tsx?$/.test(file))
    expect(files.length).toBeGreaterThan(100)
    expect(files.map(([file]) => file)).toContain('/index.html')

    const found: string[] = []
    for (const [file, source] of files) {
      source.split('\n').forEach((line, i) => {
        if (DASH.test(line) || SPELLED.test(line)) found.push(`${file}:${i + 1}: ${line.trim().slice(0, 80)}`)
      })
    }
    expect(found).toEqual([])
  })
})
