# Pixel Linux Quest

A free hobby website: a fun, hands-on way to learn Linux in the browser, in a retro pixel art style. It is not described as a game (only the Break Room has "mini games"). The learner reads short lessons, then proves what they learned by completing quests in a simulated "pocket terminal" in the browser.

Hosted on Vercel as a static site. No backend, no accounts.

## The learner journey

1. **Title screen.** Big pixel logo, Pip the penguin, tagline "A cool, brief introduction to Linux", a PRESS START button.
   **Ghost player** (`src/game/ghostPlayer.ts`, pure and tested; `src/components/GhostTerminal.tsx`): under the links sits a small terminal where a ghost player types `whoami` and the output appears, then the visitor is invited to type `ls`. Both outputs come from the shell engine on a small seed filesystem. `ls` shows the list, a friendly line and a plain Start the quest link; anything else gets a gentle nudge, never an error. The input never takes the focus by itself. Under `prefers-reduced-motion` the result is shown still from the start, and screen readers get it as one sentence (the animation is hidden from them).
2. **Intro story (first visit only, replayable from the map).** A short cutscene of 6 to 8 scenes where Pip tells how Linux came about. Pixel art panel on top, speech bubble text below, NEXT and SKIP buttons. Ends with "Now it's your turn" and goes to the world map. Outline in "Intro story" below.
3. **World map** (`/map`, `MapPage.tsx`; the pure, tested model is `src/game/worldTrail.ts`). A sky band headed "Your journey" holds the trail: the six worlds as icon tiles (real buttons) joined by a dashed line, green up to the current world. Above a tile: a flag (cleared), Pip (you are here) or a padlock (locked); below it the name and the state (Cleared, You are here, the level count, or Locked). Under the band, one panel shows the selected world (the current one by default), with a top bar in the world's colour: its icon, "World N" and levels cleared, name, description and one yellow button ("Continue level N", "Start level 1" or "Replay"), and its levels in order (tick Done, star Next, padlock Locked; Done and Next are links). The trail is vertical on phones. Notices (certificate ready, review due, weak spots) are rows under the panel with outlined buttons. Worlds unlock in order. Each world has 3 to 5 levels. **Skip ahead** (`/skip/2`, `/skip/3`): a locked World 2 or World 3 shows its level count on the trail and a plain "Skip ahead" link in its panel. It opens a short test about the worlds being skipped (`src/content/skipTests.ts`): original quiz questions for World 1, and for World 3 also one terminal task per World 2 level, taken from the practice pool, with 4 commands each and no hints. At most one item may be missed. Passing sets `skippedTo` in progress, which opens every world up to that one (`isWorldUnlocked`); it clears no level, so there is no XP and no badge, and the skipped levels stay playable. Not passing costs nothing: the result lists TOPICS TO REVIEW with links to the levels that teach what was missed, and TRY AGAIN. Scoring is in `src/game/skipAhead.ts` (pure, tested). After a skip, CONTINUE goes to the world skipped to.
4. **Level = lesson, then test.**
   - **Lesson pages:** 2 to 4 short pages, one idea per page, with small examples. Pip can comment in a speech bubble. Learner clicks NEXT through them.
   - **Test:** a **terminal challenge** (quest objectives checked against the simulated shell), a **quiz** (multiple choice, for topics that can't be practised in a terminal, like history or distros), or **spot the mistake** (a short terminal session in which a command failed, and the learner picks what went wrong).
   - Learner can go back to the lesson pages during the test.
5. **Level clear screen.** XP gained, badge progress, NEXT LEVEL and BACK TO MAP, and a **YOU LEARNED** card with the level's recap: 2 to 4 short points from `recap` in the level's content, written for the recap (not copied from the lesson pages). **Recaps** (`/recap`, Recaps in the Tools menu): the recap of every cleared level, grouped by world (`src/game/recaps.ts`). A level that is not cleared shows only its title and "Clear this level to see its recap.", also when its world was opened by skipping ahead.
   **Celebration** (`LevelClear.tsx`): pixel confetti behind the text and buttons (decoration only: `aria-hidden`, no pointer events, cut off at the banner's edges), Pip doing three slow hops, and a half-second tune (`playTune` in `src/arcade/sound.ts`) played once when the screen appears, only with sound on in settings. The confetti is data from `src/game/confetti.ts` (pure, seeded, tested): "rest" pieces drop into a strip above the heading and stay, "fall" pieces drop through the banner once. All movement is CSS `steps()` animation, with no JavaScript loop, so switching animations off (reduced motion) leaves the still celebration: the rest pieces in place and Pip standing, no falling pieces.
6. **Break It sandbox** (`/sandbox`). A terminal plus the live folder map on a realistic pretend system (`src/content/sandbox.ts`: /bin, /etc, /home/pip, /var/log and so on), no objectives. **Every command the engine implements is available here** (`ALL_COMMANDS` from the registry), whatever the learner has unlocked. Dangerous commands behave like real Linux: `rm -rf /` is refused with GNU rm's preserve-root failsafe, while `sudo rm -rf --no-preserve-root /` and `sudo rm -rf /*` (the shell expands the `*`, so the failsafe never sees `/`) destroy the system, and the fork bomb freezes it (with or without `sudo`). These play a collapse (or freeze) animation, then a shareable SYSTEM DESTROYED or SYSTEM FROZEN screen with a RESET button. The first one earns the secret badge Chaos Penguin, shown as ??? on the badges page until then. **Without sudo**, permissions apply as on real Linux: the same rm commands delete only what pip owns and print the real "Permission denied" lines for every system file, then (after a short pause to read them) a lighter HOME FOLDER WIPED screen (`home-wiped` event, its own scene) shows how many of pip's files went and how many system files were protected, and Pip explains that permissions saved the system and that sudo is what makes this command destroy everything. RESET as usual, no SHARE and no badge. Without sudo, `rm -rf /etc` (or another system folder) just prints Permission denied, with no screen. `rm -ri` and `rm -rI` ask first and delete nothing, so they are never a wipe. The share text says "I just destroyed Linux" for SYSTEM DESTROYED and "I just froze Linux" for SYSTEM FROZEN (`src/game/share.ts`). The first time the player uses sudo in the sandbox, Pip adds "On a real system, sudo would ask for your password first." (`src/game/sudoTip.ts`, remembered in localStorage). Detection lives in `src/shell/danger.ts` (parsed, not string-matched, unit tested); outside the sandbox these commands are stopped with a friendly message.
7. **Live folder map.** Every challenge level (and the sandbox) shows a pixel-art map of the folders next to the terminal, with Pip standing in the current folder (`src/game/folderMapModel.ts` is the pure, tested model; `FolderMap.tsx` draws it). SHOW MAP / HIDE MAP is remembered in localStorage.
8. **Weak spots** (`/practice`). Every failed command in a level or practice round (a non-zero exit, or a line Pip explains as a mistake) adds 1 to that command's count in localStorage (`src/game/weakSpots.ts`, key `plq.weakSpots`). Only known command names and counts are stored, never what the player typed, and only commands unlocked where they were typed count. With 3 or more mistakes across unlocked commands, the world map shows a "Practice your weak spots" card. It opens a round of 3 to 5 quick terminal tasks for the weakest commands, from the pool in `src/content/practice.ts` (at least 2 tasks per command a level unlocks; a test checks this and plays every task). Clearing a task lowers that command's count by 1. No XP penalty; clearing the round gives 10 bonus XP (`bonusXp` in progress).
   **Spaced review** (`/review`, `src/game/review.ts`, pure and tested) is separate from weak spots: it never reads or changes the mistake counts, and gives no XP. A command is learned when the level that teaches it (the first level, in play order, that unlocks it) is cleared, at that level's `clearedAt` date; a level cleared before dates were kept counts from the day the review schedule first sees it. Each learned command with practice tasks gets 3 reviews: 1 day after learning, then 2 days after that review, then 4 days after that one, which is day 1, 3 and 7 for a player who reviews on time (a late review moves the later ones back, so they never pile up). When any are due, the map shows a REVIEW DUE card naming them, with START REVIEW. A round is one task per due command from the practice pool (at most 5, longest overdue first, a different task each time where the pool has one). Clearing a task moves the command on; clearing it after SHOW ANSWER keeps its stage, so it returns after the same wait. Saved under `plq.review` (command names, a stage 0 to 3 and a date, never what the player typed), so CLEAR MY SAVED DATA deletes it and save codes carry it.
9. **Saved data and privacy.** Everything lives in localStorage under keys starting with `plq.`. The settings panel has CLEAR MY SAVED DATA (progress, scores, settings, weak spots, review dates) with an in-page confirm step, never a browser dialog (`src/game/savedData.ts`). **Page visits** are counted with Vercel Web Analytics (`src/components/PageViews.tsx`, built site only, no cookies, no personal data): the first page and every page change, named by `src/pageViews.ts` (all levels count as the route `/level/[id]`, and an address that is not a page as `/[not-found]`). Nothing a player types and nothing saved is ever sent, and the site runs the same if the script is blocked. The privacy line is the same in the footer, the settings panel and the README, word for word: "Your progress is saved only in your browser. We count anonymous page visits to see how many people use the site." **Save codes** (`src/game/saveCode.ts`, pure and tested): EXPORT SAVE CODE shows one line of text, `PLQ1.<data>.<checksum>`, holding every `plq.` key (the data is JSON in URL-safe base64), with COPY. IMPORT SAVE CODE takes a pasted code, checks it (CHECK CODE), says how many cleared levels it holds and asks YES, REPLACE IT in the page before it replaces everything saved in this browser. A code that is not a save code, comes from a newer version, was cut short or changed is refused with a friendly message and nothing is changed; if the browser refuses to save part way, the old data is put back. The checksum catches damage, it is not a lock against editing. Pages that hold saved data in state load it again through `onSavedDataChanged`. **Progress format** (`src/game/progress.ts`, one versioned key, `plq.progress`, now version 2): `completed`, `clearedAt` (for each cleared level the moment it was first cleared, as an ISO date in UTC like `2026-12-08T17:30:00.000Z`), `introSeen`, `secrets`, `bonusXp` and `skippedTo`. XP and badges are worked out from these, never stored. `loadProgress` migrates a version 1 save the first time it loads it and writes it back: nothing is lost, and levels cleared before the migration simply have no entry in `clearedAt`, which means "date unknown" (`clearedDate` returns null). A save from a newer version of the format is not loaded, and a save code that holds one is refused as "newer version", so loading it cannot lose it.
10. **Pip's glossary** (`/glossary`, Glossary in the Tools menu). Linux words with a one or two sentence meaning in plain English, as data in `src/content/glossary.ts` (each entry: `term`, other forms in `also`, `meaning`; kept in alphabetical order, every meaning true on a real Linux system). A search box narrows the list. In lessons, a `**bold**` word that matches an entry or one of its other forms becomes a link to `/glossary#word-kernel` (`Markdown` with the `glossary` prop), so new lessons link by bolding the word. The glossary then shows BACK TO THE LESSON, and the lesson opens on the page the learner left (`src/game/lessonPlace.ts`, in memory for the visit).
11. **Daily Terminal** (`/daily`, Daily Terminal on the title page and in the Practice menu). One terminal puzzle a day, the same for everyone: `dailyTask` in `src/game/daily.ts` picks it from the UTC date, playing the pool in rounds (each round in its own mixed order, so every puzzle comes up once before any comes back). The pool is `src/content/dailyPuzzles.ts`: at least 30 original puzzles on one small island filesystem, each a single objective with one-command `answer`, and all of them unlock only the World 2 commands (`DAILY_COMMANDS`), so the player can look around first. A content test plays every puzzle with its own answer. The streak (days in a row, back to 0 with a kind note after a missed day) is saved under `plq.daily`. Once solved, a YOUR RESULT card shows the date, SOLVED and the streak, with SHARE (`dailyShareText` in `src/game/share.ts`): the shared text never names the puzzle or its answer.
12. **Command spellbook** (`/spellbook`, Spellbook in the Tools menu). Every command the engine implements, grouped by the world that unlocks it (`src/game/spellbook.ts`, pure and tested): an unlocked command shows its one-line description, usage and an example with what it does; a locked one shows ??? and where it unlocks. PRINT MY SPELLBOOK prints it black on white without the header and footer (print rules in `SpellbookPage.module.css` and `global.css`). The data comes from each command's own file: `summary`, `usage`, `options` and `example` (a line that must run cleanly, checked by `src/shell/helpText.test.ts`).
13. **Install as an app** (`src/pwa/`). `public/manifest.webmanifest` names the app (Pip on a blue square as the icon: `icon-192.png`, `icon-512.png`, `icon-maskable-512.png`). The build writes `/sw.js` (the `serviceWorker` plugin in `vite.config.ts`, text from `src/pwa/swSource.ts`): a hand-written service worker, no dependency. It copies the page, every built file and the icons into a cache named after the build's version, so the site opens offline after the first visit. It only answers for those files: page view counting and everything else go to the network untouched, and it sends nothing itself. **New versions**: a deploy changes `/sw.js`; the browser installs the new worker next to the old one, and the page shows the update bar (`UpdatePrompt.tsx`, state in `src/pwa/update.ts`): "A new version of Pixel Linux Quest is ready." with UPDATE NOW (the new worker takes over, the page reloads) and LATER (it takes over once every tab is closed). On taking over, the worker deletes every older cache. The worker is registered on the built site only, never in development or unit tests. **Installing** (`src/pwa/install.ts`, `InstallSettings.tsx` in the settings panel): INSTALL AS AN APP appears only when the browser has fired `beforeinstallprompt`; on iPhone and iPad, where that event does not exist, a line says "tap Share, then Add to Home Screen"; nothing is shown when the site already runs as an app. A new file in `public/` that the installed app needs must be added to `PUBLIC_FILES` in `swSource.ts`.
14. **Certificate of completion** (`/certificate`, CERTIFICATE on the badges page, and a YOUR CERTIFICATE IS READY card on the map once earned). Earned when every level of every released world is cleared (`src/game/certificate.ts`, pure and tested); skipping ahead clears nothing, so it does not count, and a new world means the certificate waits until that world is finished too. Before that the page lists each world with how many levels are cleared. Once earned, the player types a name (at most 40 characters, saved under `plq.certificate`, so CLEAR MY SAVED DATA removes it; it is never sent anywhere and never put in a link or the share text) and the certificate is drawn on a 1200x630 canvas (`src/game/pixelArt/certificate.ts`): the name, each finished world, the date the last level was cleared (today for a save with no dates) and "A CERTIFICATE OF COMPLETION, NOT AN EXAM". The page repeats that it is not an exam or a professional qualification. SAVE IMAGE and SHARE appear once a name is typed. ADD TO LINKEDIN opens `https://www.linkedin.com/profile/add` with `startTask=CERTIFICATION_NAME`, `name`, `organizationId=147080670` (the Pixel Linux Quest LinkedIn Page), `issueYear`, `issueMonth` and `certUrl`. LinkedIn's help pages say the form no longer fills itself in from the link, so the page also lists the details to type.
15. **Break Room** (`/break`, BREAK ROOM in the header nav and in the level header). A pixel arcade for a short break, then back to the quest. Details in "Break Room" below.
16. **Roadmap** (`/roadmap`, Roadmap in the Tools menu). Where the site is going, as data in `src/content/roadmap.ts`: the Linux path in three tiers (Beginner, the six worlds, is the only one marked "Available now"; Intermediate and Professional are "Coming later"), then the DevOps Engineer roadmap (Git, Bash scripting, Docker, CI/CD, the cloud) and the SRE roadmap, both "Coming later". No dates and no promises about certificates. The Beginner tier lists the six worlds and counts how many are open from the levels that exist. The page ends with the link to suggest ideas.

## Break Room

- **The room.** One panel with every game as an arcade cabinet icon (`cab`) in its own colour, with its name, one-line description, high score with a star and a Play button, and Pip dozing in the corner. "Set a timer" is outlined and "Back to my quest" is the yellow button. The older 128x72 scene (`src/game/pixelArt/scenes/break-room.ts`) is kept in the code but no longer shown on the page.
- **Break timer** (`src/arcade/breakTimer.ts`, pure and tested). A break taken from a level (the level header's BREAK ROOM link or the break nudge, which pass `FROM_LEVEL` router state from `src/game/breakEntry.ts`) starts with the "Break length" setting (3, 5 or 10 minutes, default 5). Opened any other way (map, title screen, header nav, a typed address), the Break Room starts with no timer. Next to the small pixel clock: - and + (1 minute steps, kept between 1 and 60 minutes), quick choices 5, 10 and 15, and NO TIMER; with no timer, SET A TIMER starts one with the break length. The clock counts only while the tab is visible. When time is up, the current round finishes first, then Pip asks "Ready to jump back in?" with BACK TO MY QUEST, +5, +10, +15 and NO TIMER, usable as often as the player likes. Timer choices last for this visit to the Break Room only: nothing is saved, and the settings default never changes. BACK TO MY QUEST is always visible.
- **Going back.** The last page outside the Break Room is remembered in localStorage (`src/game/returnTo.ts`). BACK TO MY QUEST goes there, or to the next playable level. Leaving never loses quest progress: completed levels are saved as always, and an unfinished challenge (terminal, files and ticked objectives) is kept in memory for the visit (`src/game/levelSnapshots.ts`), so coming back carries on where the learner left off.
- **Break nudges.** Active time in levels is counted while the tab is visible. After the "Break reminder every" interval (15, 20, 30 or 45 minutes, or Off; default 20) Pip shows a small, non-blocking message above the level, "You've been at it for a while. Want a quick break?", with TAKE A BREAK (goes to `/break`) and NOT NOW (hides it for another full interval). It only appears when the learner has not typed for a few seconds and the terminal input is empty, and it never covers the terminal. Opening the Break Room starts the count again.
- **Settings.** The settings button in the header opens a small panel with "Break reminder every" (15, 20, 30, 45 minutes or Off, default 20), "Break length" (3, 5 or 10 minutes, default 5), sound on or off (default off) and "Boss level timer" on or off (default on), all remembered in localStorage (`src/arcade/settings.ts`). Older saves with the on/off `nudges` switch are migrated (off stays Off).

### Rules for every Break Room game (new games must follow them too)

- **Original.** Original names, art and sounds. Never copy or name a real game, in name or art. Generic game types are fine.
- **Drawing.** HTML canvas 2D with requestAnimationFrame, in the Sweetie 16 palette, crisp pixels (image smoothing off, `image-rendering: pixelated`). No new dependencies.
- **Pure, tested logic.** Each game in `src/arcade/games/` is a `GameDef` (`src/arcade/types.ts`): a state object, a pure `update(state, input, dt)` (randomness comes from a seed stored in the state, `src/arcade/random.ts`) and a separate `draw`. Unit tests cover scoring, collisions and game over. `GameFrame.tsx` runs the loop, input, pause, sound, high scores and the game over screen, so a new game only supplies its `GameDef` and an entry in `src/arcade/games.tsx` (plus a cabinet in the room scene).
- **Controls.** Keyboard: arrows and WASD, Space and Enter (and 1 to 9 where it fits). Touch: on-screen buttons at least 44px, or swipes or taps on the canvas. Every game has PAUSE (P or Esc) and pauses itself when the tab is hidden.
- **Sound.** Simple 8-bit beeps with the Web Audio API (`src/arcade/sound.ts`), off by default, SOUND ON / OFF remembered in localStorage.
- **Safety and focus.** Nothing flashes more than 3 times a second. Under `prefers-reduced-motion`, no screen shake and no big flashes, but the game stays playable.
- **Scores.** High score per game in localStorage (`src/arcade/highScores.ts`).
- **Game over.** Show the score, the high score, PLAY AGAIN and one short Pip's tip: a true, beginner-friendly Linux fact (`src/arcade/tips.ts`). Every tip must be correct on a real Linux system.
- **Phones.** Works at 390px with no horizontal scrolling.

### Games

- **Packet Snake:** a network cable eats data packets on a grid, speeding up gently. Golden packets give bonus points for a few seconds.
- **Bug Smash:** bugs pop out of a 3x3 grid of folders for 45 seconds, getting faster. Do not smash Pip.
- **Bit Breaker:** paddle and ball against rows of file bricks (CORE, .BAK, .TMP, .LOG). Three lives, two-hit bricks, a rare wide-paddle power-up, and a new level when every file is cleared.
- **Pip's Fishing:** the calm one. Pip sits by a hole in the ice for a 90 second day (day, sunset, night). Move the hook up and down, and when something nibbles, Space, Enter or a tap hooks it and Pip reels it in. Deeper fish are worth more (10, 20, 40), a rare golden fish 60 and an old boot nothing. Nothing can be lost: a missed nibble just swims on, and a catch on the line at nightfall is still landed.

## Tech stack

- Vite + React + TypeScript, react-router for pages.
- Plain CSS with CSS custom properties for the design tokens (no UI library).
- Vitest for unit tests.
- Playwright with axe for browser checks (`npm run test:e2e`, `e2e/pages.spec.ts`): every page, and every level in its lesson and test, is opened at 390px and 1280px and must have no horizontal scrolling, no axe accessibility violations and no JavaScript errors. A new route must be added to its `PAGES` list. CI runs it in `test-and-build`.
- Progress (completed levels with their cleared-at dates, secret badges, bonus XP, intro seen) saved in localStorage under one versioned key, wrapped in try/catch. Older versions are migrated on load.
- Must build with `npm run build` and deploy to Vercel as a static SPA (add a `vercel.json` rewrite so deep links work). `vercel.json` also tells browsers never to keep an old `/sw.js`.

## Design system

Match `design-reference/redesign/` (README.md, icons.md and the screenshots of the map, a lesson, the sandbox, the badges and the Break Room). The two older mockups in `design-reference/` show the look before the redesign. The numbers in the screenshots are sample data.

- **Palette (Sweetie 16):** purple `#5d275d`, red `#b13e53`, bg `#1a1c2c`, deep `#0f1020`, panel `#333c57`, panel-2 `#29366f`, blue `#3b5dc9`, sky `#41a6f6`, cyan `#73eff7`, white `#f4f4f4`, soft-text `#c5d2db`, grey `#94b0c2`, slate `#566c86`, yellow `#ffcd75`, orange `#ef7d57`, lime `#a7f070`, green `#38b764`.
- **Fonts (Google Fonts, self-hosted):** latin woff2 files live in `src/assets/fonts/`, each with its OFL licence file next to it.
  - **Pixelify Sans** (500 and 600) for the logo, page headings and small pixel labels like "Pip says" only. Never for paragraphs, buttons or the menu.
  - **Atkinson Hyperlegible** (400 and 700) for everything else that is read: buttons, the menu, lessons, Pip's bubbles, quiz options, the intro story and other body text. 20 to 22px with line-height 1.5 (small meta lines may go down to 16px).
  - **IBM Plex Mono** (400) for the terminal and code.
  - Labels are sentence case ("Back to map"), not capitals.
- **Shapes:** no rounded corners, no offset shadows, thin (2 to 3px) borders, plenty of space, and never a box inside a box: lists with thin dividers in place of boxes.
- **One yellow button per page** for the main action. Every other action is an outlined button (`variant="secondary"`) or a plain link.
- **Icons** (`src/components/Icon.tsx`, grids in `iconData.ts`, copied from `design-reference/redesign/icons.md`; a test compares them). 12x12 pixel icons built like Pip. Decorative ones are hidden from screen readers; pass `label` for one that carries meaning.
- **Worlds** have a colour and an icon in `src/content/worlds.ts` (1 sky island, 2 orange cave, 3 green tree, 4 red peak, 5 cyan snow, 6 yellow castle), used wherever a world is shown.
- **Top menu** (`SiteHeader.tsx`, entries in `navItems.ts`): Pip and the logo, then Map, Practice (Daily Terminal, Review, Sandbox), Tools (Explain a Command, Spellbook, Glossary, Recaps, Replay Story), Badges, Break room, the star with level and XP (`XpStar`), and settings. The current page has a yellow underline. The two small menus work with keyboard and touch and close on Escape or a click outside. On phones everything folds behind one Menu button. A new page must be reachable from here.
- **Sky band** (`SkyBand.tsx`): night sky, twinkling stars, drifting clouds and a bottom strip in a colour. On the map and at the top of every level (in the world's colour, with its icon, the level number and the title). Level pages have a short header of their own (Back to map, world, Break room, XP, settings) and show steps as a mini trail of numbered squares (`StepTrail.tsx`).
- **Movement:** Pip bobs (`.pip-bob`), stars twinkle, clouds drift, tiles lift on hover. Always stepped (`steps()`), and all of it off under `prefers-reduced-motion`.
- **Terminal:** three window dots, Run is the terminal's own button, and the folder map is a quieter side panel with Pip beside the current folder. Images and sprites use `image-rendering: pixelated`; SVG sprites use `shape-rendering: crispEdges`.
- **Pip the penguin:** a 16x16 pixel SVG (see reference files). Make it a `<Pip size mood />` component. Moods can come later.
- **Pip's wardrobe** (`src/game/wardrobe.ts`, picker `WardrobePicker.tsx` on the badges page: a list with Pip wearing each item, its name, how to unlock it and a Wear button, next to a large Pip on a small sky panel showing the current choice). Hats and scarves as data: an id, a name, the badge that unlocks it (a world badge or a secret badge) and its pixels, drawn over Pip's sprite on the same 16x16 grid in the Sweetie 16 palette. A hat may use up to 3 rows above the head (the svg lets them show), and nothing may cover rows 3 to 6 (eyes and beak). Original art only, no logos or characters. So far: Bobble hat (Penguin Island badge), Cave helmet (Command Caves), Forest scarf (File Forest) and Party hat (the secret Chaos Penguin badge; shown as ??? until that badge is found). The player picks one item or NOTHING in the PIP'S WARDROBE section of the badges page; a locked item says which badge unlocks it and cannot be chosen. The choice is saved under `plq.wardrobe`, so CLEAR MY SAVED DATA resets it. Every `<Pip>` wears the chosen item and says so in its label ("Pip the penguin, wearing the bobble hat"); `wear` on the component overrides it for previews. Purely cosmetic. Pip inside drawn scenes (the intro story, the Break Room, world cards) and the site icons is part of that art and does not change.
- **Intro scene art:** drawn in code on a 128x72 grid by `src/game/pixelArt/` (a TypeScript port of `design-reference/pixel-art-method.py`, which is reference only: no Python in the project). Rect and sprite helpers, characters drawn from small text maps with a colour legend, exported as one SVG path per colour. Animated overlay layers (blinking lights, Pip waddling) use CSS `steps()` animations and freeze to a still frame under `prefers-reduced-motion`. Scene 1 must stay pixel for pixel the same as `design-reference/intro-scene-1969.svg` (a test checks this). Every scene has recognisable objects, small generic pixel people where it fits, and Pip waddling somewhere. No real logos or mascots, and people are generic figures, never caricatures of real people.
- **Core components:** PixelButton (primary yellow, secondary outlined), PageHead, SkyBand, StepTrail, Icon, WorldTag, XpStar, Panel, SpeechBubble, Terminal, QuestList, QuizCard.
- **Accessibility:** real buttons and links, labels on inputs, visible focus outline (yellow), text contrast at least 4.5:1, works at phone width (390px), respects `prefers-reduced-motion`.

## Content model

All learning content lives in `src/content/` as data, separate from code, so new levels can be added without touching components.

```ts
type Level = {
  id: string;              // "w2-l4-dig-a-folder"
  world: number;
  title: string;
  xp: number;
  lessonPages: string[];   // markdown, short
  recap: string[];         // "You learned": 2 to 4 short points, shown on level clear and on /recap
  test: ChallengeTest | QuizTest | SpotTest;
};

type ChallengeTest = {
  kind: "challenge";
  seedFs: FsNode;          // starting files and folders
  startDir: string;
  commands: string[];      // commands available in this level
  objectives: {
    id: string;
    label: string;         // "Make a directory called treasure"
    hint: string;          // Pip's gentle nudge
    answer: string;        // revealed by SHOW ANSWER
    check: (shell: ShellState, last: CommandResult) => boolean;
    recall?: boolean;      // earlier command, no hint ("You learned this in World 2."), SHOW ANSWER after 3 tries
    predict?: {            // "Predict, then run", see below
      prompt: string;                     // Pip's question, never gives the command away
      options: [string, string, string];
      correct: 0 | 1 | 2;
      proof: (shell: ShellState, last: CommandResult) => string; // the line on screen that shows the answer
      explain: string;
    };
  }[];
  boss?: { timeLimitSec: number };            // timed boss level, SHOW ANSWER after 3 tries
  failure?: (shell: ShellState) => string | null; // e.g. an important file was deleted: stop, RESTART LEVEL
};

type QuizTest = {
  kind: "quiz";
  questions: { prompt: string; options: string[]; correct: number; explain: string }[];
};

type SpotTest = {
  kind: "spot";
  cases: {
    goal: string;          // what the person wanted to do, without giving the answer away
    seedFs: FsNode;
    startDir: string;
    commands: string[];    // run in order by the engine and shown with their output; one fails
    error: string;         // the line that reports the mistake, exactly as GNU tools and bash print it
    prompt?: string;       // default "What went wrong?"
    options: string[];     // three or more causes
    correct: number;
    explain: string;       // where the clue is, and what would have worked
  }[];
};
```

**Spot the mistake** (`src/game/spot.ts`, `SpotPlayer.tsx`). The terminal session is never typed out in the content: the player runs each case's `commands` in the shell engine (every command available) and shows what it prints, so the output is the engine's, which follows GNU tools. `error` states the expected line in the content so it can be checked by eye against real Linux, and a test checks the engine prints it word for word. It is scored like a quiz (one answer per case, 80% to clear, so 5 or 10 cases), and the explanation shows after each answer.

**Predict, then run.** An objective can carry a `predict` question. While that objective is the current one, a PIP ASKS card above the terminal asks what the player thinks will happen, with three choices (`src/game/PredictCard.tsx`). It is not graded, any answer is fine, the guess can be changed, and the terminal is never blocked: with no guess the command just runs. When the command that completes the objective runs, Pip says whether the guess was right, quotes the line on screen that shows it (`proof`: a line of the output, or the new prompt for a command that prints nothing, built with `firstLine`, `lastLine`, `lineWhere` and `promptLine` from `src/content/checks.ts`) and explains why. The answer stays until the next command. Every World 2 and World 3 challenge level has at least one, and new challenge levels should too. Never on a recall objective, and the question must not name a command that the objective's label and hint do not name (`src/content/levels/predict.test.ts` checks this and that every proof line is really on screen).

A quiz clears the level at 80% or more correct answers (`src/game/quizScore.ts`). With 4 questions that still means 4 out of 4, so quizzes have 5 (or 10) questions: then one mistake in five is allowed. The World 1 quizzes have 5.

## Shell engine

`src/shell/` is a pure TypeScript module with no React in it, fully unit tested.

- Virtual in-memory filesystem with home at `/home/pip`, `~` shortcut, absolute and relative paths, `.` and `..`.
- A command registry: each command is its own file returning stdout, stderr and the new state. Commands are unlocked per level.
- Supports pipes `|` and redirection `>` `>>` once World 5 needs them.
- Error messages should look like real Linux messages.
- **`explain COMMAND LINE`** (`src/shell/commands/explain.ts`) is Pip's own helper, always available like `help`: it prints what each part of the line does (the command, each option, bunched ones like `-la` one by one, each argument), using `explainLine`, the same code and option data as the Explain a Command page, `man` and `--help`. Nothing in the line runs, and the line is read as typed, so quotes, `*`, pipes and dangerous commands can all be asked about. An unknown command or option gets "Pip doesn't know ... yet", never a guess. Its help, its manual, `help`, `type explain` and the spellbook all say it is not a standard Linux command.
- **`COMMAND --help`** works for every command (`src/shell/helpText.ts`): a usage line, one sentence, then the options from the command's `options` list, which is the same list the command reads its options from, so help never shows an option the engine lacks. The exception is `echo --help`, which prints `--help` as bash's echo does. `help NAME` shows the same text for shell builtins (`cd`, `echo`, `help`, `history`, `pwd`, `type`) and gives bash's "no help topics match" error for programs like `ls`. A new command must have `usage` and `example`.
- Command lines are split like bash does it (`src/shell/parse.ts`): quotes, backslash escapes, and `*` / `?` patterns expanded against the filesystem.
- **Pip explains mistakes.** When a command fails, the terminal still shows the real error, and Pip adds a short, friendly explanation in the speech bubble (`src/shell/explain.ts`, one test per rule). Explanations point at the mistake and never give away the answer to the current objective. Only say a command does not exist on Linux if that is true (`dir` and `type` do exist).
- `rm` is implemented (`-r`, `-f`, `-d`, `-v`, `--no-preserve-root`) with GNU error messages, but stays locked in levels until World 3. The terminal cannot answer questions, so every question GNU tools ask is answered no: `rm` on a file the user cannot write (without `-f`), `rm -i` (every file, "descend into directory") and `rm -I` (once, for more than 3 names or recursive) print GNU's question, keep the files and exit 0; `cp -i` and `mv -i` print "overwrite 'x'?", keep the file and exit 1, as in coreutils 9.4. The last of `-f`, `-i` and `-I` wins. With several sources, a missing target prints "cp: target 'x': No such file or directory" and a file target "cp: target 'x': Not a directory" (same for mv). `sudo COMMAND` runs the command as root. `type` and `dir` exist because they exist on real Linux.
- **World 3 commands** (each its own file, unit tested in `src/shell/world3.test.ts`): `cp` (`-r`, `-v`, into a directory), `mv` (`-v`), `rmdir` (`-p`, `-v`), `head` and `tail` (`-n N`, `-nN`, `-N`, `--lines`, `tail -n +N`, `head -n -N`, default 10, `==> name <==` headers), `wc` (`-l`, `-w`, `-c`, GNU column widths and `total`), `find` (`PATH`, `-name`, `-iname`, `-type f|d`), `chmod` (numeric and symbolic modes, `-R`, `-v`), and `ls -l`, `-a`, `-A`, `-d`. Options are read GNU style by `src/shell/options.ts`. `less` is deliberately not implemented: typing it gives `less: command not found`, and Pip explains what it does and suggests `head` or `tail`.
- **Files and permissions** (`src/shell/perm.ts`). Every node has an owner, a group, a mode and a time. Seeds may leave them out: `createShellState` copies the seed and fills in pip:pip for anything under `/home/pip` and root:root elsewhere, mode 644 for files and 755 for directories (umask 022). New files and copies belong to whoever made them (root under sudo). The kernel rules are enforced for the user pip: r to read a file or list a directory, w on a file to change it, w and x on a directory to add, delete or rename in it, x on every directory on the way (`lookup`), the sticky bit in `/tmp`, and only the owner may `chmod`. root (sudo, sandbox only) bypasses them. A file's text is taken to end with a newline, so sizes and `wc` match a real text file.
- Fun easter eggs are welcome (`sudo`, `rm` and `chmod` before they are unlocked give friendly Pip messages).
- **Easter egg commands** (tested in `src/shell/commands/easterEggs.test.ts`). `pipsay TEXT` (`pipsay.ts`) draws Pip saying TEXT in a speech bubble made of text characters, wrapped to fit a phone; it is always available, like `help` and `explain`, and its help, its manual, `type pipsay` and the spellbook all say it is Pip's own command, not a standard Linux command. `man pip` (`manPip.ts`) shows a playful manual page about Pip, also in levels that have not unlocked `man`. `cowsay` is not in the terminal (`cowsay: command not found`): Pip says only that it is a real program that can be installed on Linux, not part of a default install, and points to `pipsay`. Two secret commands live in `secrets.ts`: they are not in the registry, so help, the spellbook, `type`, `man` and Tab never show them, and they are written down only in that file and its tests.
- Terminal UI: command history with up/down arrows, Enter runs, a RUN button for touch screens, auto scroll to bottom, `clear` works.
- **Tap to build** (touch screens only, `(pointer: coarse)` in CSS; `src/game/tapPieces.ts` is the pure, tested model). Under the terminal input sits a row of pieces that put text on the command line: at the start of a line the commands unlocked here; after a command its options (from the command's own `options` and `expression`, so only real ones), the names in the current folder (folders first, hidden names left out, at most 12) and `..`, `~` and `/`; after a path ending in a slash, what is inside that folder. A tap finishes the word being typed or adds a new one, with a space after it unless it ends in a slash. DELETE WORD takes the last word off. Typing works as before, and a tap does not move the focus, so the phone keyboard stays open or closed. Pieces are real buttons at least 44px high whose label starts with their text. HIDE TAP PIECES / SHOW TAP PIECES next to the map button turns the row off and on, remembered in localStorage (`plq.tapPieces`, on by default).

## Intro story outline

Pip narrates. Keep each scene to 1 to 3 short sentences. Original wording only.

1. 1969: Ken Thompson and Dennis Ritchie create Unix at Bell Labs.
2. Unix spreads to universities and companies, but it is costly and comes in many incompatible versions.
3. 1983: Richard Stallman starts the GNU project to build a free Unix-like system. By the early 90s it has almost everything except a kernel.
4. 1991: Linus Torvalds, a student in Helsinki, writes his own kernel as a hobby and shares it online.
5. 1992: Linux is released under the GPL. GNU tools plus the Linux kernel make a complete free OS, and distributions start to appear.
6. Today: Linux runs most web servers, the cloud, Android phones and every one of the top 500 supercomputers.
7. "And now it's your turn." Go to the map.

## Curriculum

Topic order is inspired by the free Introduction to Linux (LFS101) course, but every lesson, example and quiz must be written from scratch. Do not copy text from that course and do not use the Linux Foundation name or logo anywhere except the footer credit: "Curriculum topics inspired by the free Introduction to Linux (LFS101) course. Not affiliated with or endorsed by the Linux Foundation. Linux is a registered trademark of Linus Torvalds."

- **World 1, Penguin Island:** Linux philosophy and key ideas (quiz), distro families (quiz), how a system boots (quiz or put-in-order game).
- **World 2, Command Caves:** first commands (`pwd`, `ls`, `whoami`), moving around (`cd`, absolute vs relative paths), dig a folder (`mkdir`, `touch`), getting help (`man`, `--help`), history and shortcuts.
- **World 3, File Forest:** `cp`, `mv`, `rm`, `rmdir`, viewing files (`cat`, `head`, `tail`, `wc -l`; `less` is explained but not in the terminal), finding files (`find`), permissions (`ls -l`, `chmod`).
- **World 4, Process Peaks:** processes (`ps`, `kill`, jobs), the user environment (variables, `PATH`, `alias`), a gentle look at `nano`.
- **World 5, Text Tundra:** redirection, `grep`, pipes, `sort`, `uniq`, more `wc`, `cut`.
- **World 6, Script Castle:** first Bash script, variables, if and loops, networking basics (`ping`, `ip`, simulated output), local security (users, root, `sudo`). Final boss level mixes everything.
- **Side quests (optional quizzes):** desktop environments, common applications, printing.

### Design rules for World 3 onwards

- **Mission framing.** Each world is told as real-world jobs, not abstract exercises. For example: "The website is down. Find the error in the logs." or "Lock this file so only you can read it." Objectives and Pip's lines follow the mission.
- **Boss level.** Every world ends with a boss level: a harder, timed challenge that mixes everything learned in that world. The learner can retry as often as they like, with no penalty for running out of time or retrying. The countdown only runs while the tab is visible, and the TIMER button on the level (or "Boss level timer" in settings) turns it off for players who want no time pressure. SHOW ANSWER appears only after 3 tries on each objective. The boss also has at least two recall objectives from the previous world.
- **Recall objectives.** At least two non-boss levels per world (from World 3) include a recall objective: an earlier command with no hint. Pip may say "You learned this in World 2." but never the command, and SHOW ANSWER appears after 3 tries.
- **Missions that can fail.** A level can define `failure` (for example deleting an important file in Clean Up). The run stops with MISSION FAILED, and RESTART LEVEL (always available in the quest card) puts everything back.
- **Try it on a real computer** (`/try/:world`, one page per released world; "Try it for real" in the Tools menu, and a link on the WORLD COMPLETE card). How to open a real terminal (WSL on Windows, Terminal on macOS, Linux), that world's commands that are safe to type there, the warnings (`rm` has no undo, never paste what you do not understand, no `sudo` with `rm` while learning) and where macOS differs (BSD tools, zsh). All of it is data in `src/content/tryIt.ts`, drawn by `src/pages/TryItPage.tsx`; a world number without an entry shows a friendly "no page yet". A new world gets an entry when it is released (a test checks this), and `routeOf` in `src/pageViews.ts` must learn its number. Every statement must be true on current Windows, macOS and Linux.
- **World 3, File Forest, as built:** 1 Copy and Move (back up a config, tidy files), 2 Clean Up (disk full: rm, rm -r, rmdir; fails if an important file is deleted), 3 Read the Logs (website down: head, tail, wc -l in /var/log/web), 4 Find It (lost logo: find -name, quoted patterns, -type), 5 Permissions (ls -l, chmod 600 diary, chmod u+x script), 6 What Went Wrong? (spot the mistake: rm on a directory, a capital letter in a name, a root-only file, cp without -r, an unquoted find pattern; `w3l6-what-went-wrong.ts`), 7 Boss: Forest Fire (its id is still `w3-l6-forest-fire`, because ids never change), (8 minute timer, everything plus whoami and mkdir as recall). Tested in `src/content/levels/world3.test.ts`.

## Build phases

Work one phase at a time. At the end of each phase: run tests and the build, summarise what changed, and stop so I can review before starting the next.

1. Scaffold the app, design tokens, core components, routes with placeholder pages, `vercel.json`. Deploy.
2. Shell engine with unit tests (filesystem, paths, `ls`, `cd`, `pwd`, `mkdir`, `touch`, `cat`, `echo`, `clear`, `help`).
3. Level player: lesson pages, then challenge, then level clear. Build World 2 Level 4 "Dig a folder" fully, matching `design-reference/lesson-terminal.html`.
4. Quiz test type and one quiz level from World 1.
5. Title screen and intro story cutscene.
6. Progress, XP, unlocks and badges in localStorage. World map matching `design-reference/home-world-map.html`.
7. Content for Worlds 1 and 2. Then the remaining worlds, one world per session.
8. Sandbox polish, mobile check, accessibility pass.

## Rules

- Keep lessons short and friendly. Assume the learner has never used a terminal.
- No em dashes in any on-screen text (lessons, quizzes, Pip's lines, buttons, labels, the intro story). Use commas, full stops or hyphens instead.
- Every technical fact in a lesson must be correct for a real Linux system. If unsure, say so in your summary so I can check it.
- Keep components small and typed. No `any`.
- Do not add dependencies without saying why.

## How we work

The maintainer (Maame) reviews and merges. Claude does the GitHub work with `gh`.

- **Never commit to main directly.** Start each piece of work from an up-to-date main (`git fetch` and branch from `origin/main`), on a branch named after its issue: `feature/12-flexible-timer`, `fix/15-tab-bug`, or `docs/` or `content/` where that fits better.
- **One issue per pull request**, unless the maintainer asks to group them.
- **Before pushing the branch**, run `npm run test` and `npm run build`, and fix anything that fails.
- **Open the pull request with `gh pr create`**, with:
  - a clear title
  - what changed and why
  - screenshots for visual changes
  - how to test it (what to click and type)
  - `Closes #N` for the issue
- **Wait for CI and the Vercel preview**, then give the maintainer the pull request link and the preview link. **Never merge**: the maintainer reviews and merges.
- **Commits** are made under the maintainer's GitHub account (the local git user, pushed through `gh`), with no `Co-Authored-By` line.
- **No Claude attribution on GitHub.** Never add a `Co-Authored-By: Claude` trailer to commits, and never add "Generated with Claude Code", the robot emoji line or a link to Claude Code to pull request descriptions, issues, comments or any other text written on GitHub.
- **Issues** use the labels feature, bug, content, feedback (ideas from players), learning, accessibility, devops, accounts, good first issue and help wanted, and a milestone ("Next update", "Update after that", "Accounts (December 2026)", one per world, "Later"). When an idea comes from a player, credit them by name in the issue, but never with an `@` in front (GitHub would notify whoever owns that username).
- **main is protected** by the "Protect main" ruleset: changes go in through a pull request (0 approvals needed, as the maintainer cannot approve their own pull requests), the CI check `test-and-build` must pass, and force pushes and deleting the branch are blocked.
