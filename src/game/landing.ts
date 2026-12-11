import { getLevel, getLevelsByWorld, LEVELS } from '../content/levels'
import { WORLDS, type World } from '../content/worlds'
import { completedCount, nextPlayableLevel, type Progress } from './progress'
import { currentWorld } from './worldTrail'

// The first page ("/"): every number, count and status on it, worked out from
// the content and the visitor's progress, so nothing on the page goes stale.

const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve']

/** A small number as a word ("three"); a larger one stays in figures. */
export function numberWord(n: number): string {
  return WORDS[n] ?? String(n)
}

const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)
const levels = (n: number) => `${n} ${n === 1 ? 'level' : 'levels'}`

/** Worlds that have levels to play today. */
export function openWorlds(): World[] {
  return WORLDS.filter((world) => getLevelsByWorld(world.num).length > 0)
}

export type LandingNumber = { value: number; label: string }

/** The numbers strip: levels live, worlds on the map, things to install. */
export function landingNumbers(): LandingNumber[] {
  return [
    { value: LEVELS.length, label: LEVELS.length === 1 ? 'level live' : 'levels live' },
    { value: WORLDS.length, label: WORLDS.length === 1 ? 'world on the map' : 'worlds on the map' },
    // The site runs in the browser: there is nothing to install.
    { value: 0, label: 'things to install' },
  ]
}

/** "Six worlds, one trail. Three are open now." */
export function journeyLine(): string {
  const open = openWorlds().length
  return `${capital(numberWord(WORLDS.length))} worlds, one trail. ${capital(numberWord(open))} ${open === 1 ? 'is' : 'are'} open now.`
}

export type JourneyStop = {
  world: World
  /** Does the world have levels to play today? */
  open: boolean
  /** "World 1 · 3 levels" or "World 4 · being built". */
  meta: string
  /** Pip stands here: the visitor's current world, World 1 on a first visit. */
  here: boolean
  /** Is the line that leads on from this world green? It is between open worlds. */
  lineOpen: boolean
}

/** Every world as a stop on the landing page's trail, in order. */
export function journeyStops(p: Progress): JourneyStop[] {
  const here = currentWorld(p)
  return WORLDS.map((world, i) => {
    const count = getLevelsByWorld(world.num).length
    const next = WORLDS[i + 1]
    return {
      world,
      open: count > 0,
      meta: `World ${world.num} · ${count > 0 ? levels(count) : 'being built'}`,
      here: world.num === here,
      lineOpen: count > 0 && next !== undefined && getLevelsByWorld(next.num).length > 0,
    }
  })
}

export type StartAction = {
  /** Has this visitor played before (cleared a level or skipped ahead)? */
  returning: boolean
  /** The words on the button: "Press start" or "Continue level 3". */
  label: string
  /** Under the button for a returning learner: where the button goes. */
  detail: string | null
  to: string
}

/**
 * The main button. A first visit gets "Press start" (the intro story, or the
 * map once the story has been seen). A returning learner gets "Continue" with
 * the level they are on, and the map when every open level is cleared.
 */
export function startAction(p: Progress): StartAction {
  const returning = completedCount(p) > 0 || p.skippedTo > 0
  if (!returning) return { returning, label: 'Press start', detail: null, to: p.introSeen ? '/map' : '/intro' }
  const id = nextPlayableLevel(p)
  const level = id ? getLevel(id) : undefined
  if (!level) return { returning, label: 'Continue to the map', detail: 'You have cleared every open level.', to: '/map' }
  const world = WORLDS.find((w) => w.num === level.world)
  const number = getLevelsByWorld(level.world).findIndex((l) => l.id === level.id) + 1
  return {
    returning,
    label: `Continue level ${number}`,
    detail: `${world ? world.name : `World ${level.world}`}, level ${number}: ${level.title}`,
    to: `/level/${level.id}`,
  }
}
