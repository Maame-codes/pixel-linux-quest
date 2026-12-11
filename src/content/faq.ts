// The FAQ page (/faq): real questions, each with a short answer.
//
// Every answer says what the site does today, so check the code before
// changing one. Where each answer comes from:
//   free       no payment or sign-up code anywhere; README.md and CLAUDE.md
//   install    src/shell/ (the terminal is a simulation), src/content/tryIt.ts
//   progress   src/game/savedData.ts, src/components/SettingsMenu.tsx,
//              src/components/PageViews.tsx
//   move       src/game/saveCode.ts, src/components/SaveCodeSettings.tsx
//   class      src/pages/EmbedPage.tsx, README.md ("Embed a mini terminal", "Licences")
//   mistake    NEW_ISSUE_URL in src/site.ts, .github/ISSUE_TEMPLATE/
//
// An answer is a list of blocks: a paragraph (a string) or numbered steps.
// Text may use **bold** (for the name of a button or a form) and
// [link text](/page) or [link text](https://...) for a link.

import { NEW_ISSUE_URL, REPO_URL, SITE_URL } from '../site'

export type FaqBlock = string | { steps: string[] }

export type FaqEntry = {
  /** Short, lowercase: the heading's anchor is "faq-<id>". */
  id: string
  /** A real question, ending with a question mark. */
  question: string
  answer: FaqBlock[]
}

/**
 * The privacy line, word for word as in the footer, the settings panel and
 * the README. Never reword it here alone.
 */
export const PRIVACY_LINE =
  'Your progress is saved only in your browser. We count anonymous page visits to see how many people use the site.'

export const FAQ: readonly FaqEntry[] = [
  {
    id: 'free',
    question: 'Is it free?',
    answer: [
      'Yes. Pixel Linux Quest is a free, open source way to learn Linux. Everything on the site today is free to use: every lesson, every level, the sandbox and the Break Room.',
      `The code is open too: you can read it [on GitHub](${REPO_URL}).`,
    ],
  },
  {
    id: 'install',
    question: 'Do I need Linux installed?',
    answer: [
      'No. You type your commands in a pretend terminal that runs inside the page. It is a small imitation of a Linux shell written for this site, with pretend files and folders, so there is nothing to install and nothing on your real computer is changed.',
      'When you want to try a real terminal, [Try it on a real computer](/try/1) shows how to open one on Windows, macOS and Linux.',
    ],
  },
  {
    id: 'progress',
    question: 'Where is my progress kept?',
    answer: [
      'Right now your progress is saved in your browser, on this device. It is not kept on a server, so another browser or another device starts empty.',
      `The privacy line at the bottom of the page says it in two sentences: "${PRIVACY_LINE}" The page visits are counted without cookies, and what you type in the terminal is not sent anywhere.`,
      "To delete what is saved, open Settings (the gear button at the top of the page) and choose **Clear my saved data**. It asks once, then deletes your progress, XP, badges, high scores, settings, weak spots, review dates, Pip's outfit, certificate name and daily streak from this browser.",
    ],
  },
  {
    id: 'move',
    question: 'How do I move my progress to another device?',
    answer: [
      'With a save code: one line of text, starting with PLQ1, that holds everything saved in your browser.',
      {
        steps: [
          'On the device that has your progress, open Settings (the gear button at the top of the page) and choose **Export save code**.',
          'Choose **Copy**, then get the code to your other device any way you like, for example in a note or a message to yourself.',
          'On the other device, open Settings and choose **Import save code**.',
          'Paste the code and choose **Check code**. The page says how many cleared levels the code holds. Choose **Yes, replace it** to load it.',
        ],
      },
      'Loading a code replaces everything saved in that browser, and it cannot be undone. The device you copied from keeps its own progress. The two do not stay in step afterwards: a code is a copy from the moment you made it.',
      'You carry the code yourself. Nothing is sent to a server.',
    ],
  },
  {
    id: 'class',
    question: 'Can I use it in class?',
    answer: [
      "Yes. Everything on the site today is free to use, and students can start straight away in a web browser, with nothing to install. Each student's progress is saved in their own browser, so you cannot see it from your computer, and a browser that several students share holds one save for all of them.",
      `You can also put a mini terminal with one practice task in a page of your own. The README has the snippet to copy: [Embed a mini terminal](${REPO_URL}#embed-a-mini-terminal). The mini terminal saves nothing in the reader's browser.`,
      `The lesson text, the quizzes and the pixel art are under the CC BY-NC 4.0 licence: you may share and adapt them with credit ("Pixel Linux Quest", ${SITE_URL}), but not sell them or use them commercially. The code is under the MIT licence. The details are in the [Licences section of the README](${REPO_URL}#licences).`,
    ],
  },
  {
    id: 'mistake',
    question: 'How do I report a mistake?',
    answer: [
      `Open an issue on GitHub: [report a mistake](${NEW_ISSUE_URL}). You need a GitHub account for that.`,
      'Pick **Lesson correction** for a Linux fact, quiz answer, hint or piece of text that is wrong or unclear. The form asks where it is, what it says now, what it should say and how you know. Pick **Bug report** when something on the site is broken or looks wrong.',
      'The same link is at the bottom of every page and in Settings, as "Suggest an idea / Report a bug".',
    ],
  },
]
