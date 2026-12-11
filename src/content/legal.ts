// The text of the Privacy page (/privacy) and the Terms page (/terms).
//
// Both are plain-language drafts that describe only what the site does
// today. Every statement here was checked against the code named beside it,
// so when that code changes, change the sentence too. Nothing here names a
// law or claims that the site meets one: that is for the maintainer to have
// checked.

/** The privacy line of the footer, the settings panel and the README, word for word. */
export const PRIVACY_LINE =
  'Your progress is saved only in your browser. We count anonymous page visits to see how many people use the site.'

/** The note at the top of both pages. */
export const DRAFT_NOTE = 'This page is a plain-language draft. It has not been checked by a lawyer.'

/** The day both pages were written. Change it when the text changes. */
export const WRITTEN_ON = 'Written on 10 December 2026.'

export type LegalSection = {
  /** Used in the address, like /privacy#saved. */
  id: string
  heading: string
  /** Short paragraphs, shown first. */
  paragraphs?: string[]
  /** A list with thin dividers, shown after the paragraphs. */
  points?: string[]
  /** A closing paragraph under the list. */
  after?: string
  /** Ends the section with a link to the project on GitHub. */
  repoLink?: boolean
}

export type LegalPageId = 'privacy' | 'terms'

export type LegalPage = {
  id: LegalPageId
  path: string
  title: string
  line: string
  sections: LegalSection[]
  /** The other page, linked at the end. */
  other: { label: string; to: string }
}

export const PRIVACY: LegalPage = {
  id: 'privacy',
  path: '/privacy',
  title: 'Privacy',
  line: 'What this site keeps, where it keeps it, and what it counts.',
  other: { label: 'Read the terms', to: '/terms' },
  sections: [
    {
      id: 'short',
      heading: 'The short version',
      // SiteFooter.tsx, SettingsMenu.tsx and README.md carry the same line.
      paragraphs: [
        `The line in the footer says it: "${PRIVACY_LINE}"`,
        'Right now your progress is saved in your browser, on this device. Today the site collects no names, no contact details and no payment details, and it shows no adverts. This page will be updated before any of that changes. The rest of this page gives the details.',
      ],
    },
    {
      id: 'saved',
      heading: 'What is saved in your browser',
      // savedData.ts: every key starts with "plq." and lives in localStorage.
      paragraphs: [
        'Everything the site remembers is kept in your own browser, in its local storage. Today the site has no server of its own that could receive it.',
      ],
      points: [
        // progress.ts
        'Your progress: which levels you cleared and when, whether you have seen the intro story, secret badges, bonus XP, and whether you skipped ahead to a world.',
        // arcade/settings.ts
        'Your settings: sound, break reminder, break length, boss level timer, text size and reduce motion.',
        // arcade/highScores.ts
        'Your best score in each Break Room game.',
        // weakSpots.ts
        'Weak spots: the names of commands you made mistakes with, and how many mistakes. Names and counts only.',
        // review.ts
        'Review dates: for each command you learned, how many reviews you have done and a date.',
        // daily.ts
        'Daily Terminal: the last day you solved the puzzle and your streak.',
        // certificate.ts (the world cards use the same name)
        'The name you type for your certificate and world cards, if you type one.',
        // wardrobe.ts, supporter.ts
        'What Pip is wearing, and whether the supporter hat is unlocked.',
        // mapPreference.ts, tapPieces.ts, sudoTip.ts, returnTo.ts
        'Small choices: whether the folder map and the tap pieces are shown, whether Pip has given the sudo tip, and the address of the last page you opened here, so that Back to my quest knows where to go.',
      ],
      // Terminal history is held in memory only; supporter.ts keeps a flag, never the code.
      after:
        'The commands you type in the terminal are not saved and not sent anywhere. The same goes for your quiz answers and for a supporter code: the code is checked inside your browser, and only "unlocked" is remembered.',
    },
    {
      id: 'delete',
      heading: 'How to delete it',
      // SettingsMenu.tsx, savedData.ts (clearSavedData removes the plq. keys only).
      paragraphs: [
        'Open the settings in the top bar and choose Clear my saved data, then Yes, delete it. That removes everything in the list above from this browser.',
        "Clearing this site's data in your browser settings does the same. It also removes the offline copy of the site, which Clear my saved data leaves in place.",
      ],
    },
    {
      id: 'save-codes',
      heading: 'Save codes',
      // saveCode.ts, SaveCodeSettings.tsx
      paragraphs: [
        'Export save code in the settings shows one line of text that holds all of the saved data above, including the certificate name if you typed one. The site does not send that code anywhere. You decide where to paste it and who sees it.',
        'Import save code replaces what is saved in this browser with what the code holds, after asking you first.',
      ],
    },
    {
      id: 'visits',
      heading: 'Counting page visits',
      // PageViews.tsx, pageViews.ts
      paragraphs: [
        'The live site counts page visits with Vercel Web Analytics, to see how many people use the site. Our code gives it the address of the page being opened, like /map or the address of a level, and nothing else.',
        'An address that is not a page of the site is passed on only as /[not-found], so a mistyped address is not counted as typed. What you type in the terminal, your progress and your certificate name are not given to it.',
        "This site's own code sets no cookies, and Vercel says its Web Analytics counts visits without cookies. The counting script comes from Vercel. What it and Vercel's servers record about a visit is decided by Vercel, not by this site's code.",
        'If your browser blocks the script, the site works the same.',
      ],
    },
    {
      id: 'hosting',
      heading: 'Who serves the pages',
      // README.md and CLAUDE.md: hosted on Vercel as a static site.
      paragraphs: [
        'The site is hosted by Vercel. As with any website, opening a page sends a request from your browser to the host, so Vercel receives and answers those requests. What Vercel keeps about them is set by Vercel.',
        // global.css @font-face, index.html: no request to a font server.
        'The fonts are files of this site. No font is loaded from another company.',
      ],
    },
    {
      id: 'offline',
      heading: 'The offline copy',
      // pwa/swSource.ts, main.tsx
      paragraphs: [
        "After your first visit, the site keeps a copy of its own files in your browser's cache: the page, its scripts and styles, the fonts and the icons. That is why it opens without a connection. The copy holds none of your data, and the part of the site that makes it sends nothing itself.",
      ],
    },
    {
      id: 'embed',
      heading: 'The mini terminal on other sites',
      // embed.ts, ProgressContext.tsx, returnTo.ts, main.tsx, EmbedPage.tsx
      paragraphs: [
        'A teacher or a blogger can put a small terminal from this site on their own page. That mini terminal saves nothing in your browser and makes no offline copy. Its visits are counted under the one name /embed. The page around it belongs to someone else and follows their rules.',
      ],
    },
    {
      id: 'links',
      heading: 'Links and sharing',
      // FeedbackLink.tsx, certificate.ts (linkedInUrl), share.ts
      paragraphs: [
        'Nothing goes to another site unless you click.',
      ],
      points: [
        'The links to GitHub open GitHub in a new tab.',
        'Add to LinkedIn on the certificate page opens LinkedIn in a new tab. The link carries the title of the certificate, the number of the Pixel Linux Quest page on LinkedIn, the month and year, and the address of this site. Your name is not in it.',
        'Share opens the share sheet of your phone, or copies a short text on a computer. The text has the site address and not your name. From the sandbox it also has the command that broke the system. You choose where it goes.',
        'Save image puts a picture on your own device.',
      ],
      after: 'Once you are on another site, its own rules apply.',
    },
  ],
}

