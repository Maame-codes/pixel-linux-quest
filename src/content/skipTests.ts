// Skip-ahead tests: a player who already knows some Linux can prove it and
// unlock World 2 or World 3 without clearing every earlier level. Each test
// covers the worlds being skipped: quiz questions for World 1 (which teaches
// ideas more than commands) and terminal tasks for World 2. Every item names the
// level that teaches it, so a missed item can point there.
//
// The questions are written for this test, and every fact must be true on a
// real Linux system. The terminal tasks come from the practice pool.

import { LEVELS } from './levels'
import { PRACTICE_TASKS, type PracticeTask } from './practice'
import type { QuizQuestion } from './types'

export type SkipQuestion = QuizQuestion & {
  /** The level that teaches this, for "topics to review". */
  levelId: string
}

export type SkipTask = {
  task: PracticeTask
  levelId: string
}

export type SkipTest = {
  /** The world this test unlocks. */
  target: number
  questions: SkipQuestion[]
  tasks: SkipTask[]
  /** Commands the terminal tasks may use. */
  commands: string[]
}

/** A test is passed with at most this many items missed. */
export const SKIP_MAX_MISSED = 1
/** Commands a terminal task allows before it counts as missed. */
export const SKIP_TASK_COMMANDS = 4

const KERNEL: SkipQuestion = {
  levelId: 'w1-l1-what-is-linux',
  prompt: 'What is the job of the kernel?',
  options: [
    'It draws the desktop wallpaper',
    'It talks to the hardware and shares it between programs',
    'It is the window you type commands into',
    'It downloads and installs new software',
  ],
  correct: 1,
  explain: 'The kernel is the core of the system. It manages the hardware and shares memory and processor time between programs.',
}

const GNU: SkipQuestion = {
  levelId: 'w1-l1-what-is-linux',
  prompt: 'Which project wrote many of the everyday tools, like ls and cp, that are used with the Linux kernel?',
  options: ['GRUB', 'BIOS', 'GNU', 'systemd'],
  correct: 2,
  explain: 'The GNU project wrote them, which is why the whole system is sometimes called GNU/Linux.',
}

const DISTRIBUTION: SkipQuestion = {
  levelId: 'w1-l2-distro-families',
  prompt: 'What is a Linux distribution?',
  options: [
    'A paid licence for the Linux kernel',
    'A kind of keyboard layout',
    'A website that hosts Linux forums',
    'The Linux kernel bundled with tools and programs, ready to install',
  ],
  correct: 3,
  explain: 'A distribution, or distro, packages the kernel with tools, programs and a way to install more software.',
}

const APT: SkipQuestion = {
  levelId: 'w1-l2-distro-families',
  prompt: 'Ubuntu belongs to the Debian family. Which tool installs software there?',
  options: ['apt', 'dnf', 'pacman', 'zypper'],
  correct: 0,
  explain: 'The Debian family uses apt. dnf belongs to the Red Hat family, pacman to Arch and zypper to SUSE.',
}

const BOOT_ORDER: SkipQuestion = {
  levelId: 'w1-l3-how-it-boots',
  prompt: 'In which order does a Linux machine start up?',
  options: [
    'Kernel, firmware, login, bootloader, init',
    'Bootloader, firmware, init, kernel, login',
    'Firmware, bootloader, kernel, init, login',
    'Login, init, kernel, bootloader, firmware',
  ],
  correct: 2,
  explain: 'The firmware starts the bootloader, the bootloader loads the kernel, the kernel starts init, and init brings up the login.',
}

const INIT: SkipQuestion = {
  levelId: 'w1-l3-how-it-boots',
  prompt: 'On most distributions today, which program is init, the first one the kernel starts?',
  options: ['GRUB', 'systemd', 'UEFI', 'Bash'],
  correct: 1,
  explain: 'systemd is the init system on most distributions today. GRUB is a bootloader and UEFI is firmware.',
}

function practiceTask(id: string, levelId: string): SkipTask {
  const task = PRACTICE_TASKS.find((t) => t.id === id)
  if (!task) throw new Error(`Skip test: no practice task called ${id}`)
  return { task, levelId }
}

/** Every command a world's challenge levels unlock. */
function commandsOfWorld(world: number): string[] {
  const names = new Set<string>()
  for (const level of LEVELS) {
    if (level.world === world && level.test.kind === 'challenge') level.test.commands.forEach((c) => names.add(c))
  }
  return [...names].sort()
}

export const SKIP_TESTS: SkipTest[] = [
  {
    target: 2,
    questions: [KERNEL, GNU, DISTRIBUTION, APT, BOOT_ORDER, INIT],
    tasks: [],
    commands: [],
  },
  {
    target: 3,
    questions: [KERNEL, DISTRIBUTION, BOOT_ORDER, INIT],
    tasks: [
      practiceTask('pwd-2', 'w2-l1-first-commands'),
      practiceTask('cd-3', 'w2-l2-moving-around'),
      practiceTask('ls-2', 'w2-l3-finding-your-way'),
      practiceTask('mkdir-2', 'w2-l4-dig-a-folder'),
      practiceTask('man-2', 'w2-l5-getting-help'),
    ],
    commands: commandsOfWorld(2),
  },
]

export function getSkipTest(target: number): SkipTest | undefined {
  return SKIP_TESTS.find((t) => t.target === target)
}
