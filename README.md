# Pixel Linux Quest

A fun, hands-on way to learn Linux in your browser, in a retro pixel art style.

Read a few short lessons with Pip the penguin, then try it for real: type commands in a pretend "pocket terminal" and complete missions. No install, nothing to break on your real computer.

**Try it: https://pixel-linux-quest.vercel.app**

![The first page: the headline Learn Linux the fun way, a Press start button and a small terminal to try](docs/screenshots/title.png)

## Screenshots

| A level with the live folder map | The Break It sandbox, after `rm -rf` |
| --- | --- |
| ![A terminal challenge with the quest list and a pixel map of the folders](docs/screenshots/level-folder-map.png) | ![The SYSTEM DESTROYED screen with a broken computer and a worried Pip](docs/screenshots/system-destroyed.png) |

![The Break Room: three arcade cabinets, a snack machine and Pip asleep on a beanbag](docs/screenshots/break-room.png)

## Features

- **Read a little, then do.** The rebuilt levels are made of tasks: a few short pages, then commands you type in the terminal and questions you answer by running them, ending in a final challenge with no hints. The other levels are 2 to 4 short lesson pages, then a terminal challenge or spot the mistake: a command that failed, with its real error, and you pick what went wrong.
- **Three worlds so far.** Penguin Island (what Linux is, distros, booting), Command Caves (your first commands and moving around) and File Forest (copy, move, delete, read logs, find files and permissions).
- **Real-world missions.** From World 3, every level is a job to do: back up a config before an update, clear a full disk without deleting what matters, find the error in a web server's log, lock your diary with `chmod 600`.
- **Boss levels.** Every world from File Forest ends with a timed boss that mixes everything, plus commands from earlier worlds with no hints. Retry as often as you like; the timer can be switched off.
- **A pretend terminal in the browser.** A small Linux-like shell written in TypeScript: a virtual filesystem with owners, groups and rwx permissions, GNU-style error messages, `ls -l`, `cp`, `mv`, `rm`, `rmdir`, `head`, `tail`, `wc`, `find`, `chmod`, quotes, `*` patterns, Tab completion, Ctrl+C and Ctrl+L, and command history.
- **Level recaps.** Clearing a level shows a short "You learned" card, and the Recaps page keeps the recap of every level you have cleared, grouped by world.
- **Predict, then run.** Before some commands Pip asks "what do you think will happen?" with three choices. Nothing is marked. After the command, Pip says if the guess was right and points at the line on screen that shows it.
- **Pip explains mistakes.** When a command fails you still see the real error, and Pip adds a short, friendly explanation without giving the answer away.
- **Tap to build on phones.** On a touch screen, a row of pieces under the terminal (your commands, their options, the files and folders around you) writes the command as you tap, so you are not hunting for `-` and `/` on a phone keyboard. Typing still works, and the row can be switched off.
- **Live folder map.** A pixel map of the folders sits next to the terminal, with Pip standing wherever you are.
- **World map, XP and badges.** Worlds unlock in order. Progress is saved in your browser.
- **Pip's wardrobe.** Badges unlock hats and a scarf for Pip (a bobble hat, a cave helmet, a forest scarf and one secret item). Pick one on the Badges page and Pip wears it all over the site.
- **Certificate of completion.** Finish every world, type your name, and save or share a pixel art certificate, or add it to your LinkedIn profile. It is a certificate of completion, not an exam, and your name stays in your browser.
- **Skip ahead.** Already know some Linux? A short test (quiz questions, plus terminal tasks for World 3) unlocks World 2 or World 3 straight away. It gives no XP or badges, and the skipped levels stay open to play.
- **Explain a Command.** Type or paste a command and Pip breaks it into parts: the command, each option, each argument, quotes and * patterns, using the same option docs as `man` and `--help`. Anything Pip's shell does not know, Pip says so instead of guessing.
- **`explain` in the terminal.** Put `explain` in front of any command line, like `explain ls -la`, and Pip says what each part does without running it. It is Pip's own helper, not a real Linux command.
- **Command spellbook.** Every command answers `--help` like on real Linux, and the Spellbook page collects the commands you have unlocked with their usage and an example. Locked ones show as ???. It prints neatly on paper.
- **Pip's glossary.** Linux words (kernel, distro, shell, root, path, permissions and more) in one or two plain English sentences each. Bold words in the lessons link straight to their entry.
- **Daily Terminal.** One short terminal puzzle a day, the same for everyone (picked from the UTC date), from a pool of original puzzles that need only the World 2 commands. Solve it on days in a row to grow a streak, kept only in your browser, and share your result without spoiling the puzzle.
- **Practice your weak spots.** Pixel Linux Quest counts which commands trip you up (only the command name and a count, not what you typed) and offers a short round of practice tasks for them.
- **Spaced review.** Every command you learn comes back as one quick task 1, 3 and 7 days later, because returning to something after a gap helps you remember it. The map says "Review due" when one is ready.
- **Intro story.** A short pixel art cutscene about how Unix, GNU and Linux came to be.
- **Break It sandbox.** Every command, a realistic pretend system where root owns the system files, and no rules. Try `sudo rm -rf /` and see what happens (and find the secret badge).
- **Break Room.** A tiny pixel arcade with mini games for a short break: Packet Snake, Bug Smash and Bit Breaker. Every game over screen has a true Linux tip.
- **Breaks your way.** Choose how often Pip suggests a break (every 15, 20, 30 or 45 minutes, or never) and how long a break from a level lasts (3, 5 or 10 minutes). In the Break Room, set the timer however you like (1 to 60 minutes, or no timer at all), and when time is up, add 5, 10 or 15 more minutes as often as you want.
- **Save codes.** In Settings, EXPORT SAVE CODE turns everything saved in your browser into one line of text. Paste it into IMPORT SAVE CODE in another browser to carry on there, or keep it as a backup. You copy and paste it yourself: nothing is sent to a server. Progress is kept in one versioned format that also records when each level was first cleared (date and time in UTC). Older saves are upgraded the first time they load, with nothing lost.
- **Install as an app.** Where the browser can install websites, Settings has INSTALL AS AN APP (on iPhone and iPad: Share, then Add to Home Screen), with Pip as the icon. After the first visit the site also opens with no connection, and a new version loads by itself when you are not in the middle of something.
- **Accessible.** Real buttons and links, keyboard play, readable fonts, visible focus, works on phones and respects reduced motion.

