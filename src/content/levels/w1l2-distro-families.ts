import { pagesOf } from '../../game/taskSteps'
import type { CommandResult, ShellState } from '../../shell'
import { namedPath, ran, wordsOf } from '../checks'
import type { Ask, ChallengeTest, LessonTask, Level, Objective } from '../types'
import {
  ALPINE_HOST,
  alpineContainer,
  ARCH_HOST,
  archBox,
  DEBIAN_HOST,
  debianServer,
  MINT_HOST,
  mintLaptop,
  ROCKY_HOST,
  rockyServer,
  UBUNTU_HOST,
  ubuntuServer,
} from './w1l2-machines'

// Distro Families, built to the Lesson standard (CLAUDE.md): five tasks, each
// on a machine of its own, the "It is in the car" knowledge break after the
// third, and a final challenge with no hints.
//
// The learner has not met the terminal yet (World 2 teaches it), so this
// level lends them `cat` and `ls` with every step spelled out, and teaches
// one command of its own, `uname`.

const HOME = '/home/pip'
const COMMANDS = ['cat', 'ls', 'uname']

const OS_RELEASE = '/etc/os-release'
const readOsRelease = (shell: ShellState, last: CommandResult) => ran(last, 'cat') && namedPath(last, shell, OS_RELEASE)
const listEtc = (shell: ShellState, last: CommandResult) => ran(last, 'ls') && namedPath(last, shell, '/etc')
const unameWith = (flag: string) => (_shell: ShellState, last: CommandResult) =>
  ran(last, 'uname') && wordsOf(last).some((w) => /^-[a-z]+$/.test(w) && (w.includes(flag) || w.includes('a')))

/** A step answered by picking an option, once the answer is on screen. */
function asks(id: string, label: string, hint: string, answer: string, ask: Ask): Objective {
  return { id, label, hint, answer, ask, check: () => false }
}

function practice(host: string, seedFs: ChallengeTest['seedFs'], objectives: Objective[]): ChallengeTest {
  return { kind: 'challenge', seedFs, startDir: HOME, commands: COMMANDS, teaches: [], host, objectives }
}

