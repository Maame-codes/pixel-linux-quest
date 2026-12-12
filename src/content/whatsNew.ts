// What's new: the updates learners can see, newest first.
//
// To add one when a feature ships: put a new entry at the TOP of the list,
// with the UTC date the feature went live (the day its pull request was
// merged), a short title and one or two plain sentences written for a
// learner. `to` and `toLabel` (always together) link to a page of the site.
// Leave out what a learner does not see. No dashes, no names of people.
// whatsNew.test.ts checks the dates, the order and the links.

export type WhatsNewEntry = {
  /** The UTC day it went live, as YYYY-MM-DD. */
  date: string
  title: string
  /** One or two plain sentences. */
  text: string
  /** A page of this site to try it on, starting with a slash. */
  to?: string
  /** The words of that link, like "Open the Break Room". */
  toLabel?: string
}

export const WHATS_NEW: WhatsNewEntry[] = [
  {
    date: '2026-12-12',
    title: 'Getting Help is now hands-on',
    text: 'Six tasks and a final challenge on helping yourself: manual pages with man, quick help with --help, how to read a usage line, help and type for commands built into the shell, and history. New in the terminal: man -k and apropos, which find a command when you only know what you want to do. If you had already cleared the level, it stays cleared.',
    to: '/spellbook',
    toLabel: 'Find man and apropos in the spellbook',
  },
  {
    date: '2026-12-12',
    title: 'Dig a Folder is now hands-on',
    text: 'Five tasks and a final challenge on making things: mkdir and touch, the errors "File exists" and "No such file or directory", mkdir -p for a whole path at once, and names with a space in them. The terminal now shows such a name in quotes, as a real one does. If you had already cleared the level, it stays cleared.',
    to: '/sandbox',
    toLabel: 'Try a name with a space in the sandbox',
  },
  {
    date: '2026-12-12',
    title: 'Finding Your Way is now hands-on',
    text: 'Five tasks and a final challenge on paths: the root, absolute and relative paths, your home folder and the ~ shortcut, and one rule to tell where a path starts. In the last task you follow the paths in a ticket to find out why a shop shows no opening hours. If you had already cleared the level, it stays cleared.',
    to: '/syllabus',
    toLabel: 'Look it up in the syllabus',
  },
  {
    date: '2026-12-12',
    title: 'First Commands is now hands-on',
    text: 'The first level of the Command Caves is rebuilt as five tasks and a final challenge. You learn to read the prompt, tell a command from its options and arguments, use ls -l, ls -a and ls -la, and read the errors a typo gives you. If you had already cleared it, it stays cleared.',
    to: '/cheatsheet/2',
    toLabel: 'See the Command Caves cheat sheet',
  },
  {
    date: '2026-12-12',
    title: 'How a System Boots is now hands-on',
    text: 'You follow a boot from the power button to the login prompt, by reading what each stage leaves behind on a running system. In the last task you find out why a web shop did not come back after a restart. If you had already cleared the level, it stays cleared.',
    to: '/map',
    toLabel: 'Find it on the map',
  },
  {
    date: '2026-12-12',
    title: 'What is Linux? is now hands-on',
    text: 'The first level is rebuilt as five tasks in the terminal and a final challenge. You ask a real kernel its name, read the licence of the Linux code and find out why a web shop was slow. If you had already cleared it, it stays cleared.',
    to: '/level/w1-l1-what-is-linux',
    toLabel: 'Play What is Linux?',
  },
  {
    date: '2026-12-11',
    title: 'Two levels are now hands-on: Distro Families and Moving Around',
    text: 'Both are rebuilt as five tasks in the terminal and a final challenge. You read a little, type a lot, and answer questions by running commands. Moving Around also teaches cd - for jumping back. If you had already cleared them, they stay cleared.',
    to: '/syllabus',
    toLabel: 'See it in the syllabus',
  },
  {
    date: '2026-12-11',
    title: 'Knowledge breaks',
    text: 'A short comic now sits in the middle of two levels. What is Linux? tells how Linux began as a hobby in Helsinki, and Distro Families shows where you meet Linux in a car. Each takes about a minute.',
    to: '/level/w1-l1-what-is-linux',
    toLabel: 'Open What is Linux?',
  },
  {
    date: '2026-12-11',
    title: 'Settings have their own page',
    text: 'The gear at the top now opens a settings page with everything in four groups. From a level, Back to the level puts you where you were.',
    to: '/settings',
    toLabel: 'Open the settings',
  },
  {
    date: '2026-12-11',
    title: 'A new first page',
    text: 'The first page now shows how the site works in three steps and the whole journey, world by world, with a small terminal to try straight away.',
    to: '/',
    toLabel: 'See the first page',
  },
  {
    date: '2026-12-11',
    title: 'A new About page',
    text: 'The About page has been rewritten: why the site was created, what we believe and how it is made.',
    to: '/about',
    toLabel: 'See the new About page',
  },
  {
    date: '2026-12-11',
    title: 'A new look for headings',
    text: 'Headings, small labels and numbers use a new, easier to read font. The pixel lettering now stays on the Pixel Linux Quest logo.',
  },
  {
    date: '2026-12-11',
    title: 'Updates apply themselves',
    text: 'A new version of the site now loads by itself when you are not in the middle of something. In a level, a puzzle or a game it waits until you finish.',
  },
  {
    date: '2026-12-10',
    title: 'Stuck? Show me',
    text: 'After three tries on a terminal task, a Show me link appears with the command to type and one line on why it works. You still type it yourself, and it costs no XP.',
  },
  {
    date: '2026-12-10',
    title: 'An About page',
    text: 'Why the site was created, how it is made and how you can help.',
    to: '/about',
    toLabel: 'Read the About page',
  },
  {
    date: '2026-12-10',
    title: 'World cards with a look of their own',
    text: 'Each world card now has its own colours and landmark, and you can put your name on it. View card under a world badge opens a card again.',
    to: '/badges',
    toLabel: 'Go to your badges',
  },
  {
    date: '2026-12-10',
    title: 'A mini terminal for other websites',
    text: 'Teachers and bloggers can now put a small terminal with one task on their own page. It saves nothing.',
  },
  {
    date: '2026-12-09',
    title: 'A new look for the whole site',
    text: 'The map is now a trail of six islands under a night sky, with a new top menu and cleaner pages everywhere.',
    to: '/map',
    toLabel: 'See the map',
  },
  {
    date: '2026-12-09',
    title: "A new Break Room game: Pip's Fishing",
    text: 'The calm one. Pip sits by a hole in the ice and you hook what nibbles. Nothing can be lost.',
    to: '/break',
    toLabel: 'Open the Break Room',
  },
  {
    date: '2026-12-09',
    title: 'A certificate of completion',
    text: 'Clear every level of every open world, type your name and save your certificate as a picture. It is a certificate of completion, not an exam.',
    to: '/certificate',
    toLabel: 'See the certificate page',
  },
  {
    date: '2026-12-09',
    title: "Pip's wardrobe",
    text: 'World badges now unlock hats and a scarf for Pip. Pick one on the badges page and Pip wears it across the site.',
    to: '/badges',
    toLabel: "Open Pip's wardrobe",
  },
  {
    date: '2026-12-09',
    title: 'The command spellbook, and help in the terminal',
    text: 'The spellbook lists the commands, with an example for each one you have unlocked, and you can print it. In the terminal, every command now answers to --help, and explain tells you what each part of a command line does.',
    to: '/spellbook',
    toLabel: 'Open the spellbook',
  },
  {
    date: '2026-12-09',
    title: 'Review: commands come back before you forget them',
    text: 'A command you learned returns for a quick task after one day, then three, then seven. The map tells you when a review is due.',
    to: '/review',
    toLabel: 'Go to Review',
  },
  {
    date: '2026-12-09',
    title: 'Daily Terminal: its own puzzles and a result to share',
    text: 'The daily puzzle now comes from its own set of island puzzles that need only the first commands. Once solved, you can share your result without giving the answer away.',
    to: '/daily',
    toLabel: "Play today's puzzle",
  },
  {
    date: '2026-12-09',
    title: 'Predict, then run',
    text: 'In some terminal tasks Pip now asks what you think will happen before you run the command. It is not graded, and afterwards Pip shows the line that gives the answer.',
  },
  {
    date: '2026-12-09',
    title: 'A new kind of level: spot the mistake',
    text: 'You see a short terminal session where a command failed, and you pick what went wrong. What Went Wrong? in File Forest is the first one.',
  },
  {
    date: '2026-12-09',
    title: 'Tap to build commands on phones',
    text: 'On a touch screen, a row under the terminal offers commands, options and file names to tap, so there is less to type.',
  },
  {
    date: '2026-12-09',
    title: 'Install it as an app and play offline',
    text: 'After your first visit the site opens without a connection, and the settings panel can install it as an app where the browser allows it.',
  },
  {
    date: '2026-12-09',
    title: 'Text size and Reduce motion',
    text: 'Two new settings: text in Normal, Large or Extra large, and a switch that stops the animations.',
  },
  {
    date: '2026-12-09',
    title: 'Try it on a real computer',
    text: 'A page for each open world on how to open a real terminal on Windows, macOS and Linux, which commands are safe to try there, and what to watch out for.',
    to: '/try/1',
    toLabel: 'Read Try it for real',
  },
  {
    date: '2026-12-09',
    title: 'A roadmap',
    text: 'See where the site is going: the Linux path first, then the DevOps Engineer and SRE roadmaps. There are no dates.',
    to: '/roadmap',
    toLabel: 'Read the roadmap',
  },
  {
    date: '2026-12-09',
    title: 'Small joys: a level clear party, a ghost player and pipsay',
    text: 'Clearing a level now brings confetti and a dancing Pip. On the title screen a ghost player types a first command for you, and in any terminal pipsay makes Pip say your words.',
    to: '/sandbox',
    toLabel: 'Try pipsay in the sandbox',
  },
  {
    date: '2026-12-09',
    title: 'Build a level',
    text: 'Want to write a level for the site? Fill in a form and it gives you the files to send in.',
    to: '/builder',
    toLabel: 'Open the level builder',
  },
  {
    date: '2026-12-08',
    title: 'The Daily Terminal',
    text: 'One short terminal puzzle a day, the same for everyone, with a streak for the days in a row you solve it.',
    to: '/daily',
    toLabel: 'Open the Daily Terminal',
  },
  {
    date: '2026-12-08',
    title: 'Explain a Command',
    text: 'Type a command line and see what each part of it does. Nothing is run.',
    to: '/explain',
    toLabel: 'Open Explain a Command',
  },
  {
    date: '2026-12-08',
    title: "Pip's glossary",
    text: 'Linux words in plain English, with a search box. Bold words in lessons link straight to their meaning.',
    to: '/glossary',
    toLabel: 'Open the glossary',
  },
  {
    date: '2026-12-08',
    title: 'Recaps',
    text: 'Every level now ends with a You learned card, and the Recaps page keeps the recap of each level you have cleared.',
    to: '/recap',
    toLabel: 'Read your recaps',
  },
  {
    date: '2026-12-08',
    title: 'Skip ahead',
    text: 'Know the basics already? Pass a short test on the map to open Command Caves or File Forest without clearing the worlds before it.',
    to: '/map',
    toLabel: 'Go to the map',
  },
  {
    date: '2026-12-08',
    title: 'Save codes',
    text: 'The settings panel can turn your progress into one line of text. Paste it in another browser to carry on there.',
  },
  {
    date: '2026-12-08',
    title: 'World complete cards',
    text: 'Finishing the last level of a world now shows a card with the world, your XP and the date, to save as a picture or share.',
  },
  {
    date: '2026-12-08',
    title: 'A break timer you can change',
    text: 'In the Break Room you can make your break longer or shorter, or switch the timer off.',
    to: '/break',
    toLabel: 'Go to the Break Room',
  },
  {
    date: '2026-12-08',
    title: 'A terminal that works better on phones and with screen readers',
    text: 'Touch screens get keys for the previous command, the next command and cancelling a line. Screen readers now read out what each command prints.',
  },
  {
    date: '2026-12-08',
    title: 'Counting visits, and nothing else',
    text: 'The site now counts anonymous page visits, with no cookies, to see how many people use it. Your progress still stays only in your browser.',
  },
  {
    date: '2026-11-20',
    title: 'World 3: File Forest',
    text: 'Copy, move and delete files, read logs, find lost files and set permissions, then face the first timed boss level.',
    to: '/map',
    toLabel: 'Find File Forest on the map',
  },
  {
    date: '2026-11-20',
    title: 'Practice your weak spots',
    text: 'The site notices which commands trip you up and offers a quick practice round for them. It remembers only the command names, not what you typed.',
  },
  {
    date: '2026-11-20',
    title: 'Break settings, and a sandbox with real permissions',
    text: 'You can now choose how often Pip suggests a break and how long it lasts. In the sandbox, deleting everything without sudo now removes only your own files, as on real Linux.',
    to: '/sandbox',
    toLabel: 'Open the sandbox',
  },
  {
    date: '2026-11-18',
    title: 'The Break Room',
    text: 'A pixel arcade for a short rest, with three games: Packet Snake, Bug Smash and Bit Breaker. Pip suggests a break when you have been learning for a while.',
    to: '/break',
    toLabel: 'Visit the Break Room',
  },
  {
    date: '2026-11-18',
    title: 'The Break It sandbox',
    text: 'A pretend Linux system with no tasks, where you can try any command and even destroy everything, then press Reset.',
    to: '/sandbox',
    toLabel: 'Break things in the sandbox',
  },
  {
    date: '2026-11-18',
    title: 'A folder map, Tab, and Pip explains mistakes',
    text: 'A live map next to the terminal shows the folders and where you are. Tab finishes names for you, and when a command fails Pip explains the error in plain words.',
  },
  {
    date: '2026-11-18',
    title: 'The first version',
    text: 'Penguin Island and Command Caves, with lessons, quizzes and a pocket terminal, the story of how Linux began, the world map, XP and badges.',
    to: '/intro',
    toLabel: 'Watch the story',
  },
]
