import { pagesOf } from '../../game/taskSteps'
import type { CommandResult, ShellState } from '../../shell'
import { dir, file, type DirNode, type FsNode } from '../../shell'
import { namedPath, ran, wordsOf } from '../checks'
import type { Ask, ChallengeTest, LessonTask, Level, Objective } from '../types'

// What is Linux?, built to the Lesson standard (CLAUDE.md): five tasks, the
// knowledge break "A hobby in Helsinki" after the second, and a final
// challenge with no hints.
//
// This is the learner's first level, so every command is spelled out. The
// level lends `ls`, `cat` and `uname` and teaches none of them: Distro
// Families teaches `uname`, and World 2 teaches the other two.
//
// FACTS TO CHECK. The files under /proc and /sys are in the places real Linux
// has them (see `sources` below), but their contents here were written by
// hand, not read off running machines: the two /proc/version lines (Ubuntu
// 24.04 and Debian 12.5) are from memory of those kernels. The kernel source
// folder of task 3 has the top level of Linux 6.8, with the real text of its
// COPYING and README files. Its folders and its other files are empty.

const HOME = '/home/pip'
const COMMANDS = ['cat', 'ls', 'uname']

const UBUNTU_KERNEL = '6.8.0-31-generic'
const UBUNTU_BUILD = '#31-Ubuntu SMP PREEMPT_DYNAMIC Sat Apr 20 00:40:06 UTC 2024'
const UBUNTU_VERSION = `Linux version ${UBUNTU_KERNEL} (buildd@lcy02-amd64-080) (x86_64-linux-gnu-gcc-13 (Ubuntu 13.2.0-23ubuntu4) 13.2.0, GNU ld (GNU Binutils for Ubuntu) 2.42) ${UBUNTU_BUILD}`

const DEBIAN_KERNEL = '6.1.0-18-amd64'
const DEBIAN_BUILD = '#1 SMP PREEMPT_DYNAMIC Debian 6.1.76-1 (2024-02-01)'
const DEBIAN_VERSION = `Linux version ${DEBIAN_KERNEL} (debian-kernel@lists.debian.org) (gcc-12 (Debian 12.2.0-14) 12.2.0, GNU ld (GNU Binutils for Debian) 2.40) ${DEBIAN_BUILD}`

type Box = {
  /** `uname -r` */
  kernel: string
  /** `uname -v` */
  build: string
  /** The one line of /proc/version. */
  version: string
  /** `uname -m`, when it is not x86_64. */
  arch?: string
  /** The processors in use, as /sys/devices/system/cpu/online gives them: "0-3". */
  cpus: string
  home: Record<string, FsNode>
  /** Other top-level folders. */
  rest?: Record<string, FsNode>
}

/** One machine: the kernel's own files, where real Linux has them, and a home folder. */
function box(b: Box): DirNode {
  return dir({
    ...b.rest,
    home: dir({ pip: dir(b.home) }),
    proc: dir({
      version: file(b.version),
      sys: dir({
        kernel: dir({
          osrelease: file(b.kernel),
          version: file(b.build),
          ...(b.arch ? { arch: file(b.arch) } : {}),
        }),
      }),
    }),
    sys: dir({ devices: dir({ system: dir({ cpu: dir({ online: file(b.cpus) }) }) }) }),
  })
}

const CPU_FILE = '/sys/devices/system/cpu/online'
const VERSION_FILE = '/proc/version'

/** Tasks 1 and 2: the learner's own practice machine. */
const LAPTOP = 'laptop'
const laptop = () =>
  box({
    kernel: UBUNTU_KERNEL,
    build: UBUNTU_BUILD,
    version: UBUNTU_VERSION,
    cpus: '0-3',
    home: {
      'hello.txt': file('The operating system found this file on the disk and put it on your screen.'),
      music: dir({}),
    },
  })

// The licence file at the top of the kernel's code, word for word (Linux 6.8).
const KERNEL_COPYING = [
  'The Linux Kernel is provided under:',
  '',
  '\tSPDX-License-Identifier: GPL-2.0 WITH Linux-syscall-note',
  '',
  'Being under the terms of the GNU General Public License version 2 only,',
  'according with:',
  '',
  '\tLICENSES/preferred/GPL-2.0',
  '',
  'With an explicit syscall exception, as stated at:',
  '',
  '\tLICENSES/exceptions/Linux-syscall-note',
  '',
  'In addition, other licenses may also apply. Please see:',
  '',
  '\tDocumentation/process/license-rules.rst',
  '',
  'for more details.',
  '',
  'All contributions to the Linux Kernel are subject to this COPYING file.',
].join('\n')