const tasks: LessonTask[] = [
  {
    title: 'What a distro is',
    pages: [
      'You met the **kernel** in the last level: the core that talks to the hardware. Nobody installs a kernel on its own.\n\nYou install a **distribution**, or distro: the Linux kernel bundled with programs and tools, ready to install and use. A distro adds the shell, a way to install software, and sensible settings. There are hundreds of them.',
      'Picture a small company. Its website runs on a server with Ubuntu. Its database server runs Rocky Linux. A developer\'s laptop runs Fedora.\n\nThree distros, three sets of tools. Underneath, they all run the same Linux kernel. That is why what you learn here works on every one of them.',
      'From here on you work in a **terminal**: you type a command, press Enter, and read what comes back.\n\nYour first command is `cat`. It prints a file. Every distro describes itself in one file:\n\n`cat /etc/os-release`\n\nType it exactly. Spaces, slashes and lower case all matter. A typo gets you an error message, never a broken computer.',
    ],
    practice: practice(UBUNTU_HOST, ubuntuServer(), [
      {
        id: 't1-os-release',
        label: 'Print the file that describes this machine: cat /etc/os-release',
        hint: 'Type cat, a space, then /etc/os-release. Press Enter.',
        answer: 'cat /etc/os-release',
        why: 'cat prints a file, and every distro keeps its name and version in /etc/os-release.',
        check: readOsRelease,
      },
      asks('t1-version', 'Answer: which version of Ubuntu is this?', 'The answer is in what cat just printed. Scroll up inside the terminal if the line has moved out of view.', 'cat /etc/os-release', {
        question: 'Which version of Ubuntu does this machine run?',
        options: ['20.04', '22.04', '24.04', '24.10'],
        correct: 2,
        nudge: 'Look for the line that starts with VERSION_ID.',
        right: 'The line VERSION_ID="24.04" says so. Ubuntu names a version after its year and month: 24.04 came out in April 2024.',
      }),
      {
        id: 't1-mistake',
        label: 'Make a beginner\'s mistake on purpose. Leave out the first slash: cat etc/os-release',
        hint: 'The same command, without the slash in front of etc. Read the error it gives.',
        answer: 'cat etc/os-release',
        why: 'Without the first slash, cat looks for a folder called etc inside the folder you are in. There is none, so it says: No such file or directory.',
        mistake: true,
        check: (_shell, last) => wordsOf(last)[0] === 'cat' && last.code !== 0 && last.stderr.includes('No such file or directory'),
      },
      {
        id: 't1-kernel',
        label: 'Ask the kernel for its release: uname -r',
        hint: 'Type uname, a space, then -r. The r is for release.',
        answer: 'uname -r',
        why: 'uname asks the running kernel about itself, and -r prints its release.',
        check: unameWith('r'),
      },
      asks('t1-two-numbers', 'Answer: is the kernel release the Ubuntu version?', 'Compare what uname -r printed with the VERSION_ID line.', 'uname -r', {
        question: 'Is the kernel release the same number as the Ubuntu version?',
        options: ['Yes, both are 24.04', 'No. Ubuntu is 24.04 and the kernel is 6.8.0-31-generic', 'No. Ubuntu is 6.8 and the kernel is 24.04'],
        correct: 1,
        nudge: 'Compare what uname -r printed with the VERSION_ID line from before.',
        right: 'A distro has a version, and the kernel inside it has its own. Two different things, two different numbers.',
      }),
    ]),
  },
  {
    title: 'Families and package managers',
    pages: [
      'Distros are rarely built from nothing. Ubuntu started from Debian and still builds on it. Linux Mint builds on Ubuntu.\n\nThat makes the three a **family**: related distros that work in much the same way. Learn one, and its relatives feel familiar.\n\nMost distros belong to one of four big families.',
      'What a family shares is its **package manager**: the tool that installs, updates and removes software.\n\n- **Debian family** (Debian, Ubuntu, Linux Mint) uses `apt` and `.deb` packages.\n- **Red Hat family** (Fedora, RHEL, Rocky) uses `dnf` and `.rpm` packages.\n- **Arch family** (Arch, Manjaro) uses `pacman`.\n- **SUSE family** (openSUSE) uses `zypper`.\n\nSame job, different commands.',
      'Why care? Guides are written for one family. A guide that says `apt install nginx` works on Ubuntu. On Rocky there is no `apt`, and the shell answers `command not found`.\n\nSo check the family before you follow a guide. In `/etc/os-release`, the `ID` line names the distro and `ID_LIKE` names what it builds on.',
    ],
    practice: practice(ROCKY_HOST, rockyServer(), [
      {
        id: 't2-os-release',
        label: 'Find out what this database server runs: print /etc/os-release',
        hint: 'The same command as before: cat, then the path /etc/os-release.',
        answer: 'cat /etc/os-release',
        why: 'The file is in the same place on every distro, so the same command works here.',
        check: readOsRelease,
      },
      asks('t2-family', 'Answer: which family does it build on?', 'Find the ID_LIKE line in what cat printed.', 'cat /etc/os-release', {
        question: 'Which family does this machine build on?',
        options: ['The Debian family', 'The Red Hat family', 'The Arch family', 'The SUSE family'],
        correct: 1,
        nudge: 'Find the line that starts with ID_LIKE. The word rhel is short for Red Hat Enterprise Linux.',
        right: 'ID_LIKE="rhel centos fedora": Rocky builds on Red Hat Enterprise Linux, so it is in the Red Hat family.',
      }),
      {
        id: 't2-apt',
        label: 'A guide tells you to use apt. Try it and read the error: apt',
        hint: 'Just the three letters apt, then Enter.',
        answer: 'apt',
        why: 'apt belongs to the Debian family. A Red Hat family machine does not have it, so the shell cannot find the command.',
        mistake: true,
        check: (_shell, last) => wordsOf(last)[0] === 'apt' && last.code === 127,
      },
      {
        id: 't2-etc',
        label: 'List what is in the settings folder: ls /etc',
        hint: 'ls lists a folder. Type ls, a space, then /etc.',
        answer: 'ls /etc',
        why: 'ls lists what is in a folder, and /etc is where a system keeps its settings.',
        check: listEtc,
      },
      asks('t2-manager', 'Answer: which package manager does it have?', 'One name in the list is a package manager from the lesson.', 'ls /etc', {
        question: 'Which package manager does this machine have? One folder in /etc is named after it.',
        options: ['apt', 'dnf', 'pacman', 'zypper'],
        correct: 1,
        nudge: 'Read the names ls /etc printed. One of them is a package manager from the lesson.',
        right: 'There is a folder /etc/dnf, where dnf keeps its settings. Red Hat family, so dnf.',
      }),
    ]),
  },
  {
    title: 'Which distro is this machine?',
    pages: [
      'At work you rarely set up the machines yourself. Someone hands you a server and says: the mail is slow, take a look.\n\nYour first question is always the same. What does this machine run? The answer decides which commands, which guides and which fixes apply.',
      'Three checks answer it:\n\n1. `cat /etc/os-release` for the distro, its version and its family.\n2. `uname -r` for the kernel release.\n3. `ls /etc` for the package manager and other clues.\n\nA good bug report starts with exactly these facts, so make them a habit.',
      'The lines of `os-release` you need most:\n\n- `PRETTY_NAME`: the name, written for people\n- `ID`: the short name that scripts check\n- `VERSION_ID`: the version\n- `ID_LIKE`: the family\n\nA distro that starts a family, like Debian, has no `ID_LIKE` line. It is not like another distro. It is the original.',
    ],
    practice: practice(DEBIAN_HOST, debianServer(), [
      {
        id: 't3-os-release',
        label: 'Check one: print the file that describes this mail server',
        hint: 'cat, then the path of the os-release file in /etc.',
        answer: 'cat /etc/os-release',
        why: 'os-release gives the distro, its version and its family in one go.',
        check: readOsRelease,
      },
      asks('t3-distro', 'Answer: which distro and version is it?', 'PRETTY_NAME says it in plain words.', 'cat /etc/os-release', {
        question: 'Which distro and version is this mail server?',
        options: ['Debian 11', 'Debian 12', 'Ubuntu 12.04', 'Rocky Linux 9.4'],
        correct: 1,
        nudge: 'The PRETTY_NAME line says it in plain words.',
        right: 'PRETTY_NAME="Debian GNU/Linux 12 (bookworm)": Debian 12, code name bookworm. And no ID_LIKE line, because Debian starts its family.',
      }),
      {
        id: 't3-kernel',
        label: 'Check two: print the kernel release',
        hint: 'uname, with the option for release.',
        answer: 'uname -r',
        why: 'uname -r prints the release of the kernel that is running.',
        check: unameWith('r'),
      },
      {
        id: 't3-etc',
        label: 'Check three: list what is in /etc',
        hint: 'ls, then the folder.',
        answer: 'ls /etc',
        why: 'The names in /etc show the package manager and files only this family has.',
        check: listEtc,
      },
      {
        id: 't3-point',
        label: 'One file in /etc holds the exact Debian version. Print it',
        hint: 'Its name starts with debian. Use cat with the full path, starting at /etc.',
        answer: 'cat /etc/debian_version',
        why: 'Debian keeps its exact version in the small file /etc/debian_version.',
        check: (shell, last) => ran(last, 'cat') && namedPath(last, shell, '/etc/debian_version'),
      },
      asks('t3-exact', 'Answer: what is the exact Debian version?', 'Print the file /etc/debian_version.', 'cat /etc/debian_version', {
        question: 'What is the exact version of Debian on this machine?',
        options: ['12', '12.0', '12.5', '6.1'],
        correct: 2,
        nudge: 'os-release only says 12. The file /etc/debian_version says more.',
        right: 'os-release says 12, and /etc/debian_version adds the point release: 12.5. Small updates move the last number.',
      }),
    ]),
  },
  {
    title: 'Fixed and rolling releases',
    pages: [
      'Distros also differ in how they ship updates.\n\nA **fixed release** has version numbers. Ubuntu 24.04 stays Ubuntu 24.04. For years it gets security fixes and no big changes. Then you move to the next version in one planned step.\n\nDebian, Ubuntu, RHEL and Rocky work this way.',
      'A **rolling release** has no versions. New software arrives all the time, a little with every update, so you are always on the latest.\n\nArch and openSUSE Tumbleweed work this way.\n\nThe file shows it. A fixed release has a `VERSION_ID` line. Arch has `BUILD_ID=rolling` and no version at all.',
      'Which is better? It depends on the job.\n\nA server should behave on Friday as it did on Monday. So servers mostly run fixed releases with long support: an Ubuntu LTS version (long term support) gets five years of updates.\n\nA developer who wants the newest tools may pick rolling, and accepts that any update can change things.',
    ],
    practice: practice(ARCH_HOST, archBox(), [
      {
        id: 't4-os-release',
        label: 'This is a developer\'s own machine. Print the file that describes it',
        hint: 'The first check, as always: cat and the os-release file.',
        answer: 'cat /etc/os-release',
        why: 'os-release also shows the release model: a version, or the word rolling.',
        check: readOsRelease,
      },
      asks('t4-rolling', 'Answer: which line shows the release model?', 'Look for the word rolling in what cat printed.', 'cat /etc/os-release', {
        question: 'Which line tells you this machine is on a rolling release?',
        options: ['VERSION_ID="rolling"', 'BUILD_ID=rolling', 'ID_LIKE=rolling', 'No line says so'],
        correct: 1,
        nudge: 'Look for the word rolling in what cat printed, and read the start of that line.',
        right: 'BUILD_ID=rolling, and no VERSION_ID line anywhere. Arch has no version numbers.',
      }),
      {
        id: 't4-kernel',
        label: 'Print the kernel release',
        hint: 'uname and the option for release.',
        answer: 'uname -r',
        why: 'A rolling release usually runs a newer kernel than a fixed one, and uname -r shows which.',
        check: unameWith('r'),
      },
      {
        id: 't4-etc',
        label: 'List what is in /etc',
        hint: 'ls and the folder.',
        answer: 'ls /etc',
        why: 'The package manager keeps its settings in /etc, under its own name.',
        check: listEtc,
      },
      asks('t4-manager', 'Answer: what is the package manager\'s settings file?', 'One file in the list is named after the Arch family\'s package manager.', 'ls /etc', {
        question: 'What is the settings file of the package manager called on this machine?',
        options: ['apt.conf', 'dnf.conf', 'pacman.conf', 'zypper.conf'],
        correct: 2,
        nudge: 'ls /etc printed it. It is named after the Arch family\'s package manager.',
        right: '/etc/pacman.conf. Arch family, so pacman.',
      }),
    ]),
  },
  {
    title: 'Distros on servers, and your first distro',
    pages: [
      'On servers and in the cloud, a few distros do most of the work: Ubuntu Server, Debian, and RHEL with its free rebuilds, Rocky and AlmaLinux. Cloud providers add their own, like Amazon Linux.\n\nThey win there for the same reasons: fixed releases, years of security updates, and a guide for every problem.',
      'This matters in a DevOps or SRE job. One team may run Ubuntu web servers, Rocky databases and hundreds of containers: small boxed-off systems that each run one program. Many are built on Alpine, a tiny distro whose package manager is `apk`.\n\nThe same fix is `apt install` on one machine and `dnf install` on the next. Setup scripts read `/etc/os-release` first, just as you do.',
      'And your own first distro? Pick one with a big community, so every question already has an answer. Ubuntu, Linux Mint and Fedora are all good places to start.\n\nYou cannot choose wrong. The commands in this course work the same on all three, because the kernel and the basic tools are shared.',
    ],
    practice: practice(ALPINE_HOST, alpineContainer(), [
      {
        id: 't5-os-release',
        label: 'You are inside a container. Print the file that describes it',
        hint: 'A container has an os-release file too. cat it.',
        answer: 'cat /etc/os-release',
        why: 'A container carries its own distro files, so os-release names the distro it was built on.',
        check: readOsRelease,
      },
      {
        id: 't5-etc',
        label: 'List what is in /etc',
        hint: 'ls and the folder.',
        answer: 'ls /etc',
        why: 'Even a tiny distro keeps its package manager\'s settings in /etc.',
        check: listEtc,
      },
      asks('t5-manager', 'Answer: which package manager is in this container?', 'One folder in the list is named after it.', 'ls /etc', {
        question: 'Which package manager does this container have?',
        options: ['apk', 'apt', 'dnf', 'pacman'],
        correct: 0,
        nudge: 'Read the names ls /etc printed. Careful: two package managers start with ap.',
        right: 'The folder /etc/apk: Alpine uses apk. A guide that says apt install will not work in here.',
      }),
      {
        id: 't5-build',
        label: 'Print the kernel\'s build line: uname -v',
        hint: 'uname again, this time with -v.',
        answer: 'uname -v',
        why: 'uname -v prints the build number and date of the kernel, and often who built it.',
        check: unameWith('v'),
      },
      asks('t5-host', 'Answer: whose kernel is this container using?', 'Read the build line uname -v printed.', 'uname -v', {
        question: 'A container has no kernel of its own. It uses the kernel of the server it runs on. Which distro built this kernel?',
        options: ['Alpine', 'Debian', 'Rocky', 'Ubuntu'],
        correct: 3,
        nudge: 'Read the line uname -v printed. A distro\'s name is in it.',
        right: 'The build line says #45-Ubuntu. The container is Alpine, and the server under it runs Ubuntu: two distros sharing one kernel.',
      }),
    ]),
  },
]

