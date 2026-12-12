import { pagesOf } from '../../game/taskSteps'
import type { CommandResult, ShellState } from '../../shell'
import { dir, file, type DirNode, type FsNode } from '../../shell'
import { namedPath, ran, wordsOf } from '../checks'
import type { Ask, ChallengeTest, LessonTask, Level, Objective } from '../types'

// How a System Boots, built to the Lesson standard (CLAUDE.md): five tasks
// and a final challenge with no hints. It has no knowledge break, because no
// comic has been supplied for it.
//
// A boot cannot be watched from a terminal: it is over before there is one.
// So the level reads what each stage leaves behind on a running system:
//
//   firmware     /sys/firmware (a folder `efi` when UEFI started the machine)
//   bootloader   /boot, and the line it passed to the kernel in /proc/cmdline
//   kernel       uname -r, and the seconds since it started in /proc/uptime
//   init         /proc/1/comm
//   services     /etc/systemd/system/multi-user.target.wants
//   login        /etc/issue
//
// The level lends `ls`, `cat` and `uname` and teaches none of them.
//
// FACTS TO CHECK. The files are in the places real Linux has them (see
// `sources` below), but their contents were written by hand, not read off
// running machines: the names in /boot (a simplified Ubuntu 24.04 with two
// kernels, without its symbolic links), the two kernel command lines, the
// uptimes and the lists of services. That /sys/firmware/efi is there only
// after a UEFI boot is how installers tell the two apart, but none of the
// kernel's own pages that were read says it in one sentence. On Ubuntu the
// kernel file in /boot can be read by root only (mode 600), which is what the
// "Permission denied" of task 2 shows; other distros leave it readable.

const HOME = '/home/pip'
const COMMANDS = ['cat', 'ls', 'uname']

const FIRMWARE = '/sys/firmware'
const CMDLINE = '/proc/cmdline'
const UPTIME = '/proc/uptime'
const FIRST_PROGRAM = '/proc/1/comm'
const WANTS = '/etc/systemd/system/multi-user.target.wants'
const ISSUE = '/etc/issue'

const OLD_KERNEL = '6.8.0-31-generic'
const NEW_KERNEL = '6.8.0-35-generic'
const DEBIAN_KERNEL = '6.1.0-18-amd64'

type Machine = {
  /** true when UEFI started it: /sys/firmware then has the folder efi. */
  uefi: boolean
  /** The kernels installed in /boot, as versions. */
  kernels: string[]
  /** The one that is running: `uname -r`. */
  running: string
  /** `uname -v` */
  build: string
  /** What follows BOOT_IMAGE=... on the kernel command line. */
  bootOptions: string
  /** The two numbers of /proc/uptime. */
  uptime: string
  /** The services systemd starts at boot. */
  services: string[]
  /** The text printed before the login prompt. */
  issue: string
  /** Whether the kernel file may be read by root only, as on Ubuntu. */
  kernelIsPrivate: boolean
  home?: Record<string, FsNode>
}

/** One machine, with what each stage of its boot left behind. */
function machine(m: Machine): DirNode {
  const bootFiles: Record<string, FsNode> = { grub: dir({}) }
  if (m.uefi) bootFiles.efi = dir({})
  for (const version of m.kernels) {
    bootFiles[`config-${version}`] = file('')
    bootFiles[`initrd.img-${version}`] = file('')
    bootFiles[`System.map-${version}`] = file('', m.kernelIsPrivate ? { mode: 0o600 } : {})
    bootFiles[`vmlinuz-${version}`] = file('', m.kernelIsPrivate ? { mode: 0o600 } : {})
  }
  const firmware: Record<string, FsNode> = { acpi: dir({}), dmi: dir({}), memmap: dir({}) }
  // The entries of the kernel's own list for this folder (sysfs-firmware-efi).
  if (m.uefi) firmware.efi = dir({ config_table: file(''), efivars: dir({}), fw_vendor: file(''), runtime: file(''), systab: file('') })
  return dir({
    boot: dir(bootFiles),
    etc: dir({
      issue: file(m.issue),
      systemd: dir({
        system: dir({
          'multi-user.target.wants': dir(Object.fromEntries(m.services.map((name) => [`${name}.service`, file('')]))),
        }),
      }),
    }),
    home: dir({ pip: dir(m.home ?? {}) }),
    proc: dir({
      '1': dir({ comm: file('systemd') }),
      cmdline: file(`BOOT_IMAGE=/boot/vmlinuz-${m.running} ${m.bootOptions}`),
      uptime: file(m.uptime),
      sys: dir({ kernel: dir({ osrelease: file(m.running), version: file(m.build) }) }),
    }),
    sys: dir({ firmware: dir(firmware) }),
  })
}

