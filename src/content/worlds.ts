import type { IconName } from '../components/iconData'

export type World = {
  num: number
  name: string
  /** Shown on the world map. */
  topic: string
  /** How many levels this world has (for map progress pips). */
  levelCount: number
  /** The world's colour, used wherever the world shows up. */
  color: string
  /** The world's pixel icon (src/components/Icon.tsx). */
  icon: IconName
}

export const WORLDS: World[] = [
  {
    num: 1,
    name: 'Penguin Island',
    topic: 'What Linux is, the big distro families, and what happens when a machine boots.',
    levelCount: 3,
    color: '#41a6f6',
    icon: 'island',
  },
  {
    num: 2,
    name: 'Command Caves',
    topic: 'Your first commands, moving around, and finding help with man pages.',
    levelCount: 5,
    color: '#ef7d57',
    icon: 'cave',
  },
  {
    num: 3,
    name: 'File Forest',
    topic: 'Copy, move and delete files, read logs, find lost files and lock them with permissions. Ends with a boss level.',
    levelCount: 7,
    color: '#38b764',
    icon: 'tree',
  },
  {
    num: 4,
    name: 'Process Peaks',
    topic: 'Running programs, jobs, and your user environment.',
    levelCount: 4,
    color: '#b13e53',
    icon: 'peak',
  },
  {
    num: 5,
    name: 'Text Tundra',
    topic: 'Editors, grep, pipes and bending text to your will.',
    levelCount: 4,
    color: '#73eff7',
    icon: 'snow',
  },
  {
    num: 6,
    name: 'Script Castle',
    topic: 'Bash scripts, networking and security. The final boss lives here.',
    levelCount: 4,
    color: '#ffcd75',
    icon: 'castle',
  },
]

export function getWorld(num: number): World | undefined {
  return WORLDS.find((w) => w.num === num)
}
