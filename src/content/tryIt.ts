// "Try it on a real computer": one short page per released world that shows
// how to open a real terminal and which of the world's commands are safe to
// try there. Text may use `code` and **bold** (the Markdown component).
// Every statement here must be true on current Windows, macOS and Linux.

/** One way to get to a terminal. */
export type TrySystem = {
  id: 'windows' | 'macos' | 'linux'
  name: string
  /** One or two sentences before the steps. */
  intro: string
  steps: string[]
  /** A short line after the steps. */
  after?: string
}

/** One command to type, and what it does on a real system. */
export type TryCommand = {
  command: string
  does: string
  /** Where macOS behaves differently for this command. */
  mac?: string
}

export type TryWorld = {
  world: number
  /** One or two sentences that tie the page to what the world taught. */
  intro: string
  /** Commands in the order to type them. */
  commands: TryCommand[]
  /** What can go wrong with this world's commands on a real computer. */
  warnings: string[]
  /** Where macOS differs for what this world taught. */
  mac: string[]
}

export const TRY_SYSTEMS: TrySystem[] = [
  {
    id: 'windows',
    name: 'Windows',
    intro:
      'Windows is not Linux, but it can run a real Linux next to your Windows programs. Microsoft calls this WSL, the Windows Subsystem for Linux. It is free and needs Windows 11 or an up to date Windows 10.',
    steps: [
      'Right-click the Start button and choose **Terminal (Admin)**. On Windows 10 it is called **Windows PowerShell (Admin)**.',
      'Type `wsl --install` and press Enter. This downloads Linux, with Ubuntu as the distro unless you pick another.',
      'Restart the computer when it asks you to.',
      'Open **Ubuntu** from the Start menu. The first time, it asks you to choose a Linux username and password.',
    ],
    after:
      'Nothing shows on screen while you type the password, not even dots. That is normal: type it and press Enter.',
  },
  {
    id: 'macos',
    name: 'macOS',
    intro:
      'macOS is not Linux either, but it is a Unix system, so it already has a terminal and most of the commands you learned. Nothing to install.',
    steps: [
      'Press Command and Space to open Spotlight, type `Terminal` and press Return.',
      'Or open Finder, then **Applications**, then **Utilities**, then **Terminal**.',
    ],
    after: 'Some commands behave a little differently on a Mac. The notes further down say where.',
  },
  {
    id: 'linux',
    name: 'Linux',
    intro: 'You already have everything. Linux desktops come with a terminal program.',
    steps: [
      'Open the applications menu and search for `Terminal`. Depending on the desktop it may have another name, such as Konsole.',
      'On many desktops, Ubuntu among them, pressing Ctrl, Alt and T together opens one too. Not every desktop has that shortcut.',
    ],
  },
]

/** True for every world: shown on each page, before the world's own warnings. */
export const TRY_WARNINGS: string[] = [
  'A real terminal has no Reset button. `rm` deletes for good: there is no recycle bin and no undo.',
  'Never paste a command you do not understand, wherever you found it. Read it first, part by part. Explain a Command on this site can help.',
  'Never use `sudo` with `rm` while you are learning. `sudo` runs a command as the administrator, so the permissions that protect the system no longer stop it.',
  'The commands that destroy the sandbox on this site would destroy a real system too. Keep them in the sandbox.',
]

