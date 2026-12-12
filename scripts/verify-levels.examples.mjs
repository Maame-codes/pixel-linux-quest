// What scripts/verify-levels.mjs runs for the lesson pages of each level.
//
// A level's quest (the answers of its objectives, or the commands of its spot
// the mistake cases) is read from the level itself. This file adds what the
// lesson pages and the recap show: for every level,
//
// - `sessions`: command lines run in real bash AND in the site's shell engine,
//   and compared. `seed` is the starting filesystem ('level' = the level's own);
// - `real`: things only a real terminal can show (a key press, `less`), run in
//   real bash, with what the engine does next to them;
// - `spans`: every piece of `code` in the lesson pages and the recap, and how
//   it was checked:
//     run:    this very line was run and compared
//     usage:  a form with a placeholder (cp SOURCE DEST); this line is the real one that was run
//     part:   a name, path, option or sign that is part of this line, which was run
//     output: text that this line printed, on real Linux and in the engine
//     real:   checked by this `real` check
//
// A level can only carry a `lastChecked` date when every span is listed here
// and everything it points at matched. Add to this file when a lesson changes.

/** When the example files were last changed: 20 November 2026, 09:14 UTC, as in the Permissions lesson. */
const NOV_20 = Date.UTC(2026, 10, 20, 9, 14)

/**
 * @param {{ dir: Function, file: Function }} fs the engine's helpers for writing a seed filesystem
 */
