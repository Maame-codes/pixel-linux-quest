// The roadmap page (/roadmap): where Pixel Linux Quest is going.
// Only the Beginner tier of the Linux path exists today. Everything else is
// "coming later": no dates, and no promises about certificates.

import type { IconName } from '../components/iconData'

export type RoadmapState = 'available' | 'later'

export type RoadmapStop = {
  id: string
  name: string
  state: RoadmapState
  /** One or two plain sentences. */
  about: string
  /** Topics, shown as a short list under the text. */
  topics?: readonly string[]
  icon: IconName
  /** A colour from the palette (tokens.css). */
  colour: string
}

export type RoadmapPath = {
  id: string
  title: string
  line: string
  stops: readonly RoadmapStop[]
}

export const ROADMAP: readonly RoadmapPath[] = [
  {
    id: 'linux',
    title: 'The Linux path',
    line: 'Three tiers, one after the other.',
    stops: [
      {
        id: 'beginner',
        name: 'Beginner',
        state: 'available',
        about: 'The six worlds on the map, from Penguin Island to Script Castle. No experience needed.',
        icon: 'island',
        colour: '#41a6f6',
      },
      {
        id: 'intermediate',
        name: 'Intermediate',
        state: 'later',
        about: 'The next step for players who have finished the six worlds.',
        icon: 'peak',
        colour: '#ef7d57',
      },
      {
        id: 'professional',
        name: 'Professional',
        state: 'later',
        about: 'Linux the way it is used at work.',
        icon: 'castle',
        colour: '#ffcd75',
      },
    ],
  },
  {
    id: 'after',
    title: 'After the Linux path',
    line: 'Two more roadmaps that build on Linux.',
    stops: [
      {
        id: 'devops',
        name: 'DevOps Engineer roadmap',
        state: 'later',
        about: 'The tools used to build, ship and run software.',
        topics: ['Git', 'Bash scripting', 'Docker', 'CI/CD', 'The cloud'],
        icon: 'cab',
        colour: '#38b764',
      },
      {
        id: 'sre',
        name: 'SRE roadmap',
        state: 'later',
        about: 'SRE is short for site reliability engineering: keeping systems running well.',
        icon: 'star',
        colour: '#73eff7',
      },
    ],
  },
]

export const STATE_TEXT: Record<RoadmapState, string> = {
  available: 'Available now',
  later: 'Coming later',
}