const KERNEL_FOLDERS = [
  'Documentation', 'LICENSES', 'arch', 'block', 'certs', 'crypto', 'drivers', 'fs', 'include', 'init', 'io_uring',
  'ipc', 'kernel', 'lib', 'mm', 'net', 'rust', 'samples', 'scripts', 'security', 'sound', 'tools', 'usr', 'virt',
]
const KERNEL_FILES = ['CREDITS', 'Kbuild', 'Kconfig', 'MAINTAINERS', 'Makefile']

// The README at the top of the kernel's code, word for word (Linux 6.8).
const KERNEL_README = [
  'Linux kernel',
  '============',
  '',
  'There are several guides for kernel developers and users. These guides can',
  'be rendered in a number of formats, like HTML and PDF. Please read',
  'Documentation/admin-guide/README.rst first.',
  '',
  'In order to build the documentation, use ``make htmldocs`` or',
  '``make pdfdocs``.  The formatted documentation can also be read online at:',
  '',
  '    https://www.kernel.org/doc/html/latest/',
  '',
  'There are various text files in the Documentation/ subdirectory,',
  'several of them using the Restructured Text markup notation.',
  '',
  'Please read the Documentation/process/changes.rst file, as it contains the',
  'requirements for building and running the kernel, and information about',
  'the problems which may result by upgrading your kernel.',
].join('\n')

/** Task 3: a developer's laptop with a copy of the kernel's code. */
const DEV = 'dev-laptop'
const devLaptop = () =>
  box({
    kernel: UBUNTU_KERNEL,
    build: UBUNTU_BUILD,
    version: UBUNTU_VERSION,
    cpus: '0-7',
    home: {
      linux: dir({
        ...Object.fromEntries(KERNEL_FOLDERS.map((name) => [name, dir({})])),
        ...Object.fromEntries(KERNEL_FILES.map((name) => [name, file('')])),
        COPYING: file(KERNEL_COPYING),
        README: file(KERNEL_README),
      }),
    },
  })

/** Task 4: a rented server in a data centre, with an ARM processor. */
const CLOUD = 'cloud-vm-07'
const cloudServer = () =>
  box({
    kernel: UBUNTU_KERNEL,
    build: UBUNTU_BUILD,
    version: UBUNTU_VERSION.replace('x86_64-linux-gnu-gcc-13', 'aarch64-linux-gnu-gcc-13'),
    arch: 'aarch64',
    cpus: '0-1',
    home: {},
  })

/** Task 5: the web shop's server, the night after it was slow. */
const SHOP = 'shop-web-02'
const SHOP_LOGS = '/var/log/shop'
const shopServer = () =>
  box({
    kernel: UBUNTU_KERNEL,
    build: UBUNTU_BUILD,
    version: UBUNTU_VERSION,
    cpus: '0-3',
    home: {
      'handover.txt': file('The shop was slow on Tuesday night. I did not find the cause. The logs are in /var/log/shop.'),
    },
    rest: {
      var: dir({
        log: dir({
          shop: dir({
            'access.log': file('2026-11-24 23:41:02 GET /basket 200\n2026-11-24 23:41:05 POST /pay 504\n2026-11-24 23:41:35 POST /pay 504'),
            'error.log': file(
              '2026-11-24 23:41:07 ERROR payments: no answer from the bank after 30 seconds\n2026-11-24 23:41:37 ERROR payments: no answer from the bank after 30 seconds\n2026-11-24 23:42:07 ERROR payments: no answer from the bank after 30 seconds',
            ),
          }),
        }),
      }),
    },
  })

/** The final challenge: a box on a factory floor that nobody has looked inside. */
const FACTORY = 'press-line-4'
const factoryBox = () =>
  box({
    kernel: DEBIAN_KERNEL,
    build: DEBIAN_BUILD,
    version: DEBIAN_VERSION,
    cpus: '0-1',
    home: {
      'README.txt': file('This box prints the labels for press line 4. The program is in the folder labeler.'),
      labeler: dir({
        COPYING: file('labeler prints the labels for press line 4.\nYou may read, change and share this program under the terms of the GNU General Public License, version 3.'),
        Makefile: file(''),
        'labeler.c': file(''),
      }),
    },
  })