const UBUNTU_BUILD = '#31-Ubuntu SMP PREEMPT_DYNAMIC Sat Apr 20 00:40:06 UTC 2024'
const UBUNTU_ISSUE = 'Ubuntu 24.04 LTS \\n \\l'

/** Tasks 1 to 3: a laptop that was updated two days ago and not restarted since. */
const LAPTOP = 'laptop'
const laptop = () =>
  machine({
    uefi: true,
    kernels: [OLD_KERNEL, NEW_KERNEL],
    running: OLD_KERNEL,
    build: UBUNTU_BUILD,
    bootOptions: 'root=UUID=3f1c2a9e-5b7d-4e8a-9c21-7d0e4b6a8f15 ro quiet splash',
    uptime: '172950.33 664120.71',
    services: ['cron', 'cups', 'rsyslog', 'ufw'],
    issue: UBUNTU_ISSUE,
    kernelIsPrivate: true,
  })

/** Task 4: a web server that is set up as it should be. */
const WEB = 'web-01'
const webServer = () =>
  machine({
    uefi: true,
    kernels: [OLD_KERNEL],
    running: OLD_KERNEL,
    build: UBUNTU_BUILD,
    bootOptions: 'root=UUID=b82d6c07-41e9-4f3a-8a55-0c9e7d2f1a63 ro',
    uptime: '1209745.08 4801233.90',
    services: ['cron', 'nginx', 'rsyslog', 'ufw'],
    issue: UBUNTU_ISSUE,
    kernelIsPrivate: true,
  })

/** Task 5: the shop's server after a restart. nginx was never set to start at boot. */
const SHOP = 'shop-web-02'
const shopServer = () =>
  machine({
    uefi: true,
    kernels: [OLD_KERNEL, NEW_KERNEL],
    running: NEW_KERNEL,
    build: '#35-Ubuntu SMP PREEMPT_DYNAMIC Mon May 20 15:51:52 UTC 2024',
    bootOptions: 'root=UUID=5e0a9d34-7c16-4b82-9f3e-d1a4c6b8e072 ro',
    uptime: '1260.42 4897.15',
    services: ['cron', 'rsyslog', 'ufw'],
    issue: UBUNTU_ISSUE,
    kernelIsPrivate: true,
    home: {
      'restart.txt': file(
        'shop-web-02 was restarted at 02:10 for a kernel update. Since then the shop does not answer. The web server program on this machine is nginx.',
      ),
    },
  })

/** The final challenge: an older database server, started the BIOS way, on Debian 12. */
const DB = 'db-02'
const dbServer = () =>
  machine({
    uefi: false,
    kernels: [DEBIAN_KERNEL],
    running: DEBIAN_KERNEL,
    build: '#1 SMP PREEMPT_DYNAMIC Debian 6.1.76-1 (2024-02-01)',
    bootOptions: 'root=UUID=7c4e1b52-9a3f-4d68-b0c7-2e5f8a1d6b94 ro quiet',
    uptime: '39600.18 157904.66',
    services: ['cron', 'postgresql', 'ssh'],
    issue: 'Debian GNU/Linux 12 \\n \\l',
    kernelIsPrivate: false,
  })

const reads = (path: string) => (shell: ShellState, last: CommandResult) =>
  ran(last, 'cat') && last.code === 0 && namedPath(last, shell, path)
const lists = (path: string) => (shell: ShellState, last: CommandResult) =>
  ran(last, 'ls') && last.code === 0 && namedPath(last, shell, path)
/** cat on this path, refused with this message. */
const catFails = (path: string, message: string) => (shell: ShellState, last: CommandResult) =>
  wordsOf(last)[0] === 'cat' && last.code !== 0 && namedPath(last, shell, path) && last.stderr.includes(message)
/** uname with -r (or -a, which prints everything). */
const unameRelease = (_shell: ShellState, last: CommandResult) =>
  ran(last, 'uname') && wordsOf(last).some((w) => /^-[a-z]+$/.test(w) && (w.includes('r') || w.includes('a')))

