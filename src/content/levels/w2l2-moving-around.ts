import { pagesOf } from '../../game/taskSteps'
import type { CommandResult, ShellState } from '../../shell'
import { dir, file } from '../../shell'
import { namedPath, promptLine, ran, wordsOf } from '../checks'
import type { Ask, ChallengeTest, LessonTask, Level, Objective } from '../types'

// Moving Around, built to the Lesson standard (CLAUDE.md): five tasks and a
// final challenge with no hints. No comic has been supplied for this level,
// so it has no knowledge break.
//
// Tasks 1 to 3 are in the caves of this world. Tasks 4 and 5 and the final
// challenge are on project folders someone else set up, which is where the
// learner will use cd for real. Paths are relative throughout: absolute
// paths and ~ belong to the next level, Finding Your Way.

const HOME = '/home/pip'

/** The caves: three levels down on one side, a lake with an island on the other. */
const caves = () =>
  dir({
    home: dir({
      pip: dir({
        'readme.txt': file('Explore the cave, then visit the lake.'),
        cave: dir({
          'map.txt': file('The vault is at the end of the tunnel.'),
          tunnel: dir({
            'crystal.txt': file('a glowing crystal'),
            vault: dir({
              'gold.txt': file('a small pile of gold'),
              'lamp.txt': file('an old oil lamp'),
              'rope.txt': file('ten metres of rope'),
            }),
          }),
          pool: dir({ 'fish.txt': file('a pale cave fish') }),
        }),
        lake: dir({
          'boat.txt': file('a little wooden boat'),
          island: dir({ 'hut.txt': file('a hut with a red door') }),
        }),
      }),
    }),
  })

const CAVE = `${HOME}/cave`
const TUNNEL = `${CAVE}/tunnel`
const VAULT = `${TUNNEL}/vault`
const POOL = `${CAVE}/pool`
const ISLAND = `${HOME}/lake/island`

/** A website's project folder on a server, as a colleague left it. */
const website = () =>
  dir({
    home: dir({
      pip: dir({
        'notes.txt': file('The website is in projects.'),
        projects: dir({
          website: dir({
            'README.md': file('The pages of the site are in src. Logs are in logs. Do not change anything in backups.'),
            src: dir({
              'index.html': file('<h1>Welcome</h1>'),
              css: dir({ 'style.css': file('h1 { color: navy; }') }),
            }),
            logs: dir({
              'access.log': file('GET /index.html 200'),
              'deploy.log': file('deploy finished'),
              'error.log': file('File not found: /old-page.html'),
            }),
            backups: dir({ monday: dir({}), tuesday: dir({}) }),
          }),
        }),
      }),
    }),
  })

const SITE = `${HOME}/projects/website`
const SITE_CSS = `${SITE}/src/css`
const SITE_LOGS = `${SITE}/logs`

/** The final challenge: a shop's project folder the learner has never seen. */
const shop = () =>
  dir({
    home: dir({
      pip: dir({
        'notes.txt': file('The shop is in work.'),
        work: dir({
          shop: dir({
            'README.md': file('Shop site. Settings are in config. Each release has its own folder in releases. The highest number is the newest.'),
            config: dir({ 'app.conf': file('port=8080'), 'db.conf': file('host=db-02') }),
            releases: dir({
              v1: dir({ 'CHANGES.txt': file('v1: first release') }),
              v2: dir({ 'CHANGES.txt': file('v2: added the basket') }),
              v3: dir({ 'CHANGES.txt': file('v3: fixed the checkout button') }),
            }),
            logs: dir({ 'deploy.log': file('v3 deployed') }),
          }),
          Archive: dir({ 'old-shop': dir({}) }),
        }),
      }),
    }),
  })

const SHOP = `${HOME}/work/shop`
const SHOP_V3 = `${SHOP}/releases/v3`
const SHOP_CONFIG = `${SHOP}/config`
const SHOP_LOGS = `${SHOP}/logs`

const COMMANDS = ['cat', 'cd', 'ls', 'pwd']
const SERVER = 'web-01'

