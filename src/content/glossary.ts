// Pip's glossary: Linux words in plain English. Every meaning must be true
// on a real Linux system, one or two short sentences, with `code` in
// backticks. Lessons link a **bold** word to its entry when the word (or one
// of its other forms in `also`) is listed here.

export type GlossaryEntry = {
  /** The word as shown on the page. */
  term: string
  /** Other forms that mean the same entry: plurals, short names, synonyms. */
  also?: string[]
  /** The meaning: one or two short sentences. */
  meaning: string
}

export const GLOSSARY: GlossaryEntry[] = [
  {
    term: 'absolute path',
    also: ['absolute paths'],
    meaning:
      'A path that starts from the root directory, `/`, so it points to the same place wherever you are. Example: `/home/pip/notes.txt`.',
  },
  {
    term: 'argument',
    also: ['arguments'],
    meaning:
      'What you give a command to work on, typed after its name. In `cat notes.txt`, the argument is `notes.txt`.',
  },
  {
    term: 'Bash',
    meaning:
      'The shell you get by default on most Linux distributions. The name is short for Bourne Again Shell.',
  },
  {
    term: 'BIOS',
    meaning:
      'The firmware on older PCs. It checks the hardware when you switch on, then starts the bootloader. Newer computers use UEFI instead.',
  },
  {
    term: 'bootloader',
    also: ['bootloaders', 'boot loader'],
    meaning:
      'A small program that runs after the firmware. It loads the kernel into memory and starts it. GRUB is a common one.',
  },
  {
    term: 'command',
    also: ['commands'],
    meaning: 'An instruction you type into the shell, like `ls`. Most commands are small programs.',
  },
  {
    term: 'command line',
    also: ['CLI'],
    meaning: 'Using a computer by typing commands instead of clicking. It is often shortened to CLI.',
  },
  {
    term: 'directory',
    also: ['directories', 'folder', 'folders'],
    meaning: 'The Linux word for a folder: a place that holds files and other directories.',
  },
  {
    term: 'distribution',
    also: ['distributions', 'distro', 'distros'],
    meaning:
      'A complete operating system built around the Linux kernel, with tools, apps and a package manager. Debian, Fedora and Arch Linux are distributions. Often shortened to distro.',
  },
  {
    term: 'filesystem',
    also: ['file system', 'filesystems'],
    meaning:
      'The way files are organised. On Linux it is one tree of directories that starts at the root directory, `/`.',
  },
  {
    term: 'firmware',
    meaning:
      'Software built into the hardware of a computer. It is the first thing to run when you switch on, and it starts the bootloader. BIOS and UEFI are firmware.',
  },
  {
    term: 'GNU',
    meaning:
      'A project started in 1983 to build a free operating system that works like Unix. Many everyday commands on Linux, such as `ls` and `cp`, come from GNU.',
  },
  {
    term: 'GNU/Linux',
    meaning: 'A name for the whole system: the Linux kernel together with the GNU tools.',
  },
  {
    term: 'group',
    also: ['groups'],
    meaning: 'A named set of users. Every file belongs to one group, and that group has its own permissions on the file.',
  },
  {
    term: 'GRUB',
    meaning:
      'A bootloader used by many Linux distributions. It can show a menu to choose which system to start.',
  },
  {
    term: 'hidden file',
    also: ['hidden files', 'dotfile', 'dotfiles'],
    meaning:
      'A file or directory whose name starts with a dot, like `.bashrc`. `ls` leaves these out unless you add `-a`.',
  },
  {
    term: 'home directory',
    also: ['home', 'home folder', 'home directories'],
    meaning:
      'Your own directory, where your files and settings live. For the user pip it is `/home/pip`, and `~` is a shortcut for it.',
  },
  {
    term: 'init',
    meaning:
      'The first program the kernel starts. It has process ID 1 and starts everything else. On most distributions today it is systemd.',
  },
  {
    term: 'kernel',
    also: ['Linux kernel', 'kernels'],
    meaning:
      'The core of the operating system. It talks to the hardware and shares out memory and processor time between programs.',
  },
  {
    term: 'Linux',
    meaning:
      'Strictly, the kernel that Linus Torvalds first released in 1991. Most people also use the word for a whole operating system built on that kernel.',
  },
  {
    term: 'log file',
    also: ['log files', 'log', 'logs'],
    meaning:
      'A file where a program writes down what it did and what went wrong, usually one line at a time. Many log files live in `/var/log`.',
  },
  {
    term: 'man page',
    also: ['man pages', 'manual page', 'manual pages'],
    meaning: 'The built-in manual for a command. `man ls` opens the page for `ls`.',
  },
  {
    term: 'open source',
    also: ['open-source'],
    meaning: 'Software with source code that anyone can read, change and share.',
  },
  {
    term: 'operating system',
    also: ['operating systems', 'OS'],
    meaning: 'The software that runs a computer and lets programs use its hardware.',
  },
  {
    term: 'option',
    also: ['options', 'flag', 'flags'],
    meaning:
      'An extra you add to a command to change what it does. Options usually start with a dash: in `ls -l`, the option is `-l`. Also called a flag.',
  },
  {
    term: 'owner',
    also: ['owners'],
    meaning: 'The user a file belongs to. The owner can change the permissions of the file.',
  },
  {
    term: 'package manager',
    also: ['package managers'],
    meaning:
      'The tool a distribution uses to install, update and remove software. Debian and Ubuntu use `apt`, and Fedora uses `dnf`.',
  },
  {
    term: 'path',
    also: ['paths'],
    meaning:
      'The address of a file or directory: names joined by `/`, like `/home/pip/notes.txt`.',
  },
  {
    term: 'permissions',
    also: ['permission'],
    meaning:
      'The rules that say who may read, change or run a file. There are three sets: one for the owner, one for the group and one for everyone else.',
  },
  {
    term: 'prompt',
    also: ['prompts'],
    meaning:
      'The text the shell shows when it is ready for your next command. It usually ends with `$`, or with `#` when you are root.',
  },
  {
    term: 'relative path',
    also: ['relative paths'],
    meaning:
      'A path that starts from the directory you are in, so it does not begin with `/`. Example: `notes/todo.txt`.',
  },
  {
    term: 'root',
    also: ['root user', 'root directory', 'superuser'],
    meaning:
      'Two things share this name. The root directory, `/`, is the top of the filesystem and holds everything else. The root user is the administrator account, which is allowed to do anything.',
  },
  {
    term: 'shell',
    also: ['shells'],
    meaning: 'The program that reads the commands you type and runs them. Bash is the most common shell on Linux.',
  },
  {
    term: 'sudo',
    meaning:
      'A command that runs another command as root, the administrator. On a real system it usually asks for your password first.',
  },
  {
    term: 'systemd',
    meaning:
      'The init system most Linux distributions use today. It starts the services the system needs and keeps them running.',
  },
  {
    term: 'terminal',
    also: ['terminals'],
    meaning:
      'The window you type commands into. The terminal shows the text, and the shell inside it runs your commands.',
  },
  {
    term: 'UEFI',
    meaning: 'The firmware on most modern computers. It replaced the older BIOS and starts the bootloader.',
  },
  {
    term: 'Unix',
    meaning: 'An operating system created at Bell Labs in 1969. Linux was written to work like it.',
  },
  {
    term: 'user',
    also: ['users'],
    meaning: 'An account on the system. Each user has a name and a home directory, and owns the files they create.',
  },
  {
    term: 'wildcard',
    also: ['wildcards', 'pattern', 'patterns'],
    meaning:
      'A character that stands for other characters in a name. `*` matches any number of characters and `?` matches exactly one, so `*.txt` means every name that ends in .txt.',
  },
  {
    term: 'working directory',
    also: ['current directory', 'current working directory'],
    meaning: 'The directory you are in right now. `pwd` prints it, and `cd` moves you to another one.',
  },
]

/**
 * The id of an entry on the glossary page, as in /glossary#word-home-directory.
 * The "word-" in front keeps it apart from other ids on the page (the app
 * itself lives in #root, and "root" is a glossary word).
 */
export function glossaryId(term: string): string {
  const slug = term
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
  return `word-${slug}`
}

const BY_WORD = new Map<string, GlossaryEntry>()
for (const entry of GLOSSARY) {
  for (const word of [entry.term, ...(entry.also ?? [])]) BY_WORD.set(word.toLowerCase(), entry)
}

/** The entry for a word as written in a lesson ("Directories", "distro"), or null. */
export function findGlossaryEntry(word: string): GlossaryEntry | null {
  return BY_WORD.get(word.trim().toLowerCase()) ?? null
}

/** Entries whose word, other forms or meaning contain the search text. */
export function searchGlossary(query: string, entries: readonly GlossaryEntry[] = GLOSSARY): GlossaryEntry[] {
  const q = query.trim().toLowerCase()
  if (!q) return [...entries]
  return entries.filter((entry) =>
    [entry.term, ...(entry.also ?? []), entry.meaning].some((text) => text.toLowerCase().includes(q)),
  )
}