export const TERMS: LegalPage = {
  id: 'terms',
  path: '/terms',
  title: 'Terms',
  line: 'What to expect from this site, in a few short points.',
  other: { label: 'Read the privacy page', to: '/privacy' },
  sections: [
    {
      id: 'what',
      heading: 'What this is',
      paragraphs: [
        'Pixel Linux Quest is a free, open source way to learn Linux in your browser. Everything on the site today is free to use, and you can start straight away.',
      ],
    },
    {
      id: 'as-is',
      heading: 'Offered as it is',
      paragraphs: [
        'The site is made with care, but it comes with no guarantee. A lesson may hold a mistake. The site may change, be unavailable for a while, or stop.',
        // shell engine: an in-memory pretend filesystem; tryIt.ts warns that rm has no undo.
        'The terminal here is a simulation: nothing you type in it touches your computer. A real terminal is different. There, a command like rm deletes for good, so check a command before you run it on a real system.',
        // savedData.ts, saveCode.ts
        'Your progress lives only in your browser, so it can be lost, for example when the browser data is cleared. A save code from the settings is a backup you keep yourself.',
      ],
    },
    {
      id: 'certificate',
      heading: 'The certificate',
      // certificate.ts: NOT_AN_EXAM. Progress sits in the browser, so nothing checks who played.
      paragraphs: [
        'The certificate is a certificate of completion for a free, open source course. It is not an exam and not a professional qualification.',
        'Nothing on this site checks who you are. The certificate says that the levels were cleared in a browser. It cannot show who cleared them.',
      ],
    },
    {
      id: 'licences',
      heading: 'Licences',
      // README.md, "Licences".
      paragraphs: ['The project is open source. Its README gives three licences:'],
      points: [
        'The code: MIT.',
        "Lesson text, quizzes, the intro story, Pip's tips and the pixel art: CC BY-NC 4.0.",
        'The fonts: SIL Open Font Licence 1.1.',
      ],
      after: 'The full licence texts are in the project on GitHub. They are what counts, not this summary.',
      repoLink: true,
    },
    {
      id: 'names',
      heading: 'Names',
      // SiteFooter.tsx, the footer credit.
      paragraphs: [
        'This site is not affiliated with or endorsed by the Linux Foundation. Linux is a registered trademark of Linus Torvalds.',
      ],
    },
    {
      id: 'changes',
      heading: 'Changes',
      paragraphs: [
        'This page describes the site as it is today. When the site changes, this page should change too.',
      ],
    },
  ],
}

export const LEGAL_PAGES: LegalPage[] = [PRIVACY, TERMS]