const at = (path: string) => (shell: ShellState) => shell.cwd === path
/** `cd -`, and it landed in this folder. */
const backTo = (path: string) => (shell: ShellState, last: CommandResult) =>
  ran(last, 'cd') && wordsOf(last)[1] === '-' && shell.cwd === path
/** cd failed with this message. */
const cdFailed = (message: string) => (_shell: ShellState, last: CommandResult) =>
  wordsOf(last)[0] === 'cd' && last.code !== 0 && last.stderr.includes(message)

/** A step answered by picking an option, once the answer is on screen. */
function asks(id: string, label: string, hint: string, answer: string, ask: Ask): Objective {
  return { id, label, hint, answer, ask, check: () => false }
}

function practice(seedFs: ChallengeTest['seedFs'], startDir: string, objectives: Objective[], host?: string): ChallengeTest {
  return { kind: 'challenge', seedFs, startDir, commands: COMMANDS, teaches: [], host, objectives }
}

const tasks: LessonTask[] = [
  {
    title: 'Walk into a folder',
    pages: [
      'Files live in **directories**, also called folders. A directory can hold more directories, and those can hold more. Drawn out, it looks like a tree.\n\nIn a terminal you always stand in exactly one directory. The prompt shows which one, just before the dollar sign. A `~` there means your home directory, the place where your own files live.',
      'To move, use `cd NAME`. It means "change directory".\n\n`cd cave` walks into the directory called `cave`. When it works, cd prints nothing at all. Look at the prompt instead: it now ends in `~/cave`.\n\nOn a real server this is the first thing you do. Before you can read a log or fix a setting, you walk to the folder it lives in.',
      'Get into one habit now: **look, move, check**.\n\n- `ls` shows what is in the directory you are in.\n- `cd NAME` moves into one of the directories that ls showed.\n- `pwd` prints where you are, if you ever lose track.\n\nA name works with cd only if it is right here, in the directory you are standing in.',
    ],
    practice: practice(caves(), HOME, [
      {
        id: 't1-look',
        label: 'Look around before you move: ls',
        hint: 'Type ls and press Enter.',
        answer: 'ls',
        why: 'ls lists what is in the folder you are in, so you know which names cd can use.',
        check: (_shell, last) => ran(last, 'ls'),
      },
      {
        id: 't1-cave',
        label: 'Walk into the cave: cd cave',
        predict: {
          prompt: 'cd prints nothing when it works. So what do you think will change on screen?',
          options: ['Nothing at all', 'A list of what is in the cave will appear', 'The prompt: it will show the cave'],
          correct: 2,
          proof: (s) => promptLine(s),
          explain: 'The prompt always shows the folder you are in. ~ is your home, so ~/cave is the cave inside it.',
        },
        hint: 'Type cd, a space, then cave.',
        answer: 'cd cave',
        why: 'cave is inside the folder you are in, so its name alone is enough for cd.',
        check: at(CAVE),
      },
      asks('t1-in-cave', 'Answer: which file is in the cave?', 'You are in a new folder. Look around again, the same way as before.', 'ls', {
        question: 'Which file is lying in the cave?',
        options: ['boat.txt', 'map.txt', 'crystal.txt', 'readme.txt'],
        correct: 1,
        nudge: 'List what is in the folder you are standing in now.',
        right: 'ls printed map.txt, next to the folders pool and tunnel. Same command, new folder, different answer.',
      }),
      {
        id: 't1-tunnel',
        label: 'Go deeper: cd tunnel',
        hint: 'From the cave, cd tunnel takes you deeper.',
        answer: 'cd tunnel',
        why: 'You are in cave now and tunnel is inside it, so the name alone works again.',
        check: at(TUNNEL),
      },
      asks('t1-count', 'Answer: how many things are in the tunnel?', 'Look, then count.', 'ls', {
        question: 'How many things are in the tunnel?',
        options: ['1', '2', '3', '4'],
        correct: 1,
        nudge: 'Count the names that ls prints here.',
        right: 'Two: crystal.txt, a file, and vault, a folder that goes deeper still.',
      }),
    ]),
  },
  {
    title: 'Back up with two dots',
    pages: [
      'Every directory sits inside another one: its **parent**. The parent of `tunnel` is `cave`.\n\nLinux gives the parent a short name: `..`, two dots. It always means "the directory above this one", wherever you are.\n\nSo `cd ..` takes you up one level. Mind the space between cd and the dots. Without it, the shell looks for a command with that whole name and finds none.',
      'When you are lost, `pwd` tells you where you are. It prints the whole way down from the top of the system:\n\n`/home/pip/cave/tunnel`\n\nRead it from left to right. Each slash is one step down. The last name is the directory you are in, and the name before it is its parent, the place `cd ..` leads to.',
      'Two directories in the same parent are neighbours. `tunnel` and `pool` are both in `cave`.\n\nThere is no door between neighbours. To get from one to the other you go up to the parent, then down again.\n\nA project on a server works the same way: the folder with its code and the folder with its logs sit side by side, and you move between them all day.',
    ],
    practice: practice(caves(), VAULT, [
      {
        id: 't2-where',
        label: 'You wake up somewhere deep in the caves. Find out where: pwd',
        hint: 'Type pwd and press Enter.',
        answer: 'pwd',
        why: 'pwd prints the full path of the folder you are in, from the top of the system down to here.',
        check: (_shell, last) => ran(last, 'pwd'),
      },
      {
        id: 't2-up',
        label: 'Climb up one level: cd ..',
        hint: 'cd, a space, then two dots.',
        answer: 'cd ..',
        why: 'The two dots mean the parent of the folder you are in, and the parent of vault is tunnel.',
        check: at(TUNNEL),
      },
      {
        id: 't2-up-again',
        label: 'Climb up once more, into the cave',
        hint: 'The same command again. It always goes up one level from where you are.',
        answer: 'cd ..',
        why: 'The two dots always mean the parent of where you are now, and the parent of tunnel is cave.',
        check: at(CAVE),
      },
      asks('t2-neighbour', 'Answer: which other folder is in the cave?', 'Look around in the cave.', 'ls', {
        question: 'You came up out of tunnel. Which other folder is in the cave?',
        options: ['lake', 'vault', 'pool', 'island'],
        correct: 2,
        nudge: 'List the cave. One of the two folders is the one you came from.',
        right: 'ls shows two folders here, pool and tunnel. They are neighbours: both sit in cave.',
      }),
      {
        id: 't2-down',
        label: 'Go down into that other folder',
        hint: 'cd and the name of the folder you just found.',
        answer: 'cd pool',
        why: 'pool is in the folder you are in, so its name is enough.',
        check: at(POOL),
      },
      asks('t2-fish', 'Answer: what is in the pool?', 'Look around once more.', 'ls', {
        question: 'What is in the pool?',
        options: ['fish.txt', 'frog.txt', 'boat.txt', 'Nothing'],
        correct: 0,
        nudge: 'One short command lists the folder you are in.',
        right: 'fish.txt. You went up out of tunnel and down into pool: up, then down, is the way to a neighbour.',
      }),
    ]),
  },
  {
    title: 'Several steps in one path',
    pages: [
      'So far, one cd moved one step. A **path** lets you take several.\n\nA path is a list of names with a slash between them, in walking order:\n\n`cd cave/tunnel`\n\nThat walks into `cave`, then into `tunnel`, in one command. Every name must be inside the one before it.',
      'The two dots can be a step in a path too.\n\n- `cd ../..` goes up twice.\n- `cd ../pool` goes up once, then down into `pool`. That is the trip to a neighbour, in one command.\n\nRead a path one step at a time, from left to right, and you always know where it ends.',
      'These paths start from where you stand, so they are called **relative paths**. The same path leads somewhere else if you start somewhere else.\n\nA path is not only for cd. `ls cave/tunnel` lists a directory without walking into it. That is handy for a quick look: you stay where you are.',
    ],
    practice: practice(caves(), HOME, [
      {
        id: 't3-deep',
        label: 'Walk into the vault in one command. It is inside tunnel, which is inside cave',
        hint: 'Write the three names in walking order, with a slash between them: cd cave/tunnel/vault',
        answer: 'cd cave/tunnel/vault',
        why: 'A path is read from left to right: into cave, then tunnel, then vault.',
        check: at(VAULT),
      },
      asks('t3-vault', 'Answer: how many files are in the vault?', 'Look, then count.', 'ls', {
        question: 'How many files are in the vault?',
        options: ['1', '2', '3', '4'],
        correct: 2,
        nudge: 'List the vault and count the names.',
        right: 'Three: gold.txt, lamp.txt and rope.txt.',
      }),
      {
        id: 't3-look',
        label: 'Look into the pool without leaving the vault: ls ../../pool',
        hint: 'ls takes a path too. From the vault, the pool is up two levels, then down: ls ../../pool',
        answer: 'ls ../../pool',
        why: 'The first .. is tunnel, the second is cave and pool is in cave, so ls lists it while you stay in the vault.',
        check: (shell, last) => ran(last, 'ls') && namedPath(last, shell, POOL) && shell.cwd === VAULT,
      },
      {
        id: 't3-island',
        label: 'Now go to the island in one command. It is in lake, and lake is in your home, next to cave',
        hint: 'Count the levels up to your home: out of vault, tunnel and cave. Three times .. and then lake/island.',
        answer: 'cd ../../../lake/island',
        why: 'Three .. steps climb out of vault, tunnel and cave to your home, and lake/island walks down from there.',
        check: at(ISLAND),
      },
      asks('t3-hut', 'Answer: which file is on the island?', 'You have arrived. Look around.', 'ls', {
        question: 'Which file is on the island?',
        options: ['boat.txt', 'hut.txt', 'map.txt', 'tent.txt'],
        correct: 1,
        nudge: 'List the folder you landed in.',
        right: 'hut.txt. One command took you up three levels and down two.',
      }),
    ]),
  },
  {
    title: 'When cd says no',
    pages: [
      'Everybody gets this error, usually on day one:\n\n`bash: cd: Cave: No such file or directory`\n\nLinux tells capital and small letters apart. `cave` and `Cave` are two different names, and only one of them exists.\n\nRead an error from the end. The last part says what went wrong. The part before it is the name Linux could not find.',
      'The same error has a second cause: the name is right, but you are in the wrong place.\n\nFrom your home, `cd tunnel` fails, because `tunnel` is inside `cave`, not here.\n\nThe fix is the habit from before. Run `pwd` to see where you are and `ls` to see what is here. Then walk there, or give the path: `cd cave/tunnel`.',
      'One more:\n\n`bash: cd: readme.txt: Not a directory`\n\nYou can only walk into a directory. A file is not a place. To read a file, use `cat` and its name: `cat readme.txt` prints what is in it.\n\nAn error from cd never breaks anything. You simply stay where you were.',
    ],
    practice: practice(
      website(),
      HOME,
      [
        {
          id: 't4-capital',
          label: 'You are on a server a colleague set up. Make a mistake on purpose: type the folder with a capital P. cd Projects',
          hint: 'Type it exactly like that, capital P and all. Then read the error.',
          answer: 'cd Projects',
          why: 'The folder is called projects, and to Linux a capital P makes Projects a different name that nothing here has.',
          mistake: true,
          check: cdFailed('No such file or directory'),
        },
        {
          id: 't4-in',
          label: 'Now go into the website folder, which is inside projects, in one command',
          hint: 'Small letters this time, and a slash between the two names: cd projects/website',
          answer: 'cd projects/website',
          why: 'projects is here and website is inside it, so the path projects/website walks both steps.',
          check: at(SITE),
        },
        {
          id: 't4-file',
          label: 'Another mistake on purpose. Try to walk into a file: cd README.md',
          hint: 'Type cd README.md. The capital letters are part of the name.',
          answer: 'cd README.md',
          why: 'README.md is a file, and cd only goes into directories, so bash says: Not a directory.',
          mistake: true,
          check: cdFailed('Not a directory'),
        },
        asks('t4-readme', 'Answer: what does the README tell you to leave alone?', 'A file is read, not entered. Use cat and the file name.', 'cat README.md', {
          question: 'Read README.md. Which folder does it tell you not to change?',
          options: ['src', 'logs', 'backups', 'projects'],
          correct: 2,
          nudge: 'Print the file with cat and read its last sentence.',
          right: 'The README ends with: Do not change anything in backups. On a system someone else set up, read the README first.',
        }),
        {
          id: 't4-logs',
          label: 'Go into the logs folder',
          hint: 'It is in the folder you are in: cd logs',
          answer: 'cd logs',
          why: 'logs is in the website folder, where you are, so its name is enough.',
          check: at(SITE_LOGS),
        },
        asks('t4-count', 'Answer: how many log files are there?', 'Look, then count.', 'ls', {
          question: 'How many log files are in logs?',
          options: ['2', '3', '4', '5'],
          correct: 1,
          nudge: 'List the folder and count the names.',
          right: 'Three: access.log, deploy.log and error.log.',
        }),
      ],
      SERVER,
    ),
  },
  {
    title: 'Move faster: Tab and cd -',
    pages: [
      'A trick to save typing: type the start of a name and press **Tab**. If only one name fits, the terminal finishes it for you, so `cd ca` becomes `cd cave/`.\n\nIf several names fit, press Tab again and the terminal lists them all.\n\nTab also saves you from typos. A name that Tab finished is spelled right, capital letters included. No Tab key on your phone? Use the TAB button.',
      'Often you work in two places at once: you read a log, check a setting somewhere else, then go back to the log.\n\n`cd -` is made for that. It takes you back to the directory you were in before the last cd. Run it again and you are back where you started.\n\nUnlike every other cd, it prints something: where you landed.',
      'You now have everything you need to walk around a system you have never seen:\n\n- `ls` and `pwd` to look and check\n- `cd` with a name, a path, or `..`\n- Tab and `cd -` to move fast\n\nEvery job on a server starts this way, by getting to the right folder. The next level shows paths that work from anywhere.',
    ],
    practice: practice(
      website(),
      SITE,
      [
        {
          id: 't5-css',
          label: 'You are in the website folder. Go to css, which is inside src, in one command. Try Tab: type cd s, press Tab, then c and Tab again',
          hint: 'The path is src/css. Tab finishes each name once you have typed its first letter.',
          answer: 'cd src/css',
          why: 'src is here and css is inside it, and Tab can finish both names because only one name fits each time.',
          check: at(SITE_CSS),
        },
        asks('t5-style', 'Answer: which file is in css?', 'Look around.', 'ls', {
          question: 'Which file is in css?',
          options: ['site.css', 'style.css', 'main.css', 'theme.css'],
          correct: 1,
          nudge: 'List the folder you are in.',
          right: 'style.css, the file that sets how the site looks.',
        }),
        {
          id: 't5-logs',
          label: 'The site shows an error. Go to the logs folder in one command',
          hint: 'Up two levels to the website folder, then down into logs: cd ../../logs',
          answer: 'cd ../../logs',
          why: 'The first .. is src, the second is the website folder, and logs is in it.',
          check: at(SITE_LOGS),
        },
        {
          id: 't5-back',
          label: 'You want to see the css file again. Jump straight back: cd -',
          hint: 'Type cd, a space, then a minus sign.',
          answer: 'cd -',
          why: 'With a minus sign, cd goes back to the folder you were in before the last cd, which is css.',
          check: backTo(SITE_CSS),
        },
        asks('t5-printed', 'Answer: what did cd - print?', 'Read the line under cd - in the terminal. pwd prints the same thing.', 'pwd', {
          question: 'cd - printed one line when it took you back. What was it?',
          options: ['css', 'src/css', '/home/pip/projects/website/src/css', 'It printed nothing, like every other cd'],
          correct: 2,
          nudge: 'Look at the line right under the command, or ask where you are now.',
          right: 'cd - prints the full path of the folder it takes you to, from the top of the system, so you always know where you landed.',
        }),
        {
          id: 't5-again',
          label: 'Jump back to the logs the same way',
          hint: 'The same command once more: cd -',
          answer: 'cd -',
          why: 'With a minus sign, cd swaps between the last two folders you were in, and from css that is logs again.',
          check: backTo(SITE_LOGS),
        },
      ],
      SERVER,
    ),
  },
]

