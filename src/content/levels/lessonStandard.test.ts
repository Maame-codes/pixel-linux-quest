import { describe, expect, it } from 'vitest'

import { createShellState, runCommand } from '../../shell'
import { pagesOf } from '../../game/taskSteps'
import { getComic } from '../comics'
import { taughtCommands } from '../levelCommands'
import { promptLine } from '../checks'
import type { ChallengeTest, Level } from '../types'
import { LEVELS } from './index'

// The Lesson standard (CLAUDE.md), checked for every level built to it: a
// level with `tasks`. Levels are rebuilt one at a time, so this list grows.

const REBUILT = LEVELS.filter((level) => level.tasks !== undefined)

/** Markdown and code marks off, then the words. */
const words = (page: string) =>
  page
    .replace(/[*`#>]/g, '')
    .split(/\s+/)
    .filter((w) => /[A-Za-z0-9]/.test(w))

/** Play a terminal with its own answers. Returns what was printed for each step. */
function play(test: ChallengeTest, name: string): string[] {
  let state = createShellState({ seedFs: test.seedFs, cwd: test.startDir, host: test.host })
  const done = test.objectives.map(() => false)
  const printed: string[] = []
  let screen = ''
  for (const [n, step] of test.objectives.entries()) {
    const result = runCommand(state, step.answer, { commands: test.commands })
    state = result.state
    screen += `\n${result.stdout}\n${result.stderr}`
    printed.push(screen)
    if (step.mistake) expect(result.code, `${name}: "${step.answer}" is a mistake on purpose`).not.toBe(0)
    else expect(result.code, `${name}: "${step.answer}" should run cleanly`).toBe(0)
    test.objectives.forEach((o, i) => {
      if (!done[i] && !o.ask && o.check(state, result)) done[i] = true
    })
    if (step.ask) {
      // A question is never completed by a command, only by the right option.
      expect(step.check(state, result), `${name}: ${step.id}`).toBe(false)
      done[n] = true
    } else {
      expect(done[n], `${name}: "${step.answer}" completes ${step.id}`).toBe(true)
    }
  }
  expect(done.every(Boolean), name).toBe(true)
  return printed
}

describe('the Lesson standard', () => {
  it('has at least one rebuilt level', () => {
    expect(REBUILT.map((l) => l.id)).toContain('w1-l2-distro-families')
  })

  for (const level of REBUILT) {
    const tasks = level.tasks ?? []
    describe(level.id, () => {
      it('is 5 to 6 tasks, and its lesson pages are the tasks\' pages', () => {
        expect(tasks.length).toBeGreaterThanOrEqual(5)
        expect(tasks.length).toBeLessThanOrEqual(6)
        expect(level.lessonPages).toEqual(pagesOf(tasks))
      })

      it('read: 2 to 4 pages a task, each of 80 words at most', () => {
        for (const task of tasks) {
          expect(task.pages.length, task.title).toBeGreaterThanOrEqual(2)
          expect(task.pages.length, task.title).toBeLessThanOrEqual(4)
          for (const page of task.pages) expect(words(page).length, `${task.title}: ${page.slice(0, 40)}`).toBeLessThanOrEqual(80)
        }
      })

      it('do: 2 to 4 things typed in each task, each with a hint, an answer and a why', () => {
        for (const task of tasks) {
          const typed = task.practice.objectives.filter((o) => !o.ask)
          expect(typed.length, task.title).toBeGreaterThanOrEqual(2)
          expect(typed.length, task.title).toBeLessThanOrEqual(4)
          for (const step of typed) {
            expect(step.hint.trim(), step.id).not.toBe('')
            expect(step.answer.trim(), step.id).not.toBe('')
            expect(step.why?.trim() ?? '', step.id).not.toBe('')
          }
          expect(task.practice.noHints, task.title).toBeFalsy()
          expect(task.practice.boss, task.title).toBeUndefined()
        }
      })

      it('answer by doing: 1 or 2 questions a task, with 3 or 4 different options', () => {
        for (const task of tasks) {
          const asked = task.practice.objectives.filter((o) => o.ask)
          expect(asked.length, task.title).toBeGreaterThanOrEqual(1)
          expect(asked.length, task.title).toBeLessThanOrEqual(2)
          for (const { ask, id } of asked) {
            if (!ask) continue
            expect(ask.options.length, id).toBeGreaterThanOrEqual(3)
            expect(ask.options.length, id).toBeLessThanOrEqual(4)
            expect(new Set(ask.options).size, id).toBe(ask.options.length)
            expect(ask.correct, id).toBeGreaterThanOrEqual(0)
            expect(ask.correct, id).toBeLessThan(ask.options.length)
            expect(ask.nudge.trim(), id).not.toBe('')
            expect(ask.right.trim(), id).not.toBe('')
            // The nudge says where to look, never the answer.
            expect(ask.nudge, id).not.toContain(ask.options[ask.correct])
          }
        }
      })

      it('a question is asked only after a command has put its answer on screen, and the lesson does not give it away', () => {
        const pages = level.lessonPages.join('\n')
        for (const task of tasks) {
          const printed = play(task.practice, task.title)
          task.practice.objectives.forEach((step, n) => {
            if (!step.ask) return
            // The proof Pip quotes after the right answer is on the screen by then.
            const quoted = [...step.ask.right.matchAll(/([A-Z_]+=(?:"[^"]*"|[A-Za-z0-9.]+)|#\d+-[A-Za-z]+|\/etc\/[a-z._-]+[a-z])/g)].map((m) => m[1])
            for (const piece of quoted) {
              const bare = piece.replace(/^\/etc\//, '')
              expect(printed[n], `${step.id}: "${piece}" should be on screen`).toContain(bare)
            }
            // The exact fact (a version, a file's content) is not in the pages for this machine.
            expect(pages, step.id).not.toContain(step.ask.right)
          })
        }
      })

      it('includes at least two mistakes made on purpose, with the real error', () => {
        const mistakes = tasks.flatMap((t) => t.practice.objectives.filter((o) => o.mistake))
        expect(mistakes.length).toBeGreaterThanOrEqual(2)
      })

      it('has its knowledge break in the middle, when it has one', () => {
        if (!level.knowledgeBreak) return
        expect(getComic(level.knowledgeBreak)).toBeDefined()
        expect(level.breakAfterTask).toBeGreaterThanOrEqual(2)
        expect(level.breakAfterTask).toBeLessThan(tasks.length)
      })

      it('ends with one challenge with no hints that uses the level\'s commands, and it can be played', () => {
        const final = (level as Level).test
        expect(final.kind).toBe('challenge')
        if (final.kind !== 'challenge') return
        expect(final.noHints).toBe(true)
        play(final, 'final challenge')
        const used = new Set(final.objectives.map((o) => o.answer.split(' ')[0]))
        const practised = new Set(tasks.flatMap((t) => t.practice.objectives.map((o) => o.answer.split(' ')[0])))
        for (const command of used) expect(practised.has(command), `${command} was practised in a task`).toBe(true)
        expect(used.size).toBeGreaterThanOrEqual(2)
      })

      it('every task unlocks only commands the level lists, and a task teaches nothing by itself', () => {
        const final = level.test
        if (final.kind !== 'challenge') return
        for (const task of tasks) {
          for (const command of task.practice.commands) expect(final.commands, task.title).toContain(command)
          expect(taughtCommands({ test: task.practice })).toEqual([])
        }
      })

      it('has no dashes and no web addresses in what the learner reads', () => {
        const text = [
          ...tasks.flatMap((t) => [t.title, ...t.pages, ...t.practice.objectives.flatMap((o) => [o.label, o.hint, o.why ?? '', o.ask?.question ?? '', o.ask?.nudge ?? '', o.ask?.right ?? '', ...(o.ask?.options ?? [])])]),
          ...(level.test.kind === 'challenge' ? level.test.objectives.flatMap((o) => [o.label, o.why ?? '', o.ask?.question ?? '', o.ask?.right ?? '', ...(o.ask?.options ?? [])]) : []),
        ].join('\n')
        expect(text).not.toMatch(/[–—]/)
        expect(text).not.toMatch(/https?:\/\//)
      })
    })
  }
})

describe('What is Linux?', () => {
  const level = LEVELS.find((l) => l.id === 'w1-l1-what-is-linux')!
  const terminals = [...(level.tasks ?? []).map((t) => t.practice), ...(level.test.kind === 'challenge' ? [level.test] : [])]

  it('keeps its id, world, place and XP, so a save that cleared the old quiz still has it cleared', () => {
    expect(level.world).toBe(1)
    expect(level.level).toBe(1)
    expect(level.xp).toBe(40)
    expect(LEVELS[0].id).toBe('w1-l1-what-is-linux')
  })

  it('keeps its comic, in the middle', () => {
    expect(level.knowledgeBreak).toBe('a-hobby-in-helsinki')
    expect(level.breakAfterTask).toBe(2)
  })

  it('lends ls, cat and uname and teaches none of them', () => {
    expect(taughtCommands(level)).toEqual([])
    for (const test of terminals) expect(test.commands).toEqual(['cat', 'ls', 'uname'])
    const first = (command: string) => LEVELS.find((l) => taughtCommands(l).includes(command))?.id
    expect(first('uname')).toBe('w1-l2-distro-families')
    expect(first('ls')).toBe('w2-l1-first-commands')
  })

  it('covers what the level must cover', () => {
    const pages = level.lessonPages.join('\n')
    for (const needed of [
      '**operating system**', // what an operating system does
      'shares the processor and the memory',
      '**kernel**', // the kernel, and what it is not
      'The kernel is not the whole system',
      '**GNU/Linux**',
      '**Open source** means anyone can read, change and share the code', // open source in practice
      'GNU General Public License',
      'most web servers', 'the cloud', 'Android phones', 'cars', // where Linux runs
      'DevOps or SRE', // why it matters at work
      '**shell**',
      'small tools that each do one job well',
    ]) {
      expect(pages, needed).toContain(needed)
    }
  })

  it('every question is answered by what its command prints', () => {
    // The words that must be on screen for each question.
    const onScreen: Record<string, string> = {
      't1-file': 'hello.txt',
      't1-cpus': '0-3',
      't2-two': 'GNU/Linux',
      't2-built': 'gcc',
      't3-drivers': 'drivers',
      't3-who': 'All contributions to the Linux Kernel are subject to this COPYING file.',
      't4-kind': 'aarch64',
      't4-cpus': '0-1',
      't5-count': 'access.log  error.log',
      't5-cause': 'no answer from the bank after 30 seconds',
      'final-two': 'GNU/Linux',
      'final-kind': 'x86_64',
      'final-built': 'debian-kernel@lists.debian.org',
      'final-change': 'You may read, change and share this program',
    }
    let questions = 0
    for (const test of terminals) {
      let state = createShellState({ seedFs: test.seedFs, cwd: test.startDir, host: test.host })
      for (const step of test.objectives) {
        const result = runCommand(state, step.answer, { commands: test.commands })
        state = result.state
        if (!step.ask) continue
        questions += 1
        expect(onScreen[step.id], step.id).toBeDefined()
        expect(result.stdout, step.id).toContain(onScreen[step.id])
      }
    }
    expect(questions).toBe(Object.keys(onScreen).length)
  })

  it('makes two beginner mistakes on purpose, with the errors real Linux prints', () => {
    const errors: string[] = []
    for (const test of terminals) {
      let state = createShellState({ seedFs: test.seedFs, cwd: test.startDir, host: test.host })
      for (const step of test.objectives) {
        const result = runCommand(state, step.answer, { commands: test.commands })
        state = result.state
        if (step.mistake) errors.push(result.stderr)
      }
    }
    expect(errors).toEqual([
      "uname: invalid option -- 'O'\nTry 'uname --help' for more information.",
      'cat: linux/copying: No such file or directory',
    ])
  })

  it('uses machines of different kinds: a laptop, a cloud server with an ARM processor, a server at work and a factory box', () => {
    const hosts = terminals.map((t) => t.host)
    expect(hosts).toEqual(['laptop', 'laptop', 'dev-laptop', 'cloud-vm-07', 'shop-web-02', 'press-line-4'])
  })
})

describe('How a System Boots', () => {
  const level = LEVELS.find((l) => l.id === 'w1-l3-how-it-boots')!
  const terminals = [...(level.tasks ?? []).map((t) => t.practice), ...(level.test.kind === 'challenge' ? [level.test] : [])]

  /** Every typed step of every terminal, with what it printed. */
  function played() {
    const lines: { id: string; line: string; stdout: string; stderr: string; mistake: boolean }[] = []
    for (const test of terminals) {
      let state = createShellState({ seedFs: test.seedFs, cwd: test.startDir, host: test.host })
      for (const step of test.objectives) {
        if (step.ask) continue
        const result = runCommand(state, step.answer, { commands: test.commands })
        state = result.state
        lines.push({ id: step.id, line: step.answer, stdout: result.stdout, stderr: result.stderr, mistake: step.mistake === true })
      }
    }
    return lines
  }

  it('keeps its id, world, place and XP, so a save that cleared the old quiz still has it cleared', () => {
    expect(level.world).toBe(1)
    expect(level.level).toBe(3)
    expect(level.xp).toBe(40)
    expect(level.title).toBe('How a System Boots')
  })

  it('has no knowledge break: no comic has been supplied for it', () => {
    expect(level.knowledgeBreak).toBeUndefined()
    expect(level.breakAfterTask).toBeUndefined()
  })

  it('lends ls, cat and uname and teaches none of them', () => {
    expect(taughtCommands(level)).toEqual([])
    for (const test of terminals) expect(test.commands).toEqual(['cat', 'ls', 'uname'])
  })

  it('covers every stage of the boot, in order, and what each one does', () => {
    const pages = level.lessonPages.join('\n')
    const stages = ['**firmware**', '**bootloader**', 'Now the kernel runs', '**init**', 'starts all the other services', '**login** prompt. A small program']
    const places = stages.map((stage) => pages.indexOf(stage))
    for (const [i, at] of places.entries()) expect(at, stages[i]).toBeGreaterThan(-1)
    expect([...places].sort((a, b) => a - b)).toEqual(places)
    for (const needed of ['**UEFI**', '**BIOS**', '**GRUB**', '**systemd**', 'process id 1', 'load the Linux kernel into memory and start it']) {
      expect(pages, needed).toContain(needed)
    }
  })

  it('reads what each stage leaves behind on a running system', () => {
    const typed = played().map((p) => p.line)
    for (const line of [
      'ls /sys/firmware', // firmware
      'ls /boot', // bootloader
      'cat /proc/cmdline',
      'uname -r', // kernel
      'cat /proc/uptime',
      'cat /proc/1/comm', // init
      'ls /etc/systemd/system/multi-user.target.wants', // services
      'cat /etc/issue', // login
    ]) {
      expect(typed, line).toContain(line)
    }
  })

  it('makes two beginner mistakes on purpose, with the errors real Linux prints', () => {
    expect(played().filter((p) => p.mistake).map((p) => p.stderr)).toEqual([
      'cat: /sys/firmware: Is a directory',
      'cat: /boot/vmlinuz-6.8.0-35-generic: Permission denied',
    ])
  })

  it('the bootloader line and uname -r name the same kernel on every machine', () => {
    for (const test of terminals) {
      const state = createShellState({ seedFs: test.seedFs, cwd: test.startDir, host: test.host })
      const run = (line: string) => runCommand(state, line, { commands: test.commands }).stdout
      expect(run('cat /proc/cmdline'), test.host).toContain(`BOOT_IMAGE=/boot/vmlinuz-${run('uname -r')} `)
      expect(run('ls /boot'), test.host).toContain(`vmlinuz-${run('uname -r')}`)
    }
  })

  it('the laptop runs the older of its two kernels, and the shop server lost its web server at boot', () => {
    const out = (id: string) => played().find((p) => p.id === id)!.stdout
    expect(out('t3-release')).toBe('6.8.0-31-generic')
    expect(out('t3-boot')).toContain('vmlinuz-6.8.0-35-generic')
    expect(out('t4-wants')).toBe('cron.service  nginx.service  rsyslog.service  ufw.service')
    expect(out('t5-wants')).toBe('cron.service  rsyslog.service  ufw.service')
    expect(out('final-firmware')).toBe('acpi  dmi  memmap')
  })

  it('the uptimes are what the answers say: two days, and eleven hours', () => {
    const seconds = (id: string) => Number(played().find((p) => p.id === id)!.stdout.split(' ')[0])
    expect(Math.round(seconds('t3-uptime') / 86400)).toBe(2)
    expect(Math.round(seconds('final-uptime') / 3600)).toBe(11)
  })
})

/**
 * A real terminal lays the names of a plain `ls` out in columns: one row when
 * they fit in 80 columns, with two spaces between names, and a Tab in place
 * of the spaces where a column ends on a tab stop (every 8th column). The
 * site's shell always prints one row with two spaces. This says whether a
 * line is one for which the two are the same.
 */
function sameOnARealTerminal(line: string): boolean {
  if (line.length > 80) return false
  // Two spaces part the columns. A third space belongs to the next name: ls
  // puts it before a name without quotes when another name in the row has them.
  const names = line.split(/  (?= ?\S)/)
  let column = 0
  for (const name of names.slice(0, -1)) {
    column += name.length + 2
    if (column % 8 === 0) return false
  }
  return true
}

describe('First Commands', () => {
  const level = LEVELS.find((l) => l.id === 'w2-l1-first-commands')!
  const terminals = [...(level.tasks ?? []).map((t) => t.practice), ...(level.test.kind === 'challenge' ? [level.test] : [])]

  /** Every typed step of every terminal, with what it printed. */
  function played() {
    const lines: { id: string; line: string; stdout: string; stderr: string; code: number; mistake: boolean }[] = []
    for (const test of terminals) {
      let state = createShellState({ seedFs: test.seedFs, cwd: test.startDir, host: test.host })
      for (const step of test.objectives) {
        if (step.ask) continue
        const result = runCommand(state, step.answer, { commands: test.commands })
        state = result.state
        lines.push({ id: step.id, line: step.answer, stdout: result.stdout, stderr: result.stderr, code: result.code, mistake: step.mistake === true })
      }
    }
    return lines
  }

  it('keeps its id, world, place and XP, so a save that cleared the old level still has it cleared', () => {
    expect(level.world).toBe(2)
    expect(level.level).toBe(1)
    expect(level.xp).toBe(40)
    expect(level.title).toBe('First Commands')
  })

  it('has no knowledge break: no comic has been supplied for it', () => {
    expect(level.knowledgeBreak).toBeUndefined()
    expect(level.breakAfterTask).toBeUndefined()
  })

  it('teaches the five commands the later levels build on', () => {
    expect([...taughtCommands(level)].sort()).toEqual(['cat', 'echo', 'ls', 'pwd', 'whoami'])
    const first = (command: string) => LEVELS.find((l) => taughtCommands(l).includes(command))?.id
    for (const command of ['cat', 'echo', 'ls', 'pwd', 'whoami']) expect(first(command), command).toBe(level.id)
  })

  it('covers the prompt, commands, options and arguments, and the ls options a beginner uses', () => {
    const pages = level.lessonPages.join('\n')
    for (const needed of ['**prompt**', 'pip@island:~$', '**command**', '**argument**', '**option**', '**hidden**', '`whoami`', '`pwd`', '`ls -l`', '`ls -a`', '`ls -la`']) {
      expect(pages, needed).toContain(needed)
    }
    const typed = played().map((p) => p.line)
    for (const line of ['whoami', 'pwd', 'ls', 'ls gear', 'ls -l', 'ls -a', 'ls -la', 'cat island-map.txt', 'echo hello caves']) {
      expect(typed, line).toContain(line)
    }
  })

  it('the prompt the first page describes is the one on screen', () => {
    const first = level.tasks![0].practice
    const state = createShellState({ seedFs: first.seedFs, cwd: first.startDir, host: first.host })
    expect(promptLine(state)).toBe('pip@island:~$')
  })

  it('makes the beginner mistakes on purpose, with the errors real Linux prints', () => {
    expect(played().filter((p) => p.mistake).map((p) => [p.line, p.code, p.stderr])).toEqual([
      ['LS', 127, 'bash: LS: command not found'],
      ['ls-l', 127, 'bash: ls-l: command not found'],
      ['ls -l Gear', 2, "ls: cannot access 'Gear': No such file or directory"],
    ])
  })

  it('every plain ls prints one row that a real terminal prints the same way', () => {
    const plain = played().filter((p) => /^ls( -a)?( [a-z]+)?$/.test(p.line) && p.code === 0)
    expect(plain.length).toBeGreaterThan(3)
    for (const p of plain) {
      expect(p.stdout.includes('\n'), p.line).toBe(false)
      expect(sameOnARealTerminal(p.stdout), `${p.line}: ${p.stdout}`).toBe(true)
    }
    // The rule itself: a column that ends on a tab stop gets a Tab on a real terminal.
    expect(sameOnARealTerminal('access.log  deploy.log  error.log')).toBe(false)
    expect(sameOnARealTerminal('gear  island-map.txt  welcome.txt')).toBe(true)
  })

  it('prints no name with a capital letter in a listing: the checking job sorts those first, the site does not', () => {
    for (const p of played().filter((x) => x.line.startsWith('ls') && x.code === 0)) {
      const names = p.stdout.split('\n').map((l) => l.split(/\s+/).pop() ?? '')
      for (const name of p.line.includes('l') && p.line.includes('-') ? names.slice(1) : p.stdout.split(/\s+/)) {
        expect(name, `${p.line}: ${name}`).toBe(name.toLowerCase())
      }
    }
  })

  it('never lists the home folder with -la, where the line for .. would differ on a real Ubuntu', () => {
    for (const test of terminals) {
      let state = createShellState({ seedFs: test.seedFs, cwd: test.startDir, host: test.host })
      for (const step of test.objectives) {
        if (step.ask) continue
        const before = state.cwd
        const result = runCommand(state, step.answer, { commands: test.commands })
        state = result.state
        if (/^ls -(la|al)$/.test(step.answer)) {
          expect(before, step.id).not.toBe('/home/pip')
          // Nor directly under a folder the container already has, like /srv.
          expect(before.split('/').length, step.id).toBeGreaterThan(3)
        }
      }
    }
  })

  it('the sizes and names the answers quote are the ones on screen', () => {
    const out = (id: string) => played().find((p) => p.id === id)!.stdout
    expect(out('t4-fix')).toMatch(/ 19 \w+ +\d+ [\d:]+ rope\.txt$/m)
    expect(out('t3-long')).toMatch(/^d.* gear$/m)
    expect(out('t3-all')).toBe('.  ..  .notes.txt  gear  island-map.txt  welcome.txt')
    expect(out('t5-around')).toMatch(/ \.deploy-info$/m)
    expect(out('final-around')).toMatch(/ \.last-run$/m)
    expect(out('final-nightly')).toBe('mon.sql  tue.sql  wed.sql')
  })

  it('task 5 and the final challenge start outside the home folder, on other machines', () => {
    expect(terminals.map((t) => [t.host ?? 'island', t.startDir])).toEqual([
      ['island', '/home/pip'],
      ['island', '/home/pip'],
      ['island', '/home/pip'],
      ['island', '/home/pip'],
      ['web-01', '/srv/www/shop'],
      ['db-01', '/srv/db/backups'],
    ])
  })
})

describe('Finding Your Way', () => {
  const level = LEVELS.find((l) => l.id === 'w2-l3-finding-your-way')!
  const terminals = [...(level.tasks ?? []).map((t) => t.practice), ...(level.test.kind === 'challenge' ? [level.test] : [])]

  /** Every typed step of every terminal: the line, what it printed, and where it left the learner. */
  function played() {
    const lines: { id: string; line: string; stdout: string; stderr: string; code: number; cwd: string; mistake: boolean }[] = []
    for (const test of terminals) {
      let state = createShellState({ seedFs: test.seedFs, cwd: test.startDir, host: test.host })
      for (const step of test.objectives) {
        if (step.ask) continue
        const result = runCommand(state, step.answer, { commands: test.commands })
        state = result.state
        lines.push({ id: step.id, line: step.answer, stdout: result.stdout, stderr: result.stderr, code: result.code, cwd: state.cwd, mistake: step.mistake === true })
      }
    }
    return lines
  }

  it('keeps its id, world, place and XP, so a save that cleared the old level still has it cleared', () => {
    expect(level.world).toBe(2)
    expect(level.level).toBe(3)
    expect(level.xp).toBe(50)
    expect(level.title).toBe('Finding Your Way')
  })

  it('has no knowledge break and teaches no new command', () => {
    expect(level.knowledgeBreak).toBeUndefined()
    expect(taughtCommands(level)).toEqual([])
    const earlier = LEVELS.slice(0, LEVELS.indexOf(level)).flatMap((l) => taughtCommands(l))
    for (const test of terminals) for (const command of test.commands) expect(earlier, command).toContain(command)
  })

  it('covers the root, absolute and relative paths, home and ~, and how to tell where a path starts', () => {
    const pages = level.lessonPages.join('\n')
    for (const needed of ['**root**', '**absolute path**', '**relative paths**', '**home**', '`~`', 'Look at its first character', 'A slash starts at the root. A tilde starts at your home. Anything else starts in the folder you are in.']) {
      expect(pages, needed).toContain(needed)
    }
  })

  it('has the learner type a path of each kind: from the root, from home, and from here', () => {
    const paths = played()
      .filter((p) => p.code === 0)
      .flatMap((p) => p.line.split(' ').slice(1))
    expect(paths.filter((w) => w.startsWith('/')).length).toBeGreaterThan(5)
    expect(paths.filter((w) => w.startsWith('~')).length).toBeGreaterThan(3)
    expect(paths.filter((w) => w.startsWith('..')).length).toBeGreaterThan(1)
    expect(paths).toContain('.')
    // And the shortest way home.
    expect(played().filter((p) => p.line === 'cd').map((p) => p.cwd)).toEqual(['/home/pip', '/home/pip'])
  })

  it('builds on Moving Around: its own steps there never used a path that starts with / or ~', () => {
    const before = LEVELS.find((l) => l.id === 'w2-l2-moving-around')!
    const typed = [...(before.tasks ?? []).map((t) => t.practice), ...(before.test.kind === 'challenge' ? [before.test] : [])]
      .flatMap((t) => t.objectives)
      .flatMap((o) => o.answer.split(' ').slice(1))
    expect(typed.some((w) => w.startsWith('/') || w.startsWith('~'))).toBe(false)
  })

  it('makes the two slips with the first slash on purpose, with the errors real Linux prints', () => {
    expect(played().filter((p) => p.mistake).map((p) => [p.line, p.code, p.stderr])).toEqual([
      ['cd srv/island', 1, 'bash: cd: srv/island: No such file or directory'],
      ['ls /harbour', 2, "ls: cannot access '/harbour': No such file or directory"],
      ['cat etc/shop/shop.conf', 1, 'cat: etc/shop/shop.conf: No such file or directory'],
    ])
  })

  it('the shell swaps ~ for the home folder, and two paths lead to the same place', () => {
    const out = (id: string) => played().find((p) => p.id === id)!.stdout
    expect(out('t3-echo')).toBe('/home/pip')
    expect(out('t4-rel')).toBe('key.txt  lamp.txt')
    expect(out('t4-abs')).toBe(out('t4-rel'))
    expect(out('t4-dot')).toBe('boats.txt  nets.txt')
    expect(out('t5-conf')).toContain('hours=9-17')
    expect(out('t5-log')).toContain('hours must be written like 09:00-17:00')
    expect(out('final-releases')).toBe('v10  v11  v12')
  })

  it('never lists the top of the system or a folder a real machine fills itself, and every listing is the same on a real terminal', () => {
    const lists = played().filter((p) => p.line.startsWith('ls') && p.code === 0)
    expect(lists.length).toBeGreaterThan(6)
    for (const p of lists) {
      expect(p.line, p.id).not.toMatch(/^ls( -\w+)? (\/|\/etc|\/var|\/var\/log|\/home|\/srv)$/)
      expect(sameOnARealTerminal(p.stdout), `${p.line}: ${p.stdout}`).toBe(true)
      expect(p.stdout, p.line).toBe(p.stdout.toLowerCase())
    }
  })

  it('the final challenge checks the kind of path it asks for', () => {
    if (level.test.kind !== 'challenge') throw new Error('expected a challenge')
    const test = level.test
    const reach = (id: string, lines: string[]) => {
      let state = createShellState({ seedFs: test.seedFs, cwd: test.startDir, host: test.host })
      let done = false
      for (const line of lines) {
        const result = runCommand(state, line, { commands: test.commands })
        state = result.state
        done = test.objectives.find((o) => o.id === id)!.check(state, result)
      }
      return done
    }
    // "With a relative path": the absolute one lists the same folder, and does not count.
    expect(reach('final-releases', ['ls ../releases'])).toBe(true)
    expect(reach('final-releases', ['ls /srv/app/releases'])).toBe(false)
    // "With one absolute path": walking there in relative steps does not count.
    expect(reach('final-jump', ['cd', 'cd /srv/app/releases/v12'])).toBe(true)
    expect(reach('final-jump', ['cd ../releases/v12'])).toBe(false)
    // Going home: cd alone, or cd ~.
    expect(reach('final-home', ['cd'])).toBe(true)
    expect(reach('final-home', ['cd ~'])).toBe(true)
    // The note must be read from where the learner is.
    expect(reach('final-note', ['cat ~/handover.txt'])).toBe(true)
    expect(reach('final-note', ['cd', 'cat handover.txt'])).toBe(false)
  })
})

describe('Dig a Folder', () => {
  const level = LEVELS.find((l) => l.id === 'w2-l4-dig-a-folder')!
  const terminals = [...(level.tasks ?? []).map((t) => t.practice), ...(level.test.kind === 'challenge' ? [level.test] : [])]

  /** Every step of every terminal, the question's command included: the line and what it printed. */
  function played() {
    const lines: { id: string; line: string; stdout: string; stderr: string; code: number; mistake: boolean; state: ReturnType<typeof createShellState> }[] = []
    for (const test of terminals) {
      let state = createShellState({ seedFs: test.seedFs, cwd: test.startDir, host: test.host })
      for (const step of test.objectives) {
        const result = runCommand(state, step.answer, { commands: test.commands })
        state = result.state
        lines.push({ id: step.id, line: step.answer, stdout: result.stdout, stderr: result.stderr, code: result.code, mistake: step.mistake === true, state })
      }
    }
    return lines
  }
  const step = (id: string) => played().find((p) => p.id === id)!

  it('keeps its id, world, place and XP, so a save that cleared the old level still has it cleared', () => {
    expect(level.world).toBe(2)
    expect(level.level).toBe(4)
    expect(level.xp).toBe(50)
    expect(level.title).toBe('Dig a Folder')
  })

  it('has no knowledge break, and is the level that teaches mkdir and touch', () => {
    expect(level.knowledgeBreak).toBeUndefined()
    expect(taughtCommands(level).sort()).toEqual(['mkdir', 'touch'])
    const earlier = LEVELS.slice(0, LEVELS.indexOf(level)).flatMap((l) => taughtCommands(l))
    expect(earlier).not.toContain('mkdir')
    expect(earlier).not.toContain('touch')
  })

  it('covers mkdir, touch, mkdir -p, the naming rules and names with spaces', () => {
    const pages = level.lessonPages.join('\n')
    for (const needed of ['**directory**', '`mkdir treasure`', '`touch map.txt`', '`mkdir -p shop/assets/img`', '"File exists"', '"No such file or directory"', 'The one you cannot use is the slash', 'Capital letters count', '`mkdir "trip plan"`']) {
      expect(pages, needed).toContain(needed)
    }
  })

  it('makes the two errors on purpose, exactly as real Linux prints them', () => {
    expect(played().filter((p) => p.mistake).map((p) => [p.line, p.code, p.stderr])).toEqual([
      ['mkdir snacks', 1, 'mkdir: cannot create directory \u2018snacks\u2019: File exists'],
      ['touch camp/list.txt', 1, "touch: cannot touch 'camp/list.txt': No such file or directory"],
      ['mkdir shop/assets/img', 1, 'mkdir: cannot create directory \u2018shop/assets/img\u2019: No such file or directory'],
    ])
  })

  it('mkdir and touch are silent when they work, a new file is empty, and touch leaves a file as it was', () => {
    for (const p of played().filter((x) => /^(mkdir|touch) /.test(x.line) && x.code === 0)) {
      expect(p.stdout + p.stderr, p.line).toBe('')
    }
    expect(step('t1-empty').stdout).toBe('')
    expect(step('t2-empty').stdout).toBe('')
    expect(step('t2-safe').stdout).toBe('Find the treasure. Bring snacks.')
  })

  it('mkdir -p makes the whole path, and is not an error the second time', () => {
    expect(step('t4-check').stdout).toBe('img')
    expect(step('t4-twice').code).toBe(0)
    expect(step('t4-twice').stderr).toBe('')
  })

  it('a space makes two folders, quotes make one, and ls shows that one in quotes', () => {
    expect(step('t5-count').stdout).toBe('notes.txt  plan  snacks  trip')
    expect(step('t5-shown').stdout).toBe(" notes.txt   plan   snacks   trip  'trip plan'")
    expect(step('final-look').stdout).toBe(" backups   blog  'old drafts'   readme.txt")
    expect(step('final-backups').stdout).toBe('mon.tar  tue.tar  wed.tar')
  })

  it('every listing is the same on a real terminal: no tab stop, no capital letter, no long listing of something new', () => {
    const lists = played().filter((p) => p.line.startsWith('ls') && p.code === 0)
    expect(lists.length).toBeGreaterThan(6)
    for (const p of lists) {
      expect(p.line, p.id).not.toMatch(/ -\w*l/)
      expect(sameOnARealTerminal(p.stdout), `${p.line}: ${p.stdout}`).toBe(true)
      expect(p.stdout, p.line).toBe(p.stdout.toLowerCase())
      // The checking job sorts names by their bytes, the site by the alphabet.
      // The rows here must come out the same both ways.
      const names = p.stdout.trim().split(/  +/).map((n) => n.trim().replace(/^'(.*)'$/, '$1'))
      expect([...names].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0)), p.line).toEqual(names)
    }
  })
})

describe('Getting Help', () => {
  const level = LEVELS.find((l) => l.id === 'w2-l5-getting-help')!
  const terminals = [...(level.tasks ?? []).map((t) => t.practice), ...(level.test.kind === 'challenge' ? [level.test] : [])]

  /** Every step of every terminal, the question's command included: the line and what it printed. */
  function played() {
    const lines: { id: string; line: string; stdout: string; stderr: string; code: number; mistake: boolean }[] = []
    for (const test of terminals) {
      let state = createShellState({ seedFs: test.seedFs, cwd: test.startDir, host: test.host })
      for (const step of test.objectives) {
        const result = runCommand(state, step.answer, { commands: test.commands })
        state = result.state
        lines.push({ id: step.id, line: step.answer, stdout: result.stdout, stderr: result.stderr, code: result.code, mistake: step.mistake === true })
      }
    }
    return lines
  }
  const step = (id: string) => played().find((p) => p.id === id)!

  it('keeps its id, world, place and XP, so a save that cleared the old level still has it cleared', () => {
    expect(level.world).toBe(2)
    expect(level.level).toBe(5)
    expect(level.xp).toBe(40)
    expect(level.title).toBe('Getting Help')
  })

  it('has six tasks, no knowledge break and no date, and teaches man, apropos and history', () => {
    expect(level.tasks).toHaveLength(6)
    expect(level.knowledgeBreak).toBeUndefined()
    // Its manual pages are the site's own short ones, so it cannot be checked against real Linux.
    expect(level.lastChecked).toBeUndefined()
    expect(taughtCommands(level).sort()).toEqual(['apropos', 'history', 'man'])
  })

  it('covers man, --help, the usage line, searching a page and finding a command from a word', () => {
    const pages = level.lessonPages.join('\n')
    for (const needed of [
      '**manual page**',
      '`man ls`',
      'NAME: the command',
      'SYNOPSIS: how to type it',
      'A slash, a word, then Enter: jump to that word',
      'The letter q: quit',
      '`mkdir --help`',
      '**usage line**',
      'Square brackets mean optional',
      'Three dots mean "one or more"',
      '`man -k copy`',
      '`apropos copy`',
      '`help cd`',
      '`history`',
    ]) {
      expect(pages, needed).toContain(needed)
    }
  })

  it('says plainly that the pages here are short, and that this terminal has no pager', () => {
    const pages = level.lessonPages.join('\n')
    expect(pages).toContain('The pages in this terminal are short ones, written for it.')
    expect(pages).toContain('This terminal prints a whole page at once, with no pager.')
  })

  it('makes three mistakes on purpose, with the messages real Linux prints', () => {
    expect(played().filter((p) => p.mistake).map((p) => [p.line, p.code, p.stderr])).toEqual([
      ['man cd', 16, 'No manual entry for cd'],
      ['help ls', 1, "bash: help: no help topics match `ls'.  Try `help help' or `man -k ls' or `info ls'."],
      ['man -k delete', 16, 'delete: nothing appropriate.'],
    ])
  })

  it('the answers are in what the commands print', () => {
    expect(step('t1-name').stdout).toContain('ls - list what is here')
    expect(step('t1-option').stdout).toContain('-c, --no-create')
    expect(step('t2-except').stdout).toMatch(/-A, --almost-all\n.*except \./)
    expect(step('t2-hidden').stdout).toBe('.plan.txt  maps  notes.txt')
    expect(step('t3-dots').stdout.split('\n')[0]).toBe('Usage: touch NAME...')
    expect(step('t3-brackets').stdout.split('\n')[0]).toBe('Usage: cd [path]')
    expect(step('t3-echo').stdout).toBe('--help')
    expect(step('t4-type').stdout).toBe('cd is a shell builtin')
    expect(step('t4-kind').stdout).toBe('ls is /usr/bin/ls')
    expect(step('t5-cp').stdout).toBe('cp (1)               - copy files and directories')
    expect(step('t5-rmdir').stdout.split('\n').map((l) => l.split(' ')[0])).toEqual(['rm', 'rmdir'])
    expect(step('t6-history').stdout.split('\n').pop()).toMatch(/^\s+2  history$/)
    expect(step('final-found').stdout).toBe('head (1)             - show the first lines of a file')
    expect(step('final-option').stdout).toContain('-n N, --lines=N')
    expect(step('final-kind').stdout).toBe('pwd is a shell builtin')
  })

  it('the usage line the lesson reads out is the one mkdir prints', () => {
    const state = createShellState({ seedFs: terminals[0].seedFs, cwd: terminals[0].startDir })
    expect(runCommand(state, 'mkdir --help', { commands: terminals[0].commands }).stdout.split('\n')[0]).toBe('Usage: mkdir [-p] NAME...')
    expect(level.lessonPages.join('\n')).toContain('`mkdir [-p] NAME...`')
  })

  it('a search counts whichever of the two names it is run under', () => {
    if (level.test.kind !== 'challenge') throw new Error('expected a challenge')
    const test = level.test
    const search = test.objectives.find((o) => o.id === 'final-search')!
    const done = (line: string) => {
      const state = createShellState({ seedFs: test.seedFs, cwd: test.startDir, host: test.host })
      const result = runCommand(state, line, { commands: test.commands })
      return search.check(result.state, result)
    }
    expect(done('man -k first')).toBe(true)
    expect(done('apropos first')).toBe(true)
    expect(done('man --apropos first')).toBe(true)
    // Opening a page is not a search, and a search that finds another page is not this one.
    expect(done('man head')).toBe(false)
    expect(done('man -k copy')).toBe(false)
  })
})