const reads = (path: string) => (shell: ShellState, last: CommandResult) => ran(last, 'cat') && namedPath(last, shell, path)
const lists = (path: string) => (shell: ShellState, last: CommandResult) => ran(last, 'ls') && namedPath(last, shell, path)
const listsHere = (_shell: ShellState, last: CommandResult) => ran(last, 'ls') && wordsOf(last).length === 1
/** uname with no option at all. */
const unameAlone = (_shell: ShellState, last: CommandResult) => ran(last, 'uname') && wordsOf(last).length === 1
/** uname with this option (or -a, which prints everything). */
const unameWith = (flag: string) => (_shell: ShellState, last: CommandResult) =>
  ran(last, 'uname') && wordsOf(last).some((w) => /^-[a-z]+$/.test(w) && (w.includes(flag) || w.includes('a')))

/** A step answered by picking an option, once the answer is on screen. */
function asks(id: string, label: string, hint: string, answer: string, ask: Ask): Objective {
  return { id, label, hint, answer, ask, check: () => false }
}

function practice(host: string, seedFs: DirNode, objectives: Objective[]): ChallengeTest {
  return { kind: 'challenge', seedFs, startDir: HOME, commands: COMMANDS, teaches: [], host, objectives }
}

const tasks: LessonTask[] = [
  {
    title: 'What an operating system does',
    pages: [
      'A computer is hardware: a processor, memory, a disk, a screen. On its own, hardware does nothing useful.\n\nAn **operating system** is the software that runs it. It starts your programs, shares the processor and the memory between them, keeps your files on the disk and talks to every device.\n\nLinux is an operating system. So are Windows and macOS.',
      'Picture a web shop. Thousands of people open it at the same moment. The operating system on the shop\'s server decides which program gets the processor next, hands out memory, and reads the pages from the disk.\n\nNo program does this alone. Each one asks the operating system, and the operating system does the work.',
      'You talk to Linux through a **terminal**: you type a command, press Enter, and read what comes back.\n\nTwo commands to start with:\n\n- `ls` lists what is in a folder.\n- `cat NAME` prints the file called NAME.\n\nType them exactly. Spaces and small letters matter. A typo gets you an error message, never a broken computer.',
    ],
    practice: practice(LAPTOP, laptop(), [
      {
        id: 't1-look',
        label: 'Ask the operating system what it keeps for you in this folder: ls',
        hint: 'Type the two letters ls, then press Enter.',
        answer: 'ls',
        why: 'ls asks the operating system for the names of everything in the folder you are in.',
        check: listsHere,
      },
      asks('t1-file', 'Answer: which file is in this folder?', 'The answer is in what ls printed.', 'ls', {
        question: 'Which file did the operating system find in this folder?',
        options: ['readme.txt', 'hello.txt', 'notes.txt', 'welcome.txt'],
        correct: 1,
        nudge: 'Read the names ls printed. One of them ends in .txt.',
        right: 'ls printed hello.txt and music. You did not search the disk yourself: the operating system looked, and gave you the names.',
      }),
      {
        id: 't1-read',
        label: 'Print that file: cat hello.txt',
        hint: 'Type cat, a space, then hello.txt.',
        answer: 'cat hello.txt',
        why: 'cat asks the operating system to read a file from the disk and print it on the screen.',
        check: reads(`${HOME}/hello.txt`),
      },
      {
        id: 't1-cpu',
        label: 'The operating system also answers questions about the hardware, through files. Print this one: cat /sys/devices/system/cpu/online',
        hint: 'Type cat, a space, then /sys/devices/system/cpu/online with every slash.',
        answer: `cat ${CPU_FILE}`,
        why: 'Linux shows what it knows about the hardware as files under /sys, and this one lists the processors it is using.',
        check: reads(CPU_FILE),
      },
      asks('t1-cpus', 'Answer: how many processors does this machine have?', 'The file gives the first and the last processor.', `cat ${CPU_FILE}`, {
        question: 'How many processors is the operating system sharing between your programs?',
        options: ['1', '3', '4', '8'],
        correct: 2,
        nudge: 'The line gives the number of the first processor and of the last one. Counting starts at zero.',
        right: 'The file says 0-3: processors 0, 1, 2 and 3. Linux counts from zero, so that is four of them.',
      }),
    ]),
  },
  {
    title: 'The kernel, and what it is not',
    pages: [
      'At the centre of an operating system sits the **kernel**: the core that talks to the hardware. It is the only part that touches the processor, the memory and the disk directly. Every other program goes through it.\n\nStrictly speaking, "Linux" is the name of the kernel alone.',
      'The kernel is not the whole system. It has no commands to type and no way to show you a file.\n\n`ls` and `cat` are separate programs. Most of these everyday tools come from the **GNU** project. The kernel and the tools together make a system you can use, which is why you sometimes see the name **GNU/Linux**.',
      'A new command asks the kernel about itself: `uname`.\n\nAfter a command you can add an **option**: a dash and a letter that changes what the command does. `uname -o` asks about the whole operating system, not only the kernel.\n\nOptions are exact too. A small `-o` and a capital `-O` are two different options, and only one of them exists.',
    ],
    practice: practice(LAPTOP, laptop(), [
      {
        id: 't2-name',
        label: 'Ask the kernel for its name: uname',
        hint: 'Type uname and press Enter.',
        answer: 'uname',
        why: 'With no option, uname prints the name of the kernel that is running.',
        check: unameAlone,
      },
      {
        id: 't2-os',
        label: 'Now ask for the name of the whole operating system: uname -o',
        hint: 'Type uname, a space, a dash and a small o.',
        answer: 'uname -o',
        why: 'The option -o makes uname print the name of the operating system, not only of its kernel.',
        check: unameWith('o'),
      },
      asks('t2-two', 'Answer: what did the two commands print?', 'Read the two lines under your two commands.', 'uname -o', {
        question: 'What did uname print, and then uname -o?',
        options: ['Linux, then Linux again', 'Linux, then GNU/Linux', 'GNU/Linux, then Linux', 'Ubuntu, then Linux'],
        correct: 1,
        nudge: 'Each command printed one line. Read them in the order you typed them.',
        right: 'The kernel is called Linux. The whole system, kernel and tools together, calls itself GNU/Linux.',
      }),
      {
        id: 't2-mistake',
        label: 'Make a beginner\'s mistake on purpose. Use a capital O: uname -O',
        hint: 'The same command, but hold Shift for the O. Then read the error.',
        answer: 'uname -O',
        why: 'uname has an option -o and no option -O, and Linux tells capital and small letters apart.',
        mistake: true,
        check: (_shell, last) => wordsOf(last)[0] === 'uname' && last.code !== 0 && last.stderr.includes('invalid option'),
      },
      {
        id: 't2-version',
        label: 'The kernel describes itself in a file too. Print it: cat /proc/version',
        hint: 'Type cat, a space, then /proc/version.',
        answer: `cat ${VERSION_FILE}`,
        why: 'The kernel keeps one line about itself in /proc/version: its version, and who built it with what.',
        check: reads(VERSION_FILE),
      },
      asks('t2-built', 'Answer: which compiler built this kernel?', 'The line names the tool in brackets.', `cat ${VERSION_FILE}`, {
        question: 'The kernel is a program, and a compiler built it from its code. Which compiler does the line name?',
        options: ['clang', 'gcc', 'javac', 'rustc'],
        correct: 1,
        nudge: 'Look inside the second pair of brackets on the line. The compiler has a three letter name that ends in cc.',
        right: 'The line names gcc, the GNU compiler. Even the Linux kernel is built with a tool from the GNU project.',
      }),
    ]),
  },
  {
    title: 'Open source in practice',
    pages: [
      'In 1991 Linus Torvalds, a student, shared the code of his new kernel and invited others to improve it. That choice made Linux what it is.\n\n**Open source** means anyone can read, change and share the code. Nobody has to ask first, and nobody has to pay.',
      'A licence makes it a rule. The kernel uses the GNU General Public License, version 2. In short: if you pass on a changed Linux, you pass on your changes as code too. So improvements flow back to everyone.\n\nThe licence is named in a file called `COPYING`, at the top of the kernel\'s code.',
      'In practice it is one huge shared project. About 2,000 developers work on the kernel in a year, and a new version comes out every two or three months.\n\nFor you it means this: when a server misbehaves, the code behind it is there to read. Nothing is hidden.',
    ],
    practice: practice(DEV, devLaptop(), [
      {
        id: 't3-list',
        label: 'A developer has a copy of the kernel\'s code in the folder linux. List it: ls linux',
        hint: 'Type ls, a space, then linux.',
        answer: 'ls linux',
        why: 'With a name after it, ls lists that folder, and linux holds the top level of the kernel\'s code.',
        check: lists(`${HOME}/linux`),
      },
      asks('t3-drivers', 'Answer: where is the code that talks to devices?', 'One folder in the list is named after it.', 'ls linux', {
        question: 'A driver is the code that talks to one kind of device. Which folder of the kernel is named after them?',
        options: ['devices', 'drivers', 'hardware', 'There is no such folder'],
        correct: 1,
        nudge: 'Read the names ls printed. One of them is the plural of driver.',
        right: 'The folder is called drivers. It is the largest part of the kernel: code for thousands of devices, all of it open to read.',
      }),
      {
        id: 't3-mistake',
        label: 'Make a mistake on purpose. Type the licence file in small letters: cat linux/copying',
        hint: 'Type cat linux/copying, all in small letters. Then read the error.',
        answer: 'cat linux/copying',
        why: 'The file is called COPYING, and to Linux copying in small letters is a different name that nothing here has.',
        mistake: true,
        check: (_shell, last) => wordsOf(last)[0] === 'cat' && last.code !== 0 && last.stderr.includes('No such file or directory'),
      },
      {
        id: 't3-licence',
        label: 'Now print it with its real name, in capitals: cat linux/COPYING',
        hint: 'The same command, with COPYING in capital letters.',
        answer: 'cat linux/COPYING',
        why: 'COPYING, in capitals, is the name the file really has, so cat can find it and print it.',
        check: reads(`${HOME}/linux/COPYING`),
      },
      asks('t3-who', 'Answer: who has to follow this file?', 'Read the last line that cat printed.', 'cat linux/COPYING', {
        question: 'The last line of the file says who it applies to. Who?',
        options: ['Only Linus Torvalds', 'Only companies that sell Linux', 'All contributions to the Linux Kernel', 'Only code written before 1991'],
        correct: 2,
        nudge: 'The answer is in the last line of the file. It starts with the word All.',
        right: 'Whoever adds code to the kernel adds it under the same licence. That is how it stays open for the next person.',
      }),
    ]),
  },
  {
    title: 'Where Linux runs',
    pages: [
      'Linux began on one student\'s PC. Today it runs most web servers and the cloud: the rented servers in data centres that websites and apps live on.\n\nIt also runs every one of the 500 fastest supercomputers in the world.',
      'It is in your pocket too. Android phones are built on the Linux kernel. So are many smart TVs, home routers and the screens in cars.\n\nThese machines look nothing alike, and their processors differ. A laptop usually has a processor of the kind called `x86_64`. A phone has an ARM processor, which Linux calls `aarch64`.',
      'It is one kernel, built again for each kind of processor. `uname -m` prints which kind a machine has.\n\nThat is why Linux skills travel. What you learn on a laptop works on a cloud server, on a small box in a factory and on the computer inside a car.',
    ],
    practice: practice(CLOUD, cloudServer(), [
      {
        id: 't4-name',
        label: 'You are logged in to a rented server in a data centre. Ask its kernel for its name',
        hint: 'The command from the last task, with no option: uname',
        answer: 'uname',
        why: 'uname prints the name of the kernel, and a server in the cloud answers the same way as a laptop.',
        check: unameAlone,
      },
      {
        id: 't4-arch',
        label: 'Ask which kind of processor it has: uname -m',
        hint: 'Type uname, a space, a dash and a small m. The m is for machine.',
        answer: 'uname -m',
        why: 'The option -m makes uname print the kind of processor this kernel was built for.',
        check: unameWith('m'),
      },
      asks('t4-kind', 'Answer: which kind of processor is it?', 'Read the line under uname -m.', 'uname -m', {
        question: 'Which kind of processor does this cloud server have?',
        options: ['x86_64, the kind in most laptops', 'aarch64, the kind in a phone', 'It has no processor of its own', 'The command does not say'],
        correct: 1,
        nudge: 'uname -m printed one word. Compare it with the two kinds the lesson named.',
        right: 'This server has an ARM processor, like a phone, and it runs the same Linux as a laptop does.',
      }),
      {
        id: 't4-cpu',
        label: 'Find out how many processors the company rented. Print the file /sys/devices/system/cpu/online',
        hint: 'cat, then the path: cat /sys/devices/system/cpu/online',
        answer: `cat ${CPU_FILE}`,
        why: 'The kernel lists the processors it is using in the same file on every Linux machine.',
        check: reads(CPU_FILE),
      },
      asks('t4-cpus', 'Answer: how many processors is that?', 'First and last processor, counted from zero.', `cat ${CPU_FILE}`, {
        question: 'How many processors does this server have?',
        options: ['1', '2', '4', '16'],
        correct: 1,
        nudge: 'The file gives the first and the last processor, and counting starts at zero.',
        right: 'The file says 0-1: processors 0 and 1. A small server, and the same file told you so as on the laptop.',
      }),
    ]),
  },
  {
    title: 'Linux at work',
    pages: [
      'Why does all this matter for a job? Because the work of a DevOps or SRE engineer happens on Linux. The web servers, the databases and the cloud machines behind a company\'s product are, almost always, Linux machines.',
      'Those servers have no screen and no mouse. You connect from far away and get a **shell**: the program that reads the commands you type and runs them.\n\nLinux keeps an old idea from Unix: build small tools that each do one job well, then combine them. `ls` only lists. `cat` only prints. Together they find a problem.',
      'Picture the night shift. An alert says the web shop is slow. You log in, look for the logs, and read what the system wrote down while it happened.\n\nLook, then read: `ls` to find the file, `cat` to print it. That is what you will do now.',
    ],
    practice: practice(SHOP, shopServer(), [
      {
        id: 't5-note',
        label: 'The engineer before you left a note. Print it: cat handover.txt',
        hint: 'Type cat, a space, then handover.txt.',
        answer: 'cat handover.txt',
        why: 'cat prints a file, and a handover note is the first thing to read on a server you take over.',
        check: reads(`${HOME}/handover.txt`),
      },
      {
        id: 't5-logs',
        label: 'The note says where the logs are. List that folder',
        hint: 'ls, a space, then the folder from the note: ls /var/log/shop',
        answer: `ls ${SHOP_LOGS}`,
        why: 'ls with a folder after it lists that folder, wherever you are.',
        check: lists(SHOP_LOGS),
      },
      asks('t5-count', 'Answer: which logs does the shop keep?', 'Read the names ls printed.', `ls ${SHOP_LOGS}`, {
        question: 'Which two logs does the shop keep?',
        options: ['access.log and error.log', 'error.log and payments.log', 'access.log and debug.log', 'shop.log and bank.log'],
        correct: 0,
        nudge: 'List the folder the note named, and read the two names.',
        right: 'access.log records every visit and error.log records what went wrong. One job each, like the tools.',
      }),
      {
        id: 't5-read',
        label: 'Read the log of what went wrong: cat /var/log/shop/error.log',
        hint: 'cat, then the folder, a slash and the file: cat /var/log/shop/error.log',
        answer: `cat ${SHOP_LOGS}/error.log`,
        why: 'A log is a plain text file, so cat prints it like any other file.',
        check: reads(`${SHOP_LOGS}/error.log`),
      },
      asks('t5-cause', 'Answer: what was the shop waiting for?', 'Every line of the log says the same thing.', `cat ${SHOP_LOGS}/error.log`, {
        question: 'Why was the shop slow on Tuesday night?',
        options: ['The disk was full', 'The bank did not answer', 'The kernel was too old', 'Too many people were logged in'],
        correct: 1,
        nudge: 'Read one line of error.log to its end. It names who did not answer.',
        right: 'Every line says: no answer from the bank after 30 seconds. The server was fine. It was waiting for someone else.',
      }),
    ]),
  },
]