export const movingAround: Level = {
  id: 'w2-l2-moving-around',
  world: 2,
  level: 2,
  title: 'Moving Around',
  blurb: 'Walk the directory tree with cd, paths and ..',
  xp: 50,
  tasks,
  lessonPages: pagesOf(tasks),
  recap: [
    '`cd NAME` walks into a directory and `cd ..` goes up to its parent. Look with `ls`, check with `pwd`.',
    'A path takes several steps in one command: `cd cave/tunnel` goes down twice, `cd ../pool` goes up, then down.',
    'cd fails with "No such file or directory" for a wrong capital letter or a name that is not here, and "Not a directory" for a file.',
    'Press **Tab** to finish a name, and use `cd -` to jump back to the directory you were in before.',
  ],
  sources: [
    { title: 'cd in Bourne shell builtins, Bash manual, gnu.org', url: 'https://www.gnu.org/software/bash/manual/html_node/Bourne-Shell-Builtins.html' },
    { title: 'Commands for completion (the Tab key), Bash manual, gnu.org', url: 'https://www.gnu.org/software/bash/manual/html_node/Commands-For-Completion.html' },
  ],
  test: {
    kind: 'challenge',
    seedFs: shop(),
    startDir: HOME,
    commands: COMMANDS,
    host: 'build-03',
    noHints: true,
    objectives: [
      {
        id: 'final-shop',
        label: 'A new server, and a project you have never seen. Go into the shop folder, which is inside work, in one command',
        hint: '',
        answer: 'cd work/shop',
        why: 'work is in your home and shop is inside it, so the path work/shop walks both steps.',
        check: at(SHOP),
      },
      asks('final-readme', 'Answer: where are the settings?', '', 'cat README.md', {
        question: 'Read the README. Which folder holds the settings?',
        options: ['settings', 'config', 'conf', 'etc'],
        correct: 1,
        nudge: '',
        right: 'The README says: Settings are in config.',
      }),
      {
        id: 'final-release',
        label: 'Go to the newest release, in one command',
        hint: '',
        answer: 'cd releases/v3',
        why: 'The README says the highest number is the newest, and ls releases shows v1, v2 and v3.',
        check: at(SHOP_V3),
      },
      asks('final-changes', 'Answer: what changed in the newest release?', '', 'cat CHANGES.txt', {
        question: 'What changed in the newest release?',
        options: ['It was the first release', 'The basket was added', 'The checkout button was fixed', 'The search was removed'],
        correct: 2,
        nudge: '',
        right: 'CHANGES.txt in v3 says: fixed the checkout button.',
      }),
      {
        id: 'final-config',
        label: 'Go from here to the folder with the settings, in one command',
        hint: '',
        answer: 'cd ../../config',
        why: 'Two .. steps climb out of v3 and releases to the shop folder, and config is in it.',
        check: at(SHOP_CONFIG),
      },
      asks('final-port', 'Answer: which port does the shop use?', '', 'cat app.conf', {
        question: 'Which port does the shop listen on?',
        options: ['80', '443', '3000', '8080'],
        correct: 3,
        nudge: '',
        right: 'app.conf holds one line: port=8080.',
      }),
      {
        id: 'final-back',
        label: 'Jump back to the release folder you were in, with the shortest command for it',
        hint: '',
        answer: 'cd -',
        why: 'With a minus sign, cd goes back to the folder you were in before the last cd, and prints where that is.',
        check: backTo(SHOP_V3),
      },
      {
        id: 'final-logs',
        label: 'Finish in the logs folder of the shop, in one command',
        hint: '',
        answer: 'cd ../../logs',
        why: 'Up out of v3 and releases, then down into logs, which sits next to releases.',
        check: at(SHOP_LOGS),
      },
    ],
  },
}