describe('Distro Families', () => {
  const level = LEVELS.find((l) => l.id === 'w1-l2-distro-families')!

  it('keeps its id, world, place and XP, so a save that cleared the old quiz still has it cleared', () => {
    expect(level.world).toBe(1)
    expect(level.level).toBe(2)
    expect(level.xp).toBe(40)
    expect(LEVELS[1].id).toBe('w1-l2-distro-families')
  })

  it('teaches uname, and only lends cat and ls, which World 2 teaches', () => {
    expect(taughtCommands(level)).toEqual(['uname'])
    expect(level.test.kind === 'challenge' && level.test.commands).toEqual(['cat', 'ls', 'uname'])
    const world2 = LEVELS.filter((l) => l.world === 2).flatMap(taughtCommands)
    expect(world2).toEqual(expect.arrayContaining(['cat', 'ls']))
  })

  it('covers what the level must cover', () => {
    const pages = level.lessonPages.join('\n')
    for (const needed of [
      'distribution', // what a distro is
      'package manager',
      '`apt`', '`dnf`', '`pacman`', '`zypper`', // the families' package managers
      '/etc/os-release', // how to find out what a machine runs
      'fixed release', 'rolling release', // release models
      'DevOps or SRE', // why it matters at work
      'first distro', // how to pick one
    ]) {
      expect(pages, needed).toContain(needed)
    }
  })

  it('uses a different machine in every task and in the final challenge', () => {
    const hosts = [...(level.tasks ?? []).map((t) => t.practice.host), level.test.kind === 'challenge' ? level.test.host : '']
    expect(new Set(hosts).size).toBe(hosts.length)
    expect(hosts.every(Boolean)).toBe(true)
  })
})