/** A step answered by picking an option, once the answer is on screen. */
function asks(id: string, label: string, hint: string, answer: string, ask: Ask): Objective {
  return { id, label, hint, answer, ask, check: () => false }
}

function practice(host: string, seedFs: DirNode, objectives: Objective[]): ChallengeTest {
  return { kind: 'challenge', seedFs, startDir: HOME, commands: COMMANDS, teaches: [], host, objectives }
}

const tasks: LessonTask[] = [
  {
    title: 'Firmware: the first thing that runs',
    pages: [
      'Press the power button. The processor wakes up with an empty memory: no Linux yet, no files, no commands.\n\nThe first thing to run is the **firmware**, a small program built into the computer itself. On modern machines it is called **UEFI**. Older ones used **BIOS**.',
      'The firmware does a quick check of the hardware. Then it looks for a disk that holds something to start, and hands over to it.\n\nThat is how the whole boot works: each stage does one small job, then starts the next. In this level you follow the chain, from the power button to the **login** prompt.',
      'You cannot watch the firmware work, because it is finished before Linux exists. But Linux keeps what the firmware told it, in the folder `/sys/firmware`.\n\nOn a PC, a folder called `efi` in there means UEFI started the machine. No `efi` means it started the BIOS way.\n\nOne warning: `cat` prints files. Give it a folder and it complains: "Is a directory". Directory is the Linux word for folder.',
    ],
    practice: practice(LAPTOP, laptop(), [
      {
        id: 't1-look',
        label: 'Look at what Linux keeps from the firmware: ls /sys/firmware',
        hint: 'Type ls, a space, then /sys/firmware with both slashes.',
        answer: `ls ${FIRMWARE}`,
        why: 'ls with a path lists that folder, and /sys/firmware holds what the firmware handed to Linux.',
        check: lists(FIRMWARE),
      },
      asks('t1-which', 'Answer: which firmware started this laptop?', 'Look for one folder name in what ls printed.', `ls ${FIRMWARE}`, {
        question: 'Which firmware started this laptop?',
        options: ['BIOS', 'UEFI', 'GRUB', 'It does not say'],
        correct: 1,
        nudge: 'Read the four names ls printed. The lesson named one folder that settles it.',
        right: 'ls printed acpi, dmi, efi and memmap. The efi folder is there, so UEFI started this laptop.',
      }),
      {
        id: 't1-mistake',
        label: 'Make a beginner\'s mistake on purpose. Use cat on that folder: cat /sys/firmware',
        hint: 'The same path, with cat in front. Then read the error.',
        answer: `cat ${FIRMWARE}`,
        why: 'cat prints the text of a file, and a folder has no text of its own, so cat refuses.',
        mistake: true,
        check: catFails(FIRMWARE, 'Is a directory'),
      },
      {
        id: 't1-inside',
        label: 'A folder is listed, not printed. Look inside the efi folder: ls /sys/firmware/efi',
        hint: 'Type ls, a space, then /sys/firmware/efi.',
        answer: `ls ${FIRMWARE}/efi`,
        why: 'ls is the command for folders: it lists what is inside, where cat would refuse.',
        check: lists(`${FIRMWARE}/efi`),
      },
    ]),
  },
  {
    title: 'The bootloader picks a kernel',
    pages: [
      'The firmware hands over to a **bootloader**. On Linux that is usually **GRUB**.\n\nIts one job is to load the Linux kernel into memory and start it. When several kernels are installed, the bootloader is where one of them gets picked.',
      'What the bootloader needs is kept in the folder `/boot`. The kernel is one file there, named `vmlinuz` and then its version.\n\nOn Ubuntu that file is protected: only the administrator may read it. For anyone else `cat` is refused with "Permission denied". You will meet that message often. It means the file is there, and it is not yours to read.',
      'Along with the kernel, the bootloader passes on one line of settings: which kernel file it loaded, and where the system\'s disk is.\n\nThe kernel keeps that line for as long as it runs, in the file `/proc/cmdline`. Days later you can still read exactly what the bootloader said.',
    ],
    practice: practice(LAPTOP, laptop(), [
      {
        id: 't2-boot',
        label: 'List what the bootloader has to choose from: ls /boot',
        hint: 'Type ls, a space, then /boot.',
        answer: 'ls /boot',
        why: '/boot holds the files needed to start the system, and each installed kernel is one vmlinuz file there.',
        check: lists('/boot'),
      },
      asks('t2-count', 'Answer: how many kernels are installed?', 'Count the names that start with vmlinuz.', 'ls /boot', {
        question: 'How many kernels are installed on this laptop?',
        options: ['1', '2', '4', '8'],
        correct: 1,
        nudge: 'A kernel is a file whose name starts with vmlinuz. Count only those names.',
        right: 'Two names start with vmlinuz: 6.8.0-31 and 6.8.0-35. An update installed the newer kernel and kept the older one as a spare.',
      }),
      {
        id: 't2-denied',
        label: 'Make a mistake on purpose. Try to print a kernel file: cat /boot/vmlinuz-6.8.0-35-generic',
        hint: 'Type cat /boot/vml and press Tab to finish the name, or tap the pieces. Then read the error.',
        answer: `cat /boot/vmlinuz-${NEW_KERNEL}`,
        why: 'On Ubuntu only the administrator may read the kernel file, so cat is refused for everyone else.',
        mistake: true,
        check: (_shell, last) =>
          wordsOf(last)[0] === 'cat' && last.code !== 0 && last.stderr.includes('Permission denied') && /\/boot\/vmlinuz-/.test(last.stderr),
      },
      {
        id: 't2-cmdline',
        label: 'Now read what the bootloader told the kernel: cat /proc/cmdline',
        hint: 'Type cat, a space, then /proc/cmdline.',
        answer: `cat ${CMDLINE}`,
        why: 'The kernel keeps the line of settings the bootloader passed to it in /proc/cmdline.',
        check: reads(CMDLINE),
      },
      asks('t2-picked', 'Answer: which kernel did the bootloader load?', 'The line starts with the name of the file.', `cat ${CMDLINE}`, {
        question: 'Which kernel file did the bootloader load at the last start?',
        options: ['vmlinuz-6.8.0-35-generic', 'vmlinuz-6.8.0-31-generic', 'initrd.img-6.8.0-31-generic', 'It does not say'],
        correct: 1,
        nudge: 'Read the first word of the line, after BOOT_IMAGE and the equals sign.',
        right: 'The line starts with BOOT_IMAGE=/boot/vmlinuz-6.8.0-31-generic. That is the older of the two: the newer one was installed after this start.',
      }),
    ]),
  },
  {
    title: 'The kernel takes over',
    pages: [
      'Now the kernel runs. It takes charge of the processor and the memory, finds the devices and loads their drivers.\n\nThen it opens the disk that holds the system: every program and every file. From this moment `/etc`, `/home` and all the other folders exist.',
      'You know how to ask the kernel about itself: `uname`. Here is one more option. `uname -r` prints the kernel\'s **release**: the version that is running right now.\n\nThat matters at work. An update can put a newer kernel in `/boot`, but the machine keeps running the old one until it is restarted.',
      'The kernel also counts the seconds since it started, in the file `/proc/uptime`. The first number is the one to read.\n\nA handy scale: an hour is 3,600 seconds, and a day is 86,400.\n\nWhen something broke "after the restart", this is how you check when that restart really was.',
    ],
    practice: practice(LAPTOP, laptop(), [
      {
        id: 't3-release',
        label: 'Ask the kernel which version is running: uname -r',
        hint: 'Type uname, a space, a dash and a small r.',
        answer: 'uname -r',
        why: 'The option -r makes uname print the release of the kernel that is running now.',
        check: unameRelease,
      },
      {
        id: 't3-boot',
        label: 'Compare it with the kernels that are installed: ls /boot',
        hint: 'Type ls, a space, then /boot.',
        answer: 'ls /boot',
        why: 'The vmlinuz files in /boot are the installed kernels, whether they are running or not.',
        check: lists('/boot'),
      },
      asks('t3-newest', 'Answer: is the newest kernel running?', 'Compare the line from uname with the vmlinuz names.', 'ls /boot', {
        question: 'Is this laptop running the newest kernel it has?',
        options: [
          'Yes. It runs 6.8.0-35, the newest',
          'No. It runs 6.8.0-31, and 6.8.0-35 waits for a restart',
          'No. It runs 6.8.0-35, and 6.8.0-31 is newer',
        ],
        correct: 1,
        nudge: 'uname printed one version. Find it among the vmlinuz names, then look for a higher number.',
        right: 'uname -r printed 6.8.0-31-generic, and /boot also holds 6.8.0-35. The update is on the disk, but it only runs after a restart.',
      }),
      {
        id: 't3-uptime',
        label: 'Find out how long this kernel has been running: cat /proc/uptime',
        hint: 'Type cat, a space, then /proc/uptime.',
        answer: `cat ${UPTIME}`,
        why: 'The first number in /proc/uptime is the seconds since the system started.',
        check: reads(UPTIME),
      },
      asks('t3-when', 'Answer: when did this laptop start?', 'Use the first number, and the scale from the lesson.', `cat ${UPTIME}`, {
        question: 'About how long ago did this laptop start?',
        options: ['About two minutes ago', 'About two hours ago', 'About two days ago', 'About two years ago'],
        correct: 2,
        nudge: 'Take the first number only. A day is 86,400 seconds.',
        right: 'The first number is 172950 seconds. A day is 86,400, so the laptop started about two days ago, before the update.',
      }),
    ]),
  },
  {
    title: 'init: the first program',
    pages: [
      'The kernel\'s last job in the boot is to start one program: the very first one, known as **init**. It gets process id 1, because it is the first.\n\nOn most distros that program is **systemd**. Everything else that runs on the machine was started by it, or by something it started.',
      'systemd starts all the other services: the programs that run in the background, like a web server.\n\nWhich ones? Each service that should start at boot has an entry in a folder whose name ends in `.wants`. On a server, the one to know is `/etc/systemd/system/multi-user.target.wants`.',
      'Linux shows every running program as a numbered folder in `/proc`. Program 1 is `/proc/1`, and the file `comm` inside it holds the program\'s name.\n\nSo you never have to guess which program is the first one. You ask.\n\nThis task is on a web server, `web-01`.',
    ],
    practice: practice(WEB, webServer(), [
      {
        id: 't4-first',
        label: 'Ask for the name of program number 1: cat /proc/1/comm',
        hint: 'Type cat, a space, then /proc/1/comm. The 1 is the digit one.',
        answer: `cat ${FIRST_PROGRAM}`,
        why: 'Each running program has a numbered folder in /proc, and its file comm holds the name of the program.',
        check: reads(FIRST_PROGRAM),
      },
      asks('t4-who', 'Answer: which program is process 1?', 'It is the one word cat printed.', `cat ${FIRST_PROGRAM}`, {
        question: 'Which program is process 1 on this server?',
        options: ['bash', 'grub', 'systemd', 'nginx'],
        correct: 2,
        nudge: 'cat printed a single word. That word is the name.',
        right: 'The file says systemd. It is the init of this server: the first program, and the one that starts the rest.',
      }),
      {
        id: 't4-wants',
        label: 'List the services it starts at boot: ls /etc/systemd/system/multi-user.target.wants',
        hint: 'Type ls /etc/sys and press Tab, then go on a few letters at a time with Tab, or tap the pieces.',
        answer: `ls ${WANTS}`,
        why: 'Every entry in this folder is a service that systemd starts when the server boots.',
        check: lists(WANTS),
      },
      asks('t4-web', 'Answer: will the web server start at boot?', 'Look for its name in the list.', `ls ${WANTS}`, {
        question: 'The web server program on this machine is nginx. Will it start by itself at the next boot?',
        options: ['Yes. nginx.service is in the list', 'No. nginx.service is not in the list', 'Only after someone logs in'],
        correct: 0,
        nudge: 'Each name in the list ends in .service. Look for the one named after the web server.',
        right: 'The list has cron, nginx, rsyslog and ufw. nginx.service is there, so systemd starts the web server at every boot.',
      }),
    ]),
  },
  {
    title: 'Login, and a boot that went wrong',
    pages: [
      'The last thing systemd brings up is the way in: the **login** prompt. A small program prints a line of welcome text, then asks for your name and password.\n\nThat text comes from the file `/etc/issue`. A server is usually reached over the network instead, and a service handles those logins.',
      'So a boot has five stages: firmware, then bootloader, then kernel, then init, then login. Each one starts the next.\n\nWhen a machine does not come back after a restart, the first question is always the same: how far did it get?',
      'Here is the most common case at work. The server restarts and you can log in, but the website is down.\n\nThe boot worked. One service did not start, because nobody told systemd to start it at boot. The `.wants` folder shows it in one command.\n\nThis task is on the shop\'s server, `shop-web-02`.',
    ],
    practice: practice(SHOP, shopServer(), [
      {
        id: 't5-note',
        label: 'A colleague left a note about last night. Print it: cat restart.txt',
        hint: 'Type cat, a space, then restart.txt.',
        answer: 'cat restart.txt',
        why: 'cat prints the note, which is a file in the folder you are in.',
        check: reads(`${HOME}/restart.txt`),
      },
      {
        id: 't5-issue',
        label: 'You could log in, so the boot reached its last stage. Print the text shown before the login prompt: cat /etc/issue',
        hint: 'Type cat, a space, then /etc/issue.',
        answer: `cat ${ISSUE}`,
        why: 'The login program prints the text of /etc/issue before it asks for a name.',
        check: reads(ISSUE),
      },
      asks('t5-welcome', 'Answer: what does the login screen show?', 'Read the start of the line cat printed.', `cat ${ISSUE}`, {
        question: 'What does this server show before its login prompt?',
        options: ['Debian GNU/Linux 12', 'Welcome to the shop', 'Ubuntu 24.04 LTS', 'Rocky Linux 9.4'],
        correct: 2,
        nudge: 'The line starts with the name of a distribution and a version number.',
        right: 'The file starts with Ubuntu 24.04 LTS. The \\n and \\l after it are placeholders: the login program puts the name of the machine and of the terminal there.',
      }),
      {
        id: 't5-wants',
        label: 'Now find out why the shop is down. List the services systemd starts at boot: ls /etc/systemd/system/multi-user.target.wants',
        hint: 'Type ls /etc/sys and press Tab, then go on a few letters at a time with Tab, or tap the pieces.',
        answer: `ls ${WANTS}`,
        why: 'Every entry in this folder is a service that systemd starts when the server boots.',
        check: lists(WANTS),
      },
      asks('t5-cause', 'Answer: why is the shop down?', 'The note names the web server program. Look for it in the list.', `ls ${WANTS}`, {
        question: 'Why does the shop not answer since the restart?',
        options: [
          'The firmware did not find the disk',
          'The bootloader loaded the wrong kernel',
          'nginx is not in the list, so systemd did not start it',
          'cron is missing from the list',
        ],
        correct: 2,
        nudge: 'The boot got as far as the login, so the early stages worked. Compare the list with the program the note names.',
        right: 'The list has cron, rsyslog and ufw, and no nginx.service. The boot was fine. On the real server an administrator runs systemctl enable nginx, which adds the entry.',
      }),
    ]),
  },
]