export const whatIsLinux: Level = {
  id: 'w1-l1-what-is-linux',
  world: 1,
  level: 1,
  title: 'What is Linux?',
  blurb: 'The big idea behind Linux, and why it is everywhere.',
  xp: 40,
  knowledgeBreak: 'a-hobby-in-helsinki',
  breakAfterTask: 2,
  tasks,
  lessonPages: pagesOf(tasks),
  recap: [
    'An operating system runs the hardware for your programs. Linux is one, and Linus Torvalds shared its first version in 1991.',
    'Strictly speaking, Linux is the **kernel**. With the GNU tools it makes a whole system: `uname` prints Linux, `uname -o` prints GNU/Linux.',
    'Open source means anyone can read, change and share the code. The file COPYING names the licence.',
    'Linux runs servers, the cloud, Android phones and cars, so DevOps and SRE work is done in a Linux shell.',
  ],
  sources: [
    { title: 'What is Linux?, kernel.org', url: 'https://www.kernel.org/linux.html' },
    { title: 'Linux and GNU, gnu.org', url: 'https://www.gnu.org/gnu/linux-and-gnu.html' },
    { title: 'uname(1) manual page, man7.org', url: 'https://man7.org/linux/man-pages/man1/uname.1.html' },
    { title: 'proc_version(5) manual page, man7.org', url: 'https://man7.org/linux/man-pages/man5/proc_version.5.html' },
    { title: 'Linux kernel licensing rules, docs.kernel.org', url: 'https://docs.kernel.org/process/license-rules.html' },
    { title: 'How the development process works, docs.kernel.org', url: 'https://docs.kernel.org/process/2.Process.html' },
    { title: 'How CPU topology info is exported via sysfs, docs.kernel.org', url: 'https://docs.kernel.org/admin-guide/cputopology.html' },
    { title: 'Documentation for /proc/sys/kernel, docs.kernel.org', url: 'https://docs.kernel.org/admin-guide/sysctl/kernel.html' },
  ],
  test: {
    kind: 'challenge',
    seedFs: factoryBox(),
    startDir: HOME,
    host: FACTORY,
    commands: COMMANDS,
    teaches: [],
    noHints: true,
    objectives: [
      {
        id: 'final-name',
        label: 'A grey box on a factory floor prints labels, and nobody knows what is inside. Ask its kernel for its name',
        hint: '',
        answer: 'uname',
        why: 'With no option, uname prints the name of the kernel that is running.',
        check: unameAlone,
      },
      {
        id: 'final-os',
        label: 'Ask for the name of the whole operating system',
        hint: '',
        answer: 'uname -o',
        why: 'The option -o makes uname print the name of the operating system.',
        check: unameWith('o'),
      },
      asks('final-two', 'Answer: what is inside the box?', '', 'uname -o', {
        question: 'What did the two commands print?',
        options: ['Linux, then GNU/Linux', 'GNU/Linux, then Linux', 'Windows, then Linux', 'Nothing. The box has no kernel'],
        correct: 0,
        nudge: '',
        right: 'The kernel is Linux and the whole system is GNU/Linux. A label printer, and the same system as a server.',
      }),
      {
        id: 'final-arch',
        label: 'Ask which kind of processor it has',
        hint: '',
        answer: 'uname -m',
        why: 'The option -m makes uname print the kind of processor the kernel was built for.',
        check: unameWith('m'),
      },
      asks('final-kind', 'Answer: which kind of processor?', '', 'uname -m', {
        question: 'Is its processor the kind a phone has?',
        options: ['Yes. It is aarch64', 'No. It is x86_64, the kind in most laptops', 'The command does not say'],
        correct: 1,
        nudge: '',
        right: 'uname -m printed x86_64. Small box, laptop kind of processor.',
      }),
      {
        id: 'final-version',
        label: 'Print the file in which the kernel describes itself',
        hint: '',
        answer: `cat ${VERSION_FILE}`,
        why: 'The kernel keeps one line about itself in /proc/version.',
        check: reads(VERSION_FILE),
      },
      asks('final-built', 'Answer: who built this kernel?', '', `cat ${VERSION_FILE}`, {
        question: 'The line names the team that built this kernel. Which distribution do they work on?',
        options: ['Ubuntu', 'Debian', 'Android', 'It does not say'],
        correct: 1,
        nudge: '',
        right: 'The builder is a Debian address, and the compiler is gcc from Debian. The next level is about distributions like it.',
      }),
      {
        id: 'final-look',
        label: 'Look at what is in your folder on this box',
        hint: '',
        answer: 'ls',
        why: 'ls lists the folder you are in.',
        check: listsHere,
      },
      {
        id: 'final-licence',
        label: 'The printer\'s program has a licence file, in its folder. Print it',
        hint: '',
        answer: 'cat labeler/COPYING',
        why: 'The licence file is called COPYING, in capitals, and it is inside the folder labeler.',
        check: reads(`${HOME}/labeler/COPYING`),
      },
      asks('final-change', 'Answer: may you fix the program?', '', 'cat labeler/COPYING', {
        question: 'The labels come out wrong and the program needs a fix. Does the licence let you change it?',
        options: ['Yes. Anyone may read, change and share it', 'No. Only its maker may change it', 'Only after paying for it'],
        correct: 0,
        nudge: '',
        right: 'The file says you may read, change and share the program. It is open source, so the fix is yours to make.',
      }),
    ],
  },
}