describe('Moving Around', () => {
  const level = LEVELS.find((l) => l.id === 'w2-l2-moving-around')!
  const terminals = [...(level.tasks ?? []).map((t) => t.practice), ...(level.test.kind === 'challenge' ? [level.test] : [])]

  it('keeps its id, world, place and XP, so a save that cleared the old version still has it cleared', () => {
    expect(level.world).toBe(2)
    expect(level.level).toBe(2)
    expect(level.xp).toBe(50)
    expect(LEVELS.filter((l) => l.world === 2)[1].id).toBe('w2-l2-moving-around')
  })

  it('has no knowledge break: no comic has been supplied for it', () => {
    expect(level.knowledgeBreak).toBeUndefined()
    expect(level.breakAfterTask).toBeUndefined()
  })

  it('is the level that teaches cd, and only lends cat', () => {
    const first = (command: string) => LEVELS.find((l) => taughtCommands(l).includes(command))?.id
    expect(first('cd')).toBe('w2-l2-moving-around')
    expect(first('cat')).toBe('w2-l1-first-commands')
    expect(first('ls')).toBe('w2-l1-first-commands')
  })

  it('stays on relative paths: absolute paths belong to the next level', () => {
    for (const test of terminals) {
      for (const step of test.objectives) expect(step.answer, step.id).not.toMatch(/(^|\s)[/~]/)
    }
    expect(level.lessonPages.join('\n')).not.toContain('absolute')
  })

  it('every question is answered by what its command prints, and by nothing else on offer', () => {
    // What must be on screen for the questions whose answer is a sentence or a path.
    const onScreen: Record<string, string> = {
      't4-readme': 'Do not change anything in backups',
      't5-printed': '/home/pip/projects/website/src/css',
      'final-readme': 'Settings are in config',
      'final-changes': 'fixed the checkout button',
      'final-port': 'port=8080',
    }
    let questions = 0
    for (const test of terminals) {
      let state = createShellState({ seedFs: test.seedFs, cwd: test.startDir, host: test.host })
      for (const step of test.objectives) {
        const result = runCommand(state, step.answer, { commands: test.commands })
        state = result.state
        if (!step.ask) continue
        questions += 1
        const right = step.ask.options[step.ask.correct]
        if (step.answer === 'ls') {
          const names = result.stdout.split(/\s+/).filter(Boolean)
          if (/^\d+$/.test(right)) expect(names.length, step.id).toBe(Number(right))
          else {
            expect(names, step.id).toContain(right)
            // No other option is in the folder, so only looking gives the answer.
            for (const other of step.ask.options) if (other !== right) expect(names, `${step.id}: ${other}`).not.toContain(other)
          }
        } else {
          expect(onScreen[step.id], step.id).toBeDefined()
          expect(result.stdout, step.id).toContain(onScreen[step.id])
        }
      }
    }
    expect(questions).toBe(13)
  })

  it('makes the two classic cd mistakes on purpose, with the errors bash prints', () => {
    const task = level.tasks![3].practice
    let state = createShellState({ seedFs: task.seedFs, cwd: task.startDir, host: task.host })
    const errors: string[] = []
    for (const step of task.objectives) {
      const result = runCommand(state, step.answer, { commands: task.commands })
      state = result.state
      if (step.mistake) errors.push(result.stderr)
    }
    expect(errors).toEqual(['bash: cd: Projects: No such file or directory', 'bash: cd: README.md: Not a directory'])
  })

  it('covers what the level must cover', () => {
    const pages = level.lessonPages.join('\n')
    for (const needed of ['`cd NAME`', '`cd ..`', 'parent', '`cd cave/tunnel`', 'relative paths', 'No such file or directory', 'Not a directory', '**Tab**', '`cd -`', 'server']) {
      expect(pages, needed).toContain(needed)
    }
  })
})
