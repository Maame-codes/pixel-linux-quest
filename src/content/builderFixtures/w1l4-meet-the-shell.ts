import type { Level } from '../types'

export const meetTheShell: Level = {
  id: 'w1-l4-meet-the-shell',
  world: 1,
  level: 4,
  title: 'Meet the Shell',
  blurb: 'What a shell is, and how to read the prompt it shows you.',
  xp: 40,
  lessonPages: [
    'A **shell** is a program that reads the commands you type and runs them. On most Linux systems the shell you get is called **bash**.',
    'The shell shows a **prompt** when it is ready for you, for example `pip@island:~$`. It says who you are (`pip`), which machine you are on (`island`) and where you are. `~` is short for your home directory.',
    'Type a command and press Enter to run it. Small and capital letters are different on Linux: `ls` is a command, `LS` is not.',
  ],
  recap: [
    'The shell reads what you type and runs it. On most Linux systems it is bash.',
    'The prompt tells you who you are, which machine you are on and which directory you are in.',
    'Linux tells small and capital letters apart, in commands and in file names.',
  ],
  test: {
    kind: 'quiz',
    questions: [
      {
        prompt: 'What does a shell do?',
        options: [
          'It reads the commands you type and runs them',
          'It keeps the computer cool',
          'It draws the desktop wallpaper',
          'It connects the computer to the internet',
        ],
        correct: 0,
        explain: 'A shell reads each command you type and runs it for you.',
      },
      {
        prompt: 'Which of these is the shell on most Linux systems?',
        options: [
          'GRUB',
          'bash',
          'ext4',
          'GNOME',
        ],
        correct: 1,
        explain: 'bash is the usual shell. GRUB is a bootloader, ext4 is a filesystem and GNOME is a desktop.',
      },
      {
        prompt: 'In the prompt pip@island:~$ what does ~ stand for?',
        options: [
          'The root of the whole system',
          'The last command you ran',
          'Your home directory',
          'A hidden file',
        ],
        correct: 2,
        explain: '~ is short for your home directory, here /home/pip.',
      },
      {
        prompt: 'You typed a command. Which key runs it?',
        options: [
          'Tab',
          'Esc',
          'Shift',
          'Enter',
        ],
        correct: 3,
        explain: 'Enter sends the line to the shell, which then runs it.',
      },
      {
        prompt: 'You type LS in capital letters instead of ls. What happens?',
        options: [
          'The same as ls, capitals do not matter',
          'The shell says the command was not found',
          'The computer restarts',
        ],
        correct: 1,
        explain: 'Linux tells small and capital letters apart, so LS is a different name, and no command has it.',
      },
    ],
  },
}