## Coming next

- **World 4, Process Peaks:** running programs, `ps`, `kill`, jobs, environment variables, `PATH`, `alias` and a gentle look at `nano`.
- **World 5, Text Tundra:** redirection, pipes, `grep`, `sort`, `uniq`, `wc` and `cut`.
- **World 6, Script Castle:** your first Bash script, networking basics, users and `sudo`, and the final boss.
- **Pip's Fishing:** a calm new Break Room mini game.

## Privacy

Your progress is saved only in your browser. We count anonymous page visits to see how many people use the site.

- **Saved in your browser** (`localStorage`): progress, XP, badges, high scores, settings, weak spots, review dates and your daily streak. None of it leaves your browser, and **Settings > Clear my saved data** deletes all of it.
- **Page visits** are counted with [Vercel Web Analytics](https://vercel.com/docs/analytics): which page was opened, with no cookies and nothing that identifies you. What you type in the terminal is not sent anywhere.
- Right now your progress is saved in your browser, on this device. This section will be updated before anything about that changes.

## Embed a mini terminal

Teachers and bloggers can put one practice task, with a working terminal, in their own page:

```html
<iframe
  src="https://pixel-linux-quest.vercel.app/embed"
  title="Pixel Linux Quest mini terminal: try a Linux command"
  width="480"
  height="460"
  loading="lazy"
  style="border: 0; max-width: 100%"
></iframe>
```

- It works from 320 by 420 pixels up. The terminal fills whatever height you give the frame.
- **Choose the task** with the address: `/embed?command=cd` shows the first task for that command, and `/embed?task=cd-2` shows one task by its id (the ids are in [`src/content/practice.ts`](src/content/practice.ts), such as `pwd-1`, `ls-2` or `mkdir-1`). Anything unknown shows the default task, which is about `ls`.
- The reader gets the commands of the world that teaches the task's command, and the earlier ones. Once the task is solved, "Try another" gives the next task for the same command.
- The embed saves nothing in the reader's browser: no progress, no scores, no offline copy. Its visits are counted like any other page of the site, as visits to `/embed`.
- "Learn more at Pixel Linux Quest" opens the site in a new tab.

## Run it locally

You need [Node.js](https://nodejs.org/) (the version in `.nvmrc`).

```sh
git clone https://github.com/Maame-codes/pixel-linux-quest.git
cd pixel-linux-quest
npm install
npm run dev        # start the dev server
npm run test       # run the unit tests
npm run build      # type check and build to dist/
npm run test:e2e   # open every page in a browser: phone width and accessibility checks
npm run lighthouse # after a build: Lighthouse performance and accessibility scores (needs Chrome)
```

## Tech stack

- [Vite](https://vite.dev/), [React](https://react.dev/) and TypeScript, with react-router
- Plain CSS with custom properties for the design tokens (no UI library)
- [Vitest](https://vitest.dev/) and Testing Library for tests
- [Playwright](https://playwright.dev/) and [axe](https://github.com/dequelabs/axe-core) for phone width and accessibility checks on every page
- Pixel art drawn in code (`src/game/pixelArt/`), Break Room games on HTML canvas
- Static site on [Vercel](https://vercel.com/). No backend: progress lives in `localStorage`

## Contributing

Ideas, bug reports, lesson corrections, new levels and new Break Room games are all welcome. Start with [CONTRIBUTING.md](CONTRIBUTING.md), and please follow the [Code of Conduct](CODE_OF_CONDUCT.md).

Spotted a wrong Linux fact? Open a **Lesson correction** issue. Accuracy matters a lot here.

## Licences

This project uses three licences, depending on what kind of thing it is.

| What | Licence | File |
| --- | --- | --- |
| The code | MIT | [LICENSE](LICENSE) |
| Lesson text, quizzes, the intro story, Pip's tips and the pixel art | CC BY-NC 4.0 | [LICENSE-CONTENT](LICENSE-CONTENT) |
| The fonts | SIL Open Font Licence 1.1 | next to each font in `src/assets/fonts/` |

**Code (MIT).** You can use, copy, change and sell the code, as long as you keep the copyright notice.

**Content and art (CC BY-NC 4.0).** You may share and adapt the content with credit ("Pixel Linux Quest", https://pixel-linux-quest.vercel.app), but not sell it or use it commercially. This covers:

- `src/content/` (lessons, quizzes, objectives and hints, the intro story, the sandbox's pretend files)
- `src/arcade/tips.ts` (Pip's tips)
- `src/game/pixelArt/scenes/`, `src/game/pixelArt/sprites.ts`, `src/game/pixelArt/props.ts`, `src/game/pixelArt/font.ts` (the pixel art)
- `src/components/Pip.tsx` (Pip's sprite)
- `design-reference/`, `docs/screenshots/` and the images in `public/` (link preview and favicons)

Program code inside those files, such as objective checks, may also be used under MIT.

**Fonts (OFL).** The fonts keep their own SIL Open Font Licences, which allow free use and redistribution.

## Credits

- Curriculum topics inspired by the free Introduction to Linux (LFS101) course. Not affiliated with or endorsed by the Linux Foundation. Linux is a registered trademark of Linus Torvalds.
- Fonts, all under the [SIL Open Font Licence 1.1](https://openfontlicense.org/):
  - [Chakra Petch](https://fonts.google.com/specimen/Chakra+Petch) by Cadson Demak ([licence](src/assets/fonts/OFL-chakra-petch.txt))
  - [Pixelify Sans](https://fonts.google.com/specimen/Pixelify+Sans) by Stefie Justprince ([licence](src/assets/fonts/OFL-pixelify-sans.txt))
  - [Atkinson Hyperlegible](https://fonts.google.com/specimen/Atkinson+Hyperlegible) by the Braille Institute of America ([licence](src/assets/fonts/OFL-atkinson-hyperlegible.txt))
  - [IBM Plex Mono](https://fonts.google.com/specimen/IBM+Plex+Mono) by IBM ([licence](src/assets/fonts/OFL-ibm-plex-mono.txt))
- Colours from the Sweetie 16 palette by GrafxKid.
