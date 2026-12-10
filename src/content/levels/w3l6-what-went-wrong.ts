import { dir, file } from '../../shell'
import type { Level } from '../types'

const HOME = '/home/pip'

/** When the night shift's files were last changed: 20 November 2026, 09:14 UTC. */
const NIGHT = Date.UTC(2026, 10, 20, 9, 14)

export const whatWentWrong: Level = {
  id: 'w3-l6-what-went-wrong',
  world: 3,
  level: 6,
  title: 'What Went Wrong?',
  blurb: 'Five commands failed in the night. Read each error and work out why.',
  xp: 60,
  lessonPages: [
    '**Mission:** the night shift tried to tidy the forest server and left a note: "Five commands failed, no idea why." Your job is to read what the terminal said and work out what went wrong.\n\nAn error message is not a telling-off. It is the command saying exactly what stopped it.',
    'Most error messages have three parts, with colons between them. Take `cat: notes.txt: No such file or directory`:\n\n- `cat` is the program that is speaking\n- `notes.txt` is what it was working on\n- `No such file or directory` is why it stopped\n\nRead it slowly, from left to right.',
    'Three reasons you will meet again and again:\n\n- `No such file or directory`: there is nothing with that name there. Check the spelling. Capital letters count, so `Notes.txt` and `notes.txt` are two different names.\n- `Is a directory`: a command that works on files was given a folder.\n- `Permission denied`: the permissions do not let you do that. `ls -l` shows why.',
    'The clue is not always in the error alone. Look at the commands before it: an `ls` shows the real names, and an `ls -l` shows who owns a file.\n\nAnd remember the shell reads your line first. A `*` without quotes is swapped for the matching names before the command even starts.',
  ],
  recap: [
    'An error message names the program that is speaking, the thing it was working on, and the reason it stopped.',
    '`No such file or directory` means the name or the path is wrong. Capital and small letters are different.',
    '`Is a directory` means a file command was given a folder, and `Permission denied` means the permissions said no.',
    'The commands just before an error, like `ls` and `ls -l`, often hold the clue.',
  ],
  sources: [
    { title: 'errno(3) manual page, man7.org', url: 'https://man7.org/linux/man-pages/man3/errno.3.html' },
    { title: 'Filename expansion, Bash manual, gnu.org', url: 'https://www.gnu.org/software/bash/manual/html_node/Filename-Expansion.html' },
  ],
  test: {
    kind: 'spot',
    cases: [
      {
        goal: 'The night shift wanted to delete the old cache folder.',
        seedFs: dir({
          home: dir({ pip: dir({ cache: dir({ 'page1.tmp': file('old page'), 'page2.tmp': file('old page') }), 'site.conf': file('port=8080') }) }),
        }),
        startDir: HOME,
        commands: ['ls', 'rm cache'],
        error: "rm: cannot remove 'cache': Is a directory",
        options: [
          'There is nothing called cache in this folder.',
          'cache is a directory, and rm only deletes a directory when it is given -r.',
          'Only root is allowed to delete cache.',
        ],
        correct: 1,
        explain: 'The reason is at the end: "Is a directory". Plain rm deletes files. For a directory and everything in it, rm needs -r.',
      },
      {
        goal: 'They wanted to read the notes from the day shift.',
        seedFs: dir({
          home: dir({ pip: dir({ 'Notes.txt': file('Restart the web server at 9.'), 'todo.txt': file('Water the ferns.') }) }),
        }),
        startDir: HOME,
        commands: ['ls', 'cat notes.txt'],
        error: 'cat: notes.txt: No such file or directory',
        options: [
          'The file is called Notes.txt, with a capital N. To Linux that is a different name from notes.txt.',
          'cat cannot show files that end in .txt.',
          'The file is empty, so there is nothing to show.',
        ],
        correct: 0,
        explain: 'ls shows the real name: Notes.txt. Linux file names are case sensitive, so notes.txt does not exist here.',
      },
      {
        goal: 'They wanted to look up the door code.',
        seedFs: dir({
          home: dir({
            pip: dir({
              'door-code.txt': file('Server room door code: 4512', { owner: 'root', group: 'root', mode: 0o600, mtime: NIGHT }),
            }),
          }),
        }),
        startDir: HOME,
        commands: ['whoami', 'ls -l door-code.txt', 'cat door-code.txt'],
        error: 'cat: door-code.txt: Permission denied',
        options: [
          'The file name is spelled wrong.',
          'cat needs the -l option to read this file.',
          'The file belongs to root, and its permissions let only the owner read it. They were logged in as pip.',
        ],
        correct: 2,
        explain: 'ls -l shows -rw------- and the owner root: read and write for the owner, nothing for anyone else. whoami says pip, so pip may not read it.',
      },
      {
        goal: 'They wanted a copy of the photos folder, called photos-backup.',
        seedFs: dir({
          home: dir({ pip: dir({ photos: dir({ 'oak.png': file('picture of an oak'), 'pine.png': file('picture of a pine') }) }) }),
        }),
        startDir: HOME,
        commands: ['cp photos photos-backup', 'ls'],
        error: "cp: -r not specified; omitting directory 'photos'",
        options: [
          'photos-backup has to exist before cp can copy into it.',
          'photos is a directory. Without -r, cp leaves directories out, so nothing was copied.',
          'The copy worked. The message is only a warning.',
        ],
        correct: 1,
        explain: 'cp says it is "omitting directory": leaving it out. The ls after it shows there is no photos-backup. cp -r copies a directory with everything inside it.',
      },
      {
        goal: 'They wanted to find every .log file in the server folder.',
        seedFs: dir({
          home: dir({
            pip: dir({
              server: dir({
                'access.log': file('GET /index.html'),
                'error.log': file('disk almost full'),
                old: dir({ 'boot.log': file('started') }),
              }),
            }),
          }),
        }),
        startDir: `${HOME}/server`,
        commands: ['ls', 'find . -name *.log'],
        error: "find: paths must precede expression: `error.log'",
        options: [
          'find cannot search the folder you are standing in.',
          'There are no .log files in this folder.',
          'The pattern has no quotes, so the shell swapped *.log for access.log error.log, and find got one name too many.',
        ],
        correct: 2,
        explain: 'The shell expands an unquoted * before find starts, so find really ran with -name access.log error.log. With quotes, \'*.log\', the pattern reaches find untouched.',
      },
    ],
  },
}
