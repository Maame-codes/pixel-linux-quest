// Knowledge breaks: a short comic in the middle of a level. Not a task. In
// about one minute it tells a piece of Linux history, or shows where Linux
// is used in the real world. Spec: design-reference/knowledge-breaks/README.md.
//
// A comic is data: four panels (a picture with EITHER a caption OR one speech
// bubble), the alt text of each picture and one knowledge point. A new comic
// is a new entry here plus its pictures in src/assets/comics/, and
// `knowledgeBreak: '<id>'` on the level it belongs to. No new code.
//
// The pictures are supplied as finished 528 x 304 PNG files and are used as
// they are (a test compares them with design-reference/knowledge-breaks/scenes).
//
// EVERY CLAIM IS FACT-CHECKED LIKE A LESSON. Where each one was checked
// (read on 11 December 2026):
//
// A hobby in Helsinki
// - "Helsinki, 1991 ... a 21-year-old student": born 28 December 1969 in
//   Helsinki and enrolled at the University of Helsinki in 1988
//   (computerhistory.org/profile/linus-torvalds); his master's thesis there
//   was about Linux, so it came after 1991 (linuxfoundation.org/about/leadership);
//   the post below is sent from "Organization: University of Helsinki".
// - "In August he tells the internet about it", the newsgroup, the date and
//   the quoted words: the post "What would you like to see most in minix?",
//   Newsgroups: comp.os.minix, Date: 25 Aug 91 20:57:08 GMT, which says
//   "(just a hobby, won't be big and professional like gnu)"
//   (cs.cmu.edu/~awb/linux.history.html, and the Google Groups archive of
//   comp.os.minix). The words on the screen stop before "like gnu".
// - "most web servers": W3Techs, 11 December 2026: "Linux is used by 65.0% of
//   all the websites whose operating system we know."
//   (w3techs.com/technologies/details/os-linux)
// - "all 500 of the fastest supercomputers": TOP500 list of June 2026,
//   operating system family Linux: 500 of 500 (top500.org/statistics/list).
// - "every Android phone": "The Android kernel is based on an upstream Linux
//   Long Term Supported (LTS) kernel." (source.android.com/docs/core/architecture/kernel)
//
// It is in the car
// - "Lots of car makers build their dashboards on it" and the knowledge
//   point: Automotive Grade Linux is a "collaborative open source project
//   that is bringing together automakers, suppliers and technology companies",
//   a project at The Linux Foundation, covering "infotainment, instrument
//   cluster, heads-up-display"; its members include Toyota, Mazda, Honda,
//   Hyundai and Nissan (automotivelinux.org, /about and /about/members).
// - "Same kernel": Automotive Grade Linux is built on the Linux kernel, the
//   same kernel the course teaches.

/** A picture's file name in src/assets/comics/. */
export type ComicPicture = string

/** Narration under the picture. `speaker` is drawn in bold in front ("Pip: ..."). */
export type ComicCaption = { kind: 'caption'; text: string; speaker?: string }

/** One speech bubble at the top of the picture, on the side of the speaker. */
export type ComicBubble = { kind: 'bubble'; speaker: string; side: 'left' | 'right'; text: string }

/**
 * Real text laid over an area of the picture (a screen), in the terminal
 * font. `box` is the area in the picture's own pixels (528 x 304). The first
 * line is light grey, the others green. An empty string is an empty line.
 */
export type ComicScreen = { box: { x: number; y: number; w: number; h: number }; lines: string[] }

export type ComicPanel = {
  picture: ComicPicture
  alt: string
  words: ComicCaption | ComicBubble
  screen?: ComicScreen
}

export type Comic = {
  id: string
  /** The number of its fact card, counted in the order the comics come in the course. */
  card: number
  title: string
  panels: [ComicPanel, ComicPanel, ComicPanel, ComicPanel]
  /** The knowledge point: one or two short sentences to remember. */
  point: string
}

/** Every picture is this size, in pixels. */
export const COMIC_PICTURE = { width: 528, height: 304 } as const

export const COMICS: Comic[] = [
  {
    id: 'a-hobby-in-helsinki',
    card: 1,
    title: 'A hobby in Helsinki',
    panels: [
      {
        picture: 'room.png',
        alt: 'A bedroom at night in 1991. Snow falls outside the window. Someone sits at a desk, lit by the glow of a chunky home computer.',
        words: {
          kind: 'caption',
          text: 'Helsinki, 1991. Linus Torvalds is a 21-year-old student. He wants an operating system he can take apart and learn from.',
        },
      },
      {
        picture: 'screen.png',
        alt: 'A close-up of the computer screen, showing the message he posted.',
        words: {
          kind: 'caption',
          text: 'So he starts writing his own, at home, on his own PC. In August he tells the internet about it.',
        },
        screen: {
          box: { x: 32, y: 24, w: 464, h: 224 },
          lines: ['comp.os.minix · 25 Aug 1991', '', '"just a hobby, won\'t be big', 'and professional"'],
        },
      },
      {
        picture: 'world.png',
        alt: 'The Earth from space, with glowing lines linking it to computers all around it.',
        words: {
          kind: 'caption',
          text: 'He shares the code for free. People around the world start sending fixes and new parts.',
        },
      },
      {
        picture: 'datacentre.png',
        alt: 'Pip stands in a long room full of servers with blinking lights. A phone sits in the corner.',
        words: {
          kind: 'caption',
          speaker: 'Pip',
          text: 'Today that hobby runs most web servers, all 500 of the fastest supercomputers, and every Android phone.',
        },
      },
    ],
    point: 'Linux began in 1991 as one student\'s hobby. It grew because the code was shared.',
  },
  {
    id: 'it-is-in-the-car',
    card: 2,
    title: 'It is in the car',
    panels: [
      {
        picture: 'road.png',
        alt: 'A red car drives through green hills on a sunny day. Pip is driving and Dot is the passenger.',
        words: { kind: 'bubble', speaker: 'Dot', side: 'left', text: 'Nice screen you have in here.' },
      },
      {
        picture: 'interior.png',
        alt: 'Inside the car, seen from the back seat. A glowing screen in the middle of the dashboard shows a map.',
        words: { kind: 'bubble', speaker: 'Dot', side: 'left', text: 'Did you know it runs on Linux?' },
      },
      {
        picture: 'closeup.png',
        alt: 'A close-up of the dashboard screen showing a map route and a music player. Pip looks at it.',
        words: { kind: 'bubble', speaker: 'Pip', side: 'right', text: 'The same Linux I am learning?' },
      },
      {
        picture: 'street.png',
        alt: 'A city street at sunset with cars in different colours. Dot stands on the pavement.',
        words: {
          kind: 'bubble',
          speaker: 'Dot',
          side: 'left',
          text: 'Same kernel. Lots of car makers build their dashboards on it.',
        },
      },
    ],
    point:
      'Many car makers build their dashboard screens on Linux. A shared project called Automotive Grade Linux helps them do it.',
  },
]

export function getComic(id: string | undefined): Comic | undefined {
  return id === undefined ? undefined : COMICS.find((comic) => comic.id === id)
}

/** What a panel says, as one plain line: "Dot: Nice screen you have in here." */
export function panelText(panel: ComicPanel): string {
  const { words, screen } = panel
  const said = words.speaker ? `${words.speaker}: ${words.text}` : words.text
  if (!screen) return said
  return `${said} On the screen: ${screen.lines.filter((line) => line !== '').join(' ')}`
}