export function lessonChecks({ dir, file }) {
  const home = (children) => dir({ home: dir({ pip: dir(children) }) })

  return {
    'w2-l1-first-commands': {
      sessions: [
        {
          name: 'at the mouth of the caves',
          // The home folder of tasks 1 to 4.
          seed: home({
            '.notes.txt': file('Hidden names start with a dot.'),
            'island-map.txt': file('The treasure is under the third stalagmite.'),
            'welcome.txt': file('Welcome to the Command Caves!'),
            gear: dir({
              '.matches.txt': file('dry matches, kept out of sight'),
              'rope.txt': file('ten metres of rope'),
              'torch.txt': file('a trusty torch'),
            }),
          }),
          startDir: '/home/pip',
          lines: ['cat welcome.txt'],
        },
        {
          name: 'two options, one dash each',
          seed: home({
            gear: dir({
              '.matches.txt': file('dry matches, kept out of sight'),
              'rope.txt': file('ten metres of rope'),
              'torch.txt': file('a trusty torch'),
            }),
          }),
          // In gear, so that the line for .. is /home/pip, a folder the seed made.
          startDir: '/home/pip/gear',
          lines: ['ls -la', 'ls -l -a'],
        },
      ],
      spans: {
        whoami: { run: 'whoami' },
        pwd: { run: 'pwd' },
        ls: { run: 'ls' },
        'ls gear': { run: 'ls gear' },
        cat: { part: 'cat welcome.txt' },
        'cat welcome.txt': { run: 'cat welcome.txt' },
        echo: { part: 'echo hello caves' },
        'echo hello caves': { run: 'echo hello caves' },
        'ls -l': { run: 'ls -l' },
        '-l': { part: 'ls -l' },
        'ls -a': { run: 'ls -a' },
        'ls -la': { run: 'ls -la' },
        'ls -l -a': { run: 'ls -l -a' },
        'ls -la gear': { run: 'ls -la gear' },
        'ls -l gear': { run: 'ls -l gear' },
        LS: { run: 'LS' },
        'ls-l': { run: 'ls-l' },
      },
    },

    'w2-l2-moving-around': {
      sessions: [
        {
          name: 'lesson',
          // The caves of tasks 1 to 3, as far as the lesson pages name them.
          seed: home({
            'readme.txt': file('Explore the cave, then visit the lake.'),
            cave: dir({ tunnel: dir({ 'crystal.txt': file('a glowing crystal') }), pool: dir({ 'fish.txt': file('a pale cave fish') }) }),
          }),
          startDir: '/home/pip',
          lines: [
            'ls',
            'pwd',
            'cd Cave',
            'cd tunnel',
            'cd readme.txt',
            'cat readme.txt',
            'cd cave',
            'cd tunnel',
            'pwd',
            'cd ..',
            'cd tunnel',
            'cd ../pool',
            'cd ../..',
            'cd cave/tunnel',
            'cd -',
            'ls cave/tunnel',
            'cd ~/cave',
            'cd ~',
          ],
        },
      ],
      real: [
        {
          name: 'tab-one',
          what: 'Typing "cd ca" and pressing Tab finishes the name: Enter then moves into cave.',
          seed: home({ cave: dir({ tunnel: dir() }), lake: dir() }),
          startDir: '/home/pip',
          readline: true,
          feed: [{ send: 'cd ca\t' }, { send: '\n' }],
          // The line editor may draw the prompt again, so look at the last one.
          expect: ({ prompts }) => prompts.length >= 2 && prompts.at(-1).code === 0 && prompts.at(-1).cwd === '~/cave',
          engine: ({ complete, state, commands }) => complete('cd ca', state, commands).insert === 've/',
        },
        {
          name: 'tab-many',
          what: 'With two names that fit (cabin and cave), pressing Tab twice lists them both.',
          seed: home({ cave: dir(), cabin: dir() }),
          startDir: '/home/pip',
          readline: true,
          feed: [{ send: 'cd ca\t\t' }, { send: 've\n' }],
          expect: ({ prompts, transcript }) =>
            prompts.length >= 2 &&
            prompts.at(-1).cwd === '~/cave' &&
            /cabin\/\s+cave\//.test(transcript),
          engine: ({ complete, state, commands }) =>
            complete('cd ca', state, commands).matches.join(' ') === 'cabin/ cave/',
        },
      ],
      spans: {
        '~': { part: 'cd ~' },
        cd: { part: 'cd cave' },
        'cd NAME': { usage: 'cd cave' },
        'cd cave': { run: 'cd cave' },
        cave: { part: 'cd cave' },
        '~/cave': { part: 'cd ~/cave' },
        ls: { run: 'ls' },
        pwd: { run: 'pwd' },
        tunnel: { part: 'cd tunnel' },
        '..': { part: 'cd ..' },
        'cd ..': { run: 'cd ..' },
        '/home/pip/cave/tunnel': { output: 'pwd' },
        pool: { part: 'cd ../pool' },
        'cd cave/tunnel': { run: 'cd cave/tunnel' },
        'cd ../..': { run: 'cd ../..' },
        'cd ../pool': { run: 'cd ../pool' },
        'ls cave/tunnel': { run: 'ls cave/tunnel' },
        'bash: cd: Cave: No such file or directory': { output: 'cd Cave' },
        Cave: { part: 'cd Cave' },
        'cd tunnel': { run: 'cd tunnel' },
        'bash: cd: readme.txt: Not a directory': { output: 'cd readme.txt' },
        cat: { part: 'cat readme.txt' },
        'cat readme.txt': { run: 'cat readme.txt' },
        'cd ca': { real: 'tab-one' },
        'cd cave/': { real: 'tab-one' },
        'cd -': { run: 'cd -' },
      },
    },

    'w2-l3-finding-your-way': {
      sessions: [
        {
          name: 'in the harbour',
          // The island's corner of the system, as in tasks 1 to 4.
          seed: dir({
            home: dir({ pip: dir({}) }),
            srv: dir({
              island: dir({
                harbour: dir({ 'boats.txt': file('three fishing boats'), 'nets.txt': file('nets, drying in the sun') }),
                lighthouse: dir({ 'key.txt': file('a heavy iron key'), 'lamp.txt': file('the great lamp') }),
              }),
            }),
          }),
          startDir: '/srv/island/harbour',
          lines: ['ls', 'ls .', 'ls ../lighthouse', 'ls /srv/island/lighthouse'],
        },
        {
          name: 'the tilde',
          // What the shell does with ~ before a command runs, and the errors that name the full path.
          seed: dir({
            home: dir({ pip: dir({ 'notes.txt': file('a note'), cave: dir({ 'crystal.txt': file('it glows') }) }) }),
            srv: dir({ island: dir({ harbour: dir({}) }) }),
          }),
          startDir: '/srv/island/harbour',
          lines: ['echo ~', 'echo ~/cave', "echo '~'", 'echo "~"', 'echo a~', 'cat ~/nope.txt', 'ls ~/nope', 'cd ~/nope', 'ls ~/cave', 'cd ~/cave', 'pwd', 'cd', 'pwd'],
        },
      ],
      spans: {
        '/': { part: 'cd /' },
        '/srv/island': { part: 'ls /srv/island' },
        'ls /srv/island': { run: 'ls /srv/island' },
        pwd: { run: 'pwd' },
        cd: { run: 'cd' },
        'cd srv/island': { run: 'cd srv/island' },
        'ls harbour': { run: 'ls harbour' },
        'ls /harbour': { run: 'ls /harbour' },
        '~': { part: 'echo ~' },
        '~/cave': { part: 'ls ~/cave' },
        '../lighthouse': { part: 'ls ../lighthouse' },
        '/srv/island/lighthouse': { part: 'ls /srv/island/lighthouse' },
        '.': { part: 'ls .' },
        'ls .': { run: 'ls .' },
        ls: { run: 'ls' },
        '/etc': { part: 'cat /etc/shop/shop.conf' },
        '/var/log': { part: 'cat /var/log/shop/shop.log' },
        '/srv': { part: 'ls /srv/island' },
        cat: { part: 'cat ticket.txt' },
      },
    },

    'w2-l4-dig-a-folder': {
      sessions: [
        {
          name: 'in the caves',
          // Pip's home as in tasks 1 to 3 and 5.
          seed: home({ 'notes.txt': file('Find the treasure. Bring snacks.'), snacks: dir({ 'fish.txt': file('three small fish') }) }),
          startDir: '/home/pip',
          lines: ['mkdir treasure', 'touch map.txt', 'ls', 'mkdir notes.txt', 'mkdir', 'touch', 'mkdir -p snacks', 'touch snacks/a/b.txt'],
        },
        {
          name: 'names with a space, as ls and dir print them',
          seed: home({
            'notes.txt': file('a note'),
            camp: dir({}),
            plain: dir({ 'a.txt': file('a'), 'b.txt': file('b') }),
            'trip plan': dir({ 'day one.txt': file('walk'), 'map.txt': file('map') }),
          }),
          startDir: '/home/pip',
          lines: ['ls', 'ls -l', 'ls -1', "ls plain 'trip plan'", 'ls "trip plan"', "cd 'trip plan'", 'pwd', 'cd ..', 'cd trip plan', 'mkdir old\\ drafts', 'ls'],
        },
      ],
      spans: {
        mkdir: { part: 'mkdir treasure' },
        'mkdir treasure': { run: 'mkdir treasure' },
        ls: { run: 'ls' },
        touch: { part: 'touch map.txt' },
        'touch map.txt': { run: 'touch map.txt' },
        'touch treasure/map.txt': { run: 'touch treasure/map.txt' },
        'touch camp/list.txt': { run: 'touch camp/list.txt' },
        'mkdir shop/assets/img': { run: 'mkdir shop/assets/img' },
        '-p': { part: 'mkdir -p shop/assets/img' },
        'mkdir -p shop/assets/img': { run: 'mkdir -p shop/assets/img' },
        'mkdir -p': { part: 'mkdir -p shop/assets/img' },
        'mkdir ropes lamps': { run: 'mkdir ropes lamps' },
        'mkdir trip plan': { run: 'mkdir trip plan' },
        'mkdir "trip plan"': { run: 'mkdir "trip plan"' },
        'mkdir NAME': { usage: 'mkdir treasure' },
        'touch NAME': { usage: 'touch map.txt' },
      },
    },

    'w2-l5-getting-help': {
      // This level cannot be fully checked: the manual pages and --help texts
      // of the site are its own short ones, and the container has no manual
      // pages. The lines are still listed, so that the log shows both sides.
      sessions: [],
      spans: {
        man: { part: 'man ls' },
        'man ls': { run: 'man ls' },
        '--help': { part: 'touch --help' },
        'mkdir --help': { run: 'mkdir --help' },
        'mkdir [-p] NAME...': { output: 'mkdir --help' },
        cd: { part: 'cd --help' },
        type: { part: 'type cd' },
        'type ls': { run: 'type ls' },
        'type cd': { run: 'type cd' },
        'help cd': { run: 'help cd' },
        help: { part: 'help cd' },
        'help ls': { run: 'help ls' },
        history: { run: 'history' },
        'man -k': { part: 'man -k copy' },
        'man -k copy': { run: 'man -k copy' },
        apropos: { part: 'apropos remove' },
        'apropos copy': { run: 'apropos copy' },
        'man NAME': { usage: 'man ls' },
        'man -k WORD': { usage: 'man -k copy' },
        'apropos WORD': { usage: 'apropos remove' },
      },
    },

    'w3-l1-copy-and-move': {
      sessions: [
        {
          name: 'lesson',
          seed: home({
            'notes.txt': file('buy fish'),
            'old.txt': file('an old list'),
            'song.mp3': file('(a song)'),
            backup: dir(),
            music: dir(),
            photos: dir({ 'oak.jpg': file('(an oak)'), trips: dir({ 'sea.jpg': file('(the sea)') }) }),
          }),
          startDir: '/home/pip',
          lines: [
            'cp notes.txt notes.old',
            'ls',
            'cat notes.old',
            'cp notes.txt backup/',
            'ls backup',
            'cat backup/notes.txt',
            'cp -r photos photos-old',
            'ls photos-old',
            'ls photos-old/trips',
            'mv song.mp3 music/',
            'ls music',
            'mv old.txt new.txt',
            'ls',
            'cat new.txt',
            // mv moves directories too, no -r needed.
            'mv music tunes',
            'ls tunes',
            // -i asks first. The answer n keeps the file.
            'cp -i notes.txt new.txt',
            { answer: 'n' },
            'cat new.txt',
            'mv -i notes.old new.txt',
            { answer: 'n' },
            'cat new.txt',
            // Without -i an existing file is replaced without a question.
            'cp notes.txt new.txt',
            'cat new.txt',
            'mv notes.old tunes/song.mp3',
            'cat tunes/song.mp3',
          ],
        },
      ],
      spans: {
        'cp SOURCE DEST': { usage: 'cp notes.txt notes.old' },
        'cp notes.txt notes.old': { run: 'cp notes.txt notes.old' },
        'cp notes.txt backup/': { run: 'cp notes.txt backup/' },
        'backup/notes.txt': { part: 'cat backup/notes.txt' },
        '-r': { part: 'cp -r photos photos-old' },
        'cp -r photos photos-old': { run: 'cp -r photos photos-old' },
        'mv SOURCE DEST': { usage: 'mv old.txt new.txt' },
        'mv song.mp3 music/': { run: 'mv song.mp3 music/' },
        music: { part: 'mv song.mp3 music/' },
        'mv old.txt new.txt': { run: 'mv old.txt new.txt' },
        mv: { part: 'mv music tunes' },
        cp: { part: 'cp notes.txt new.txt' },
        '-i': { part: 'cp -i notes.txt new.txt' },
      },
    },

    'w3-l2-clean-up': {
      sessions: [
        {
          name: 'lesson',
          seed: 'level',
          startDir: '/home/pip',
          lines: [
            'ls',
            'ls downloads/*.tmp',
            'rm downloads/*.tmp',
            'ls downloads',
            // rmdir refuses a directory that is not empty.
            'rmdir cache',
            'rmdir old-stuff',
            'rm -r cache',
            'rm junk.tmp',
            'ls',
          ],
        },
      ],
      spans: {
        'rm FILE': { usage: 'rm junk.tmp' },
        'rmdir NAME': { usage: 'rmdir old-stuff' },
        'rm -r NAME': { usage: 'rm -r cache' },
        ls: { run: 'ls' },
        rm: { part: 'rm junk.tmp' },
        'ls downloads/*.tmp': { run: 'ls downloads/*.tmp' },
        downloads: { part: 'ls downloads' },
        '.tmp': { part: 'rm downloads/*.tmp' },
        '*': { part: 'rm downloads/*.tmp' },
        'rm downloads/*.tmp': { run: 'rm downloads/*.tmp' },
      },
    },

    'w3-l3-read-the-logs': {
      sessions: [
        {
          name: 'lesson',
          seed: 'level',
          startDir: '/var/log/web',
          lines: [
            'head server.log',
            'tail server.log',
            'head -n 3 server.log',
            'tail -n 3 server.log',
            'wc -l server.log',
            'cat /home/pip/todo.txt',
          ],
        },
      ],
      real: [
        {
          name: 'less',
          what: 'less FILE shows the start of a long file, and q quits it. Pip’s terminal has no less.',
          seed: 'level',
          startDir: '/var/log/web',
          packages: ['less'],
          feed: [{ send: 'less server.log\n', wait: 3 }, { send: 'q', wait: 2 }, { send: 'pwd\n' }],
          expect: ({ prompts, outputs, transcript }) =>
            prompts.length === 3 &&
            prompts[1].code === 0 &&
            transcript.includes('2026-11-20 09:00:05 INFO GET / 200') &&
            outputs[2] === '/var/log/web',
          engine: ({ run }) => {
            const r = run('less server.log')
            return r.code === 127 && r.stderr === 'bash: less: command not found'
          },
        },
      ],
      spans: {
        '/var/log': { part: 'cd /var/log/web' },
        cat: { part: 'cat /home/pip/todo.txt' },
        'head FILE': { usage: 'head server.log' },
        'tail FILE': { usage: 'tail server.log' },
        '-n': { part: 'head -n 3 server.log' },
        'head -n 3 FILE': { usage: 'head -n 3 server.log' },
        tail: { part: 'tail server.log' },
        'wc -l FILE': { usage: 'wc -l server.log' },
        'less FILE': { real: 'less' },
        head: { part: 'head server.log' },
        '-n 3': { part: 'head -n 3 server.log' },
      },
    },

    'w3-l4-find-it': {
      sessions: [
        {
          name: 'lesson',
          seed: home({
            'demo.mp3': file('(a demo)'),
            music: dir({
              'song.mp3': file('(a song)'),
              'tune.mp3': file('(a tune)'),
              'notes.txt': file('songs to learn'),
              rock: dir({ 'song.mp3': file('(a loud song)'), 'loud.mp3': file('(louder)') }),
              quiet: dir(),
            }),
          }),
          startDir: '/home/pip',
          lines: [
            'find music -name song.mp3',
            "find music -name '*.mp3'",
            // No quotes: the shell swaps *.mp3 for demo.mp3, the one match in this folder, so find looks for the wrong name.
            'find music -name *.mp3',
            'find music -type f',
            'find music -type d',
            'cd music',
            // With no folder name, find searches where you are, which it calls "."
            "find -name '*.txt'",
            'find . -type d',
          ],
        },
      ],
      spans: {
        find: { part: 'find music -name song.mp3' },
        'find music -name song.mp3': { run: 'find music -name song.mp3' },
        'song.mp3': { part: 'find music -name song.mp3' },
        music: { part: 'find music -name song.mp3' },
        '*': { part: "find music -name '*.mp3'" },
        "find music -name '*.mp3'": { run: "find music -name '*.mp3'" },
        '.mp3': { part: "find music -name '*.mp3'" },
        '*.mp3': { part: 'find music -name *.mp3' },
        '-type f': { part: 'find music -type f' },
        '-type d': { part: 'find music -type d' },
        '.': { output: "find -name '*.txt'" },
        'find FOLDER -name NAME': { usage: 'find music -name song.mp3' },
      },
    },

    'w3-l5-permissions': {
      sessions: [
        {
          name: 'lesson',
          seed: home({
            // 41 characters and the newline at the end: 42 bytes.
            'notes.txt': file('Pip, remember to water the ferns at nine.', { mtime: NOV_20 }),
            'plans.txt': file('secret plans', { mtime: NOV_20 }),
            'tool.sh': file('#!/bin/bash\necho tool', { mtime: NOV_20 }),
            'backup.sh': file('#!/bin/bash\necho backup', { mtime: NOV_20 }),
            stuff: dir({ 'thing.txt': file('a thing', { mtime: NOV_20 }) }, { mtime: NOV_20 }),
          }),
          startDir: '/home/pip',
          lines: [
            'ls -l notes.txt',
            'ls -l',
            'chmod 640 plans.txt',
            'ls -l plans.txt',
            'chmod 755 tool.sh',
            'ls -l tool.sh',
            'chmod u+x backup.sh',
            'ls -l backup.sh',
            'chmod go-r plans.txt',
            'ls -l plans.txt',
            'chmod a+r plans.txt',
            'ls -l plans.txt',
            // On a directory, x means you may go inside.
            'chmod u-x stuff',
            'cd stuff',
            'chmod u+x stuff',
            'cd stuff',
          ],
        },
      ],
      spans: {
        'ls -l': { run: 'ls -l' },
        '-rw-r--r-- 1 pip pip 42 Nov 20 09:14 notes.txt': { output: 'ls -l notes.txt' },
        '-': { output: 'ls -l notes.txt' },
        d: { output: 'ls -l' },
        'rw-': { output: 'ls -l notes.txt' },
        'r--': { output: 'ls -l notes.txt' },
        pip: { output: 'ls -l notes.txt' },
        chmod: { part: 'chmod 640 plans.txt' },
        'chmod 640 plans.txt': { run: 'chmod 640 plans.txt' },
        'chmod 755 tool.sh': { run: 'chmod 755 tool.sh' },
        u: { part: 'chmod u+x backup.sh' },
        g: { part: 'chmod go-r plans.txt' },
        o: { part: 'chmod go-r plans.txt' },
        a: { part: 'chmod a+r plans.txt' },
        '+': { part: 'chmod u+x backup.sh' },
        r: { part: 'chmod go-r plans.txt' },
        w: { output: 'ls -l notes.txt' },
        x: { part: 'chmod u+x backup.sh' },
        'chmod u+x backup.sh': { run: 'chmod u+x backup.sh' },
        'chmod go-r plans.txt': { run: 'chmod go-r plans.txt' },
        'chmod 640 FILE': { usage: 'chmod 640 plans.txt' },
        'chmod u+x FILE': { usage: 'chmod u+x backup.sh' },
      },
    },

    'w3-l6-what-went-wrong': {
      sessions: [
        {
          name: 'lesson',
          seed: home({
            'Notes.txt': file('Restart the web server at 9.'),
            logs: dir({ 'today.log': file('all quiet') }),
            'secret.txt': file('the door code', { owner: 'root', group: 'root', mode: 0o600, mtime: NOV_20 }),
          }),
          startDir: '/home/pip',
          lines: ['ls', 'cat notes.txt', 'cat Notes.txt', 'cat logs', 'ls -l secret.txt', 'cat secret.txt'],
        },
      ],
      spans: {
        'cat: notes.txt: No such file or directory': { output: 'cat notes.txt' },
        cat: { part: 'cat notes.txt' },
        'notes.txt': { part: 'cat notes.txt' },
        'No such file or directory': { output: 'cat notes.txt' },
        'Notes.txt': { part: 'cat Notes.txt' },
        'Is a directory': { output: 'cat logs' },
        'Permission denied': { output: 'cat secret.txt' },
        'ls -l': { part: 'ls -l secret.txt' },
        ls: { run: 'ls' },
        '*': { part: 'find . -name *.log' },
      },
    },

    'w3-l6-forest-fire': {
      sessions: [
        {
          name: 'lesson',
          seed: 'level',
          startDir: '/home/pip',
          // The lesson names mv, head and wc, which the quest's answers do not use.
          lines: ['mv keys.txt backups', 'ls backups', 'head -n 2 server/logs/fire.log', 'wc -l server/logs/fire.log'],
        },
      ],
      spans: {
        cp: { part: 'cp server/web.conf backups' },
        mv: { part: 'mv keys.txt backups' },
        rm: { part: 'rm server/tmp/*.tmp' },
        rmdir: { part: 'rmdir server/tmp' },
        head: { part: 'head -n 2 server/logs/fire.log' },
        tail: { part: 'tail -n 3 server/logs/fire.log' },
        wc: { part: 'wc -l server/logs/fire.log' },
        find: { part: 'find server -name evacuation-plan.txt' },
        chmod: { part: 'chmod 600 keys.txt' },
        '*': { part: 'rm server/tmp/*.tmp' },
        '.tmp': { part: 'rm server/tmp/*.tmp' },
        whoami: { run: 'whoami' },
        mkdir: { part: 'mkdir safe-zone' },
      },
    },
  }
}