export const TRY_WORLDS: TryWorld[] = [
  {
    world: 1,
    intro:
      'Penguin Island was about ideas: the kernel, distros and how a machine boots. These commands only look around. They change nothing, so they are safe anywhere.',
    commands: [
      {
        command: 'uname -s',
        does: 'Prints the name of the kernel. On Linux, and inside WSL, it says `Linux`.',
        mac: 'A Mac says `Darwin`, the name of the macOS kernel.',
      },
      {
        command: 'uname -r',
        does: 'Prints the version of the kernel that is running right now.',
      },
      {
        command: 'cat /etc/os-release',
        does: 'Shows which distro you are on and its version. Look for the line that starts with `PRETTY_NAME`.',
        mac: 'This file does not exist on macOS. Type `sw_vers` to see the macOS version.',
      },
      {
        command: 'uptime',
        does: 'Shows how long the system has been running since it booted.',
      },
    ],
    warnings: ['Nothing on this page deletes or changes anything. Still, type each command yourself, do not paste it.'],
    mac: [
      'macOS is its own Unix system, not a Linux distro, so there is no distro name to find.',
      'The prompt ends with `%` and not `$`. That is zsh, the shell a Mac starts by default. Linux distros usually start bash. For everything on this site the two behave almost the same.',
    ],
  },
  {
    world: 2,
    intro:
      'In the Command Caves you learned to look around, move between folders, make things and ask for help. Type these in order. Everything new lands in one practice folder in your home folder.',
    commands: [
      { command: 'whoami', does: 'Prints your username.' },
      { command: 'cd', does: 'On its own, `cd` takes you to your home folder. Start here so you know where you are.' },
      {
        command: 'pwd',
        does: 'Prints the folder you are in. On Linux your home is `/home/` and then your username.',
        mac: 'On a Mac your home is `/Users/` and then your username.',
      },
      { command: 'ls', does: 'Lists what is in your home folder. On a real computer these are your real files.' },
      { command: 'mkdir quest-practice', does: 'Makes a folder to practise in.' },
      { command: 'cd quest-practice', does: 'Steps into it. From here on, nothing you do touches your other files.' },
      { command: 'touch notes.txt', does: 'Makes an empty file.' },
      { command: 'ls', does: 'Shows `notes.txt`.' },
      {
        command: 'man ls',
        does: 'Opens the manual for `ls`. A real manual opens in a reader: scroll with the arrow keys or Space, and press `q` to get back to the prompt.',
      },
      {
        command: 'ls --help',
        does: 'Prints a summary of the options of `ls`.',
        mac: 'On a Mac this prints an error, because the macOS `ls` has no `--help`. Use `man ls`.',
      },
      {
        command: 'history',
        does: 'Lists the commands you have typed.',
        mac: 'In zsh, `history` shows only your most recent commands.',
      },
    ],
    warnings: [
      'Your real home folder holds your real files. `mkdir` and `touch` do no harm: `touch` on a file that already exists only updates its time and leaves what is inside alone.',
      'In WSL, your Windows files are visible from Linux under `/mnt/c`. Deleting something there deletes the real Windows file.',
    ],
    mac: [
      'Most Mac tools do not understand `--help`. The manual, `man` and then the command name, works everywhere.',
      'Put options before file names. Linux tools accept `ls quest-practice -l`, but the macOS `ls` takes `-l` there for the name of a file.',
      'The prompt ends with `%` and not `$`, because the default shell is zsh, not bash.',
    ],
  },
  {
    world: 3,
    intro:
      'The File Forest taught you to copy, move, delete, read, find and lock files. Type these in order. They work only inside a practice folder, so nothing else is touched.',
    commands: [
      { command: 'cd', does: 'Go to your home folder first.' },
      {
        command: 'mkdir forest-practice',
        does: 'Makes a new practice folder.',
      },
      { command: 'cd forest-practice', does: 'Steps into it. Stay in here for everything below.' },
      { command: 'cp /etc/hosts hosts.txt', does: 'Copies a small system file into your folder. Reading and copying it is harmless.' },
      { command: 'cp hosts.txt backup.txt', does: 'Makes a second copy.' },
      { command: 'mv backup.txt old.txt', does: 'Renames the copy.' },
      { command: 'head -n 3 hosts.txt', does: 'Shows the first 3 lines.' },
      {
        command: 'wc -l hosts.txt',
        does: 'Counts the lines.',
        mac: 'On a Mac the number has spaces in front of it.',
      },
      {
        command: 'find . -name "*.txt"',
        does: 'Finds both files. The dot means "start in this folder".',
        mac: 'On a Mac the starting folder is required. On Linux, `find` starts in the current folder when you leave it out.',
      },
      { command: 'chmod 600 hosts.txt', does: 'Only you may read and change your copy now.' },
      {
        command: 'ls -l',
        does: 'Shows the permissions. `hosts.txt` starts with `-rw-------`.',
        mac: 'On a Mac there may be an extra `@` or `+` after the permissions. It marks extra information macOS keeps about the file.',
      },
      { command: 'rm old.txt', does: 'Deletes the renamed copy, for good. Check the name before you press Enter.' },
      { command: 'rm hosts.txt', does: 'Deletes the other one, so the folder is empty.' },
      { command: 'cd ..', does: 'Steps back out to your home folder.' },
      {
        command: 'rmdir forest-practice',
        does: 'Removes the practice folder. `rmdir` only removes empty folders, which makes it a safe way to tidy up.',
      },
    ],
    warnings: [
      'Before `rm`, run `pwd` and `ls` so you know where you are and what is there. Be extra careful with `rm -r` and with `*`: together they delete a lot at once.',
      '`cp` and `mv` normally replace a file that already has the new name, without asking.',
      'Use `chmod` on your own practice files only. Changing permissions on system files can break things.',
      'In WSL, your Windows files are visible from Linux under `/mnt/c`. `rm` there deletes the real Windows file, and it does not go to the Recycle Bin.',
    ],
    mac: [
      'A Mac comes with the BSD versions of tools like `ls`, `cp`, `rm` and `find`. Linux distros use the GNU versions. The everyday options from this world are the same in both, but error messages are worded differently and some options exist in only one of them.',
      'Always put quotes around a pattern, as in `find . -name "*.txt"`. Without quotes, bash hands the pattern on unchanged when nothing matches it, but zsh stops with `no matches found`.',
      'On Linux, `Notes.txt` and `notes.txt` are two different files. A Mac is normally set up so that they are the same file.',
      'Put options before file names: the macOS tools stop looking for options at the first file name.',
    ],
  },
]

export function getTryWorld(world: number): TryWorld | undefined {
  return TRY_WORLDS.find((entry) => entry.world === world)
}