export const howItBoots: Level = {
  id: 'w1-l3-how-it-boots',
  world: 1,
  level: 3,
  title: 'How a System Boots',
  blurb: 'From the power button to a login prompt.',
  xp: 40,
  tasks,
  lessonPages: pagesOf(tasks),
  recap: [
    'A Linux machine starts in this order: firmware, bootloader, kernel, init, login.',
    'The firmware is UEFI on modern machines and BIOS on older ones. The bootloader, usually GRUB, loads a kernel from /boot.',
    'The kernel starts **init**, the first program, with process id 1. On most distros that is systemd, and it starts the services.',
    'A running system still shows its boot: `cat /proc/cmdline` prints what the bootloader passed on, and `uname -r` the kernel that runs.',
  ],
  sources: [
    { title: 'boot(7) manual page, man7.org', url: 'https://man7.org/linux/man-pages/man7/boot.7.html' },
    { title: 'bootup(7) manual page, man7.org', url: 'https://man7.org/linux/man-pages/man7/bootup.7.html' },
    { title: 'hier(7) manual page, man7.org', url: 'https://man7.org/linux/man-pages/man7/hier.7.html' },
    { title: 'proc_cmdline(5) manual page, man7.org', url: 'https://man7.org/linux/man-pages/man5/proc_cmdline.5.html' },
    { title: 'proc_uptime(5) manual page, man7.org', url: 'https://man7.org/linux/man-pages/man5/proc_uptime.5.html' },
    { title: 'proc_pid_comm(5) manual page, man7.org', url: 'https://man7.org/linux/man-pages/man5/proc_pid_comm.5.html' },
    { title: 'issue(5) manual page, man7.org', url: 'https://man7.org/linux/man-pages/man5/issue.5.html' },
    { title: 'agetty(8) manual page, man7.org', url: 'https://man7.org/linux/man-pages/man8/agetty.8.html' },
    { title: 'systemd.unit(5) manual page, man7.org', url: 'https://man7.org/linux/man-pages/man5/systemd.unit.5.html' },
    { title: 'systemctl(1) manual page, man7.org', url: 'https://man7.org/linux/man-pages/man1/systemctl.1.html' },
    { title: 'uname(1) manual page, man7.org', url: 'https://man7.org/linux/man-pages/man1/uname.1.html' },
  ],
  test: {
    kind: 'challenge',
    seedFs: dbServer(),
    startDir: HOME,
    host: DB,
    commands: COMMANDS,
    teaches: [],
    noHints: true,
    objectives: [
      {
        id: 'final-firmware',
        label: 'The database server db-02 was restarted last night. Follow its boot from the start: look at what Linux keeps from the firmware',
        hint: '',
        answer: `ls ${FIRMWARE}`,
        why: 'What the firmware handed to Linux is kept in the folder /sys/firmware.',
        check: lists(FIRMWARE),
      },
      asks('final-which', 'Answer: which firmware started it?', '', `ls ${FIRMWARE}`, {
        question: 'Which firmware started this server?',
        options: ['UEFI', 'BIOS', 'GRUB', 'systemd'],
        correct: 1,
        nudge: '',
        right: 'ls printed acpi, dmi and memmap, and no efi folder. This older server started the BIOS way.',
      }),
      {
        id: 'final-cmdline',
        label: 'Print the line the bootloader passed to the kernel',
        hint: '',
        answer: `cat ${CMDLINE}`,
        why: 'The kernel keeps what the bootloader passed to it in /proc/cmdline.',
        check: reads(CMDLINE),
      },
      {
        id: 'final-release',
        label: 'Ask the kernel which version is running now',
        hint: '',
        answer: 'uname -r',
        why: 'uname -r prints the release of the running kernel.',
        check: unameRelease,
      },
      asks('final-same', 'Answer: did the bootloader load the kernel that runs?', '', 'uname -r', {
        question: 'Is the running kernel the one the bootloader loaded?',
        options: [
          'Yes. Both name 6.1.0-18-amd64',
          'No. The bootloader loaded 6.1.0-18 and 6.1.0-21 runs',
          'The two lines cannot be compared',
        ],
        correct: 0,
        nudge: '',
        right: 'The line starts with BOOT_IMAGE=/boot/vmlinuz-6.1.0-18-amd64, and uname -r printed 6.1.0-18-amd64. It is the same kernel.',
      }),
      {
        id: 'final-uptime',
        label: 'Find out how long ago the kernel started',
        hint: '',
        answer: `cat ${UPTIME}`,
        why: 'The first number in /proc/uptime is the seconds since the system started.',
        check: reads(UPTIME),
      },
      asks('final-when', 'Answer: when was the restart?', '', `cat ${UPTIME}`, {
        question: 'About how long ago did this server start?',
        options: ['About eleven minutes ago', 'About eleven hours ago', 'About eleven days ago'],
        correct: 1,
        nudge: '',
        right: 'The first number is 39600 seconds, and an hour is 3,600. That is eleven hours: the restart was last night, as you were told.',
      }),
      {
        id: 'final-first',
        label: 'Ask for the name of program number 1',
        hint: '',
        answer: `cat ${FIRST_PROGRAM}`,
        why: 'The file comm in /proc/1 holds the name of the first program.',
        check: reads(FIRST_PROGRAM),
      },
      {
        id: 'final-wants',
        label: 'List the services it starts at boot',
        hint: '',
        answer: `ls ${WANTS}`,
        why: 'Every entry in multi-user.target.wants is a service that systemd starts at boot.',
        check: lists(WANTS),
      },
      asks('final-db', 'Answer: will the database come back by itself?', '', `ls ${WANTS}`, {
        question: 'The database program on this server is PostgreSQL. Will it start by itself after the next restart?',
        options: ['Yes. postgresql.service is in the list', 'No. postgresql.service is not in the list', 'Only if cron starts it'],
        correct: 0,
        nudge: '',
        right: 'The list has cron, postgresql and ssh. postgresql.service is there, so systemd starts the database at every boot.',
      }),
    ],
  },
}
