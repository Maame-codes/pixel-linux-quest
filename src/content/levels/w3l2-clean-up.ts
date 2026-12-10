import { promptLine } from '../checks'
import { dir, file, getNode } from '../../shell'
import { ran } from '../checks'
import type { Level } from '../types'

const HOME = '/home/pip'

const seedFs = dir({
  home: dir({
    pip: dir({
      'thesis.txt': file('My thesis: penguins make great system administrators.'),
      'junk.tmp': file(''),
      downloads: dir({
        'installer.tmp': file('(a leftover installer)'),
        'passport-scan.pdf': file('(a scan of your passport)'),
      }),
      cache: dir({
        'page1.cache': file('(cached web page)'),
        'page2.cache': file('(cached web page)'),
        thumbs: dir({ 'tiny.cache': file('(a tiny picture)') }),
      }),
      'old-stuff': dir(),
      photos: dir({ 'family.jpg': file('(a family photo)') }),
    }),
  }),
})

/** Files the player must not delete. */
export const IMPORTANT = ['thesis.txt', 'downloads/passport-scan.pdf', 'photos/family.jpg']

const gone = (s: Parameters<typeof getNode>[0], path: string) => getNode(s, `${HOME}/${path}`) === null

export const cleanUp: Level = {
  id: 'w3-l2-clean-up',
  world: 3,
  level: 2,
  title: 'Clean Up',
  blurb: 'The disk is full. Delete the junk with rm and rmdir, and keep what matters.',
  xp: 60,
  lastChecked: '2026-12-10',
  lessonPages: [
    '**Mission:** the disk is full and the website cannot save anything new. Time to clear out the junk.\n\n`rm FILE` deletes a file. There is **no recycle bin**: once it is gone, it is gone. So read every name before you press Enter.',
    'Directories need more care.\n\n- `rmdir NAME` removes a directory only if it is **empty**. If anything is inside, it refuses, which makes it the safe choice.\n- `rm -r NAME` deletes a directory **and everything inside it**.',
    '**Look before you delete.** Run `ls` with exactly the same path or pattern you plan to give `rm`, and read the names:\n\n- `ls downloads/*.tmp` lists every name in `downloads` that ends in `.tmp`. The `*` stands for any characters.\n- Is the list right? Press the **Up arrow**, change `ls` to `rm`, and press Enter: `rm downloads/*.tmp`.\n\nThe shell swaps the pattern for the same names for both commands, so what `ls` shows is what `rm` will get.',
    'One more safety net, for this level only: if you delete something important, the mission stops and RESTART LEVEL brings everything back. A real computer has no such button, so the `ls` habit is worth keeping.',
  ],
  recap: [
    '`rm FILE` deletes a file for good. There is no recycle bin.',
    '`rmdir NAME` only removes an empty directory, which makes it the safe choice.',
    '`rm -r NAME` deletes a directory and everything inside it.',
    'Before you delete, run `ls` with the same path or pattern, to see what would go.',
  ],
  sources: [
    { title: 'rm(1) manual page, man7.org', url: 'https://man7.org/linux/man-pages/man1/rm.1.html' },
    { title: 'rmdir(1) manual page, man7.org', url: 'https://man7.org/linux/man-pages/man1/rmdir.1.html' },
    { title: 'Filename expansion, Bash manual, gnu.org', url: 'https://www.gnu.org/software/bash/manual/html_node/Filename-Expansion.html' },
  ],
  test: {
    kind: 'challenge',
    seedFs,
    startDir: HOME,
    commands: ['ls', 'cd', 'pwd', 'cat', 'cp', 'mv', 'rm', 'rmdir'],
    failure: (s) => {
      const lost = IMPORTANT.find((p) => gone(s.fs, p))
      if (!lost) return null
      return `Oh no, ${lost} was important! rm has no recycle bin, so it is gone. Press RESTART LEVEL to put everything back and try again.`
    },
    objectives: [
      {
        id: 'junk',
        label: 'Delete junk.tmp',
        hint: 'rm deletes a file. There is no recycle bin, so read the name twice.',
        answer: 'rm junk.tmp',
        why: 'rm deletes the file you name, straight away and with no recycle bin.',
        check: (s) => gone(s.fs, 'junk.tmp'),
      },
      {
        id: 'installer',
        label: 'Delete the leftover installer in downloads, and nothing else there',
        hint: 'Give rm the path: the folder, a slash, then the file name. Try that same path with ls first, to see what rm would get.',
        answer: 'rm downloads/installer.tmp',
        why: 'The path names one file inside downloads, so rm deletes that file and nothing else.',
        check: (s) => gone(s.fs, 'downloads/installer.tmp'),
      },
      {
        id: 'old-stuff',
        label: 'Remove the empty folder old-stuff, the safe way',
        hint: 'One command only removes folders that are empty, so it can never delete a file by accident.',
        answer: 'rmdir old-stuff',
        why: 'rmdir removes a folder only when it is empty, so it cannot delete a file by accident.',
        check: (s) => gone(s.fs, 'old-stuff'),
      },
      {
        id: 'cache',
        label: 'Delete the cache folder and everything inside it',
        predict: {
          prompt: 'When you delete the cache folder and everything in it, what will the terminal ask you first?',
          options: ['Are you sure? (y/n)', 'Nothing. It deletes straight away', 'It asks where the recycle bin is'],
          correct: 1,
          proof: (s) => promptLine(s),
          explain: 'No question and no message, just the next prompt. The folder is gone for good, which is why you check what is inside first.',
        },
        hint: 'rm deletes a folder too, with the option for recursive. Run ls on the same folder first, to see everything that would go.',
        answer: 'rm -r cache',
        why: 'The -r option makes rm delete a folder and everything inside it.',
        check: (s) => gone(s.fs, 'cache'),
      },
      {
        id: 'check',
        label: 'Look around to check the important files are still here',
        hint: 'You learned this in World 2.',
        answer: 'ls',
        why: 'ls lists the folder you are in, so you can see which files are left.',
        recall: true,
        check: (_s, last) => ran(last, 'ls'),
      },
    ],
  },
}