export const distroFamilies: Level = {
  id: 'w1-l2-distro-families',
  world: 1,
  level: 2,
  title: 'Distro Families',
  blurb: 'One kernel, many flavours: find out what any machine runs.',
  xp: 40,
  knowledgeBreak: 'it-is-in-the-car',
  breakAfterTask: 3,
  tasks,
  lessonPages: pagesOf(tasks),
  recap: [
    'A **distribution** (distro) is the Linux kernel plus tools, a package manager and settings, ready to install.',
    'Distros come in families that share a package manager: Debian has `apt`, Red Hat has `dnf`, Arch has `pacman` and SUSE has `zypper`.',
    '`uname -r` prints the kernel release. The file /etc/os-release names the distro, its version and its family.',
    'A fixed release has versions and long support, so servers mostly run one. A rolling release updates all the time.',
  ],
  test: {
    kind: 'challenge',
    seedFs: mintLaptop(),
    startDir: HOME,
    host: MINT_HOST,
    commands: COMMANDS,
    teaches: ['uname'],
    noHints: true,
    objectives: [
      {
        id: 'final-os-release',
        label: 'A colleague leaves a laptop on your desk. Find out what it runs: print the file that describes it',
        hint: '',
        answer: 'cat /etc/os-release',
        why: 'Every distro describes itself in /etc/os-release, and cat prints it.',
        check: readOsRelease,
      },
      asks('final-distro', 'Answer: which distro and version is it?', '', 'cat /etc/os-release', {
        question: 'Which distro and version is this laptop?',
        options: ['Ubuntu 22.04', 'Linux Mint 21', 'Linux Mint 22', 'Debian 12'],
        correct: 2,
        nudge: '',
        right: 'PRETTY_NAME="Linux Mint 22".',
      }),
      asks('final-family', 'Answer: what does it build on?', '', 'cat /etc/os-release', {
        question: 'Which distros does it build on?',
        options: ['Red Hat', 'Arch', 'Ubuntu and Debian', 'None. It starts its own family'],
        correct: 2,
        nudge: '',
        right: 'ID_LIKE="ubuntu debian": Mint builds on Ubuntu, which builds on Debian. One family, three generations.',
      }),
      {
        id: 'final-etc',
        label: 'Look for the package manager: list the settings folder',
        hint: '',
        answer: 'ls /etc',
        why: 'The package manager has a folder of its own in /etc.',
        check: listEtc,
      },
      asks('final-guide', 'Answer: will the guide work?', '', 'ls /etc', {
        question: 'A note on the laptop says: "Install htop with dnf install htop." Will that work here?',
        options: ['Yes. Every distro has dnf', 'No. This machine has apt', 'No. This machine has pacman', 'No. This machine has zypper'],
        correct: 1,
        nudge: '',
        right: 'There is a folder /etc/apt and no dnf. Debian family, so the guide needs apt install.',
      }),
      {
        id: 'final-kernel',
        label: 'Print the kernel release for your report',
        hint: '',
        answer: 'uname -r',
        why: 'uname -r prints the release of the running kernel.',
        check: unameWith('r'),
      },
      asks('final-model', 'Answer: fixed or rolling?', '', 'cat /etc/os-release', {
        question: 'Is this laptop on a fixed release or a rolling release?',
        options: ['Fixed. It has a VERSION_ID', 'Rolling. It says BUILD_ID=rolling', 'The file does not say'],
        correct: 0,
        nudge: '',
        right: 'VERSION_ID="22": a version number, so a fixed release.',
      }),
    ],
  },
}
