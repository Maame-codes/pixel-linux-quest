import { promptLine } from '../checks'
import { dir, file } from '../../shell'
import type { Level } from '../types'

const seedFs = dir({
  home: dir({
    pip: dir({
      'readme.txt': file('Explore the cave, then visit the lake.'),
      cave: dir({
        tunnel: dir({ 'crystal.txt': file('a glowing crystal') }),
      }),
      lake: dir({ 'boat.txt': file('a little wooden boat') }),
    }),
  }),
})

export const movingAround: Level = {
  id: 'w2-l2-moving-around',
  world: 2,
  level: 2,
  title: 'Moving Around',
  blurb: 'Walk the directory tree with cd and ..',
  xp: 50,
  lessonPages: [
    '**Directories** nest inside each other like a tree. To walk into one, use `cd NAME` ("change directory"). Use `ls` first if you want to see what is around you.',
    'To step **back up** one level, use `cd ..`. Two dots mean "the directory above this one". You can chain them: `cd ../..` goes up twice.',
    'You can also combine steps. From deep in the tree, `cd ../../lake` goes up two levels and then down into `lake`. Give it a try in the quest!',
    'A trick to save typing: type the start of a name and press **Tab**. If only one name fits, the terminal finishes it for you, so `cd ca` becomes `cd cave/`. If several names fit, keep pressing Tab and the terminal lists them all. No Tab key on your phone? Use the TAB button.',
  ],
  recap: [
    '`cd NAME` walks into a directory, and `cd ..` goes up one level.',
    'You can chain steps in one path: `cd ../../lake` goes up twice, then into `lake`.',
    'Press **Tab** to finish a name you have started typing.',
  ],
  sources: [
    { title: 'cd in Bourne shell builtins, Bash manual, gnu.org', url: 'https://www.gnu.org/software/bash/manual/html_node/Bourne-Shell-Builtins.html' },
    { title: 'Commands for completion (the Tab key), Bash manual, gnu.org', url: 'https://www.gnu.org/software/bash/manual/html_node/Commands-For-Completion.html' },
  ],
  test: {
    kind: 'challenge',
    seedFs,
    startDir: '/home/pip',
    commands: ['cd', 'ls', 'pwd'],
    objectives: [
      {
        id: 'cave',
        label: 'Walk into the cave',
        predict: {
          prompt: 'cd prints nothing when it works. So what do you think will change on screen?',
          options: ['Nothing at all', 'A list of what is in the cave will appear', 'The prompt: it will show the cave'],
          correct: 2,
          proof: (s) => promptLine(s),
          explain: 'The prompt always shows the folder you are in. ~ is your home, so ~/cave is the cave inside it.',
        },
        hint: 'Type cd cave to enter the cave.',
        answer: 'cd cave',
        why: 'cave is inside the folder you are in, so its name alone is enough for cd.',
        check: (s) => s.cwd === '/home/pip/cave',
      },
      {
        id: 'tunnel',
        label: 'Go deeper into the tunnel',
        hint: 'From the cave, cd tunnel takes you deeper.',
        answer: 'cd tunnel',
        why: 'You are in cave now and tunnel is inside it, so the name alone works again.',
        check: (s) => s.cwd === '/home/pip/cave/tunnel',
      },
      {
        id: 'lake',
        label: 'Find your way to the lake',
        hint: 'The lake sits next to the cave. From the tunnel, go up twice then into lake: cd ../../lake.',
        answer: 'cd ../../lake',
        why: 'Each .. goes up one folder: the first leaves tunnel, the second leaves cave, and lake is right there.',
        check: (s) => s.cwd === '/home/pip/lake',
      },
    ],
  },
}
