# Knowledge breaks: design reference

A knowledge break is a short comic in the middle of a level. It is not a task. It tells a
piece of Linux history, or shows where Linux is used in the real world, in about one minute.

Folders:
- `scenes/`    the finished pictures, 528 x 304 PNG. Use these files as they are. Do not redraw them.
- `reference/` how the finished page should look on desktop (1280) and phone (390).

## Layout rules

- The break is its own step in the level. The progress bar shows it as a yellow
  "Knowledge break" chip between two task numbers.
- Heading (Chakra Petch), then "Level N · Level name · about 1 minute".
- Four numbered panels. Two per row on desktop, one per row on phone.
- A panel is one picture with EITHER a caption under it (narration) OR one speech bubble on it.
  Never both, and never more than one bubble.
- Panel number: small yellow tag in the bottom-left corner of the picture.
- Speech bubble: white, 3px dark border, 17px Atkinson Hyperlegible, stepped pixel tail,
  sits at the top of the picture, on the side of the speaker.
- Pictures use `image-rendering: pixelated`, have width and height set, and scale to the panel width.
- Under the panels: a "Knowledge point" box (yellow border, star icon), one sentence to remember.
- Bottom row: "Read as text" link, "Next: ..." note, and the page's one yellow button,
  "Back to the lesson".
- "Read as text" swaps the panels for the same words as a plain numbered list.
- Every picture has the alt text given below.
- No em dashes or en dashes anywhere.

## Comic 1: "A hobby in Helsinki"  (level: What Is Linux?)

| Panel | Picture | Words | Alt text |
|---|---|---|---|
| 1 | room.png | Caption: Helsinki, 1991. Linus Torvalds is a 21-year-old student. He wants an operating system he can take apart and learn from. | A bedroom at night in 1991. Snow falls outside the window. Someone sits at a desk, lit by the glow of a chunky home computer. |
| 2 | screen.png | Caption: So he starts writing his own, at home, on his own PC. In August he tells the internet about it. | A close-up of the computer screen, showing the message he posted. |
| 3 | world.png | Caption: He shares the code for free. People around the world start sending fixes and new parts. | The Earth from space, with glowing lines linking it to computers all around it. |
| 4 | datacentre.png | Caption: **Pip:** Today that hobby runs most web servers, all 500 of the fastest supercomputers, and every Android phone. | Pip stands in a long room full of servers with blinking lights. A phone sits in the corner. |

Panel 2 has real text laid over the screen area of the picture, in IBM Plex Mono, green (#a7f070),
first line light grey (#c5d2db):

    comp.os.minix · 25 Aug 1991

    "just a hobby, won't be big
    and professional"

Knowledge point: Linux began in 1991 as one student's hobby. It grew because the code was shared.

## Comic 2: "It is in the car"  (level: Distro Families)

| Panel | Picture | Words | Alt text |
|---|---|---|---|
| 1 | road.png | Dot (bubble, top left): Nice screen you have in here. | A red car drives through green hills on a sunny day. Pip is driving and Dot is the passenger. |
| 2 | interior.png | Dot (bubble, top left): Did you know it runs on Linux? | Inside the car, seen from the back seat. A glowing screen in the middle of the dashboard shows a map. |
| 3 | closeup.png | Pip (bubble, top right): The same Linux I am learning? | A close-up of the dashboard screen showing a map route and a music player. Pip looks at it. |
| 4 | street.png | Dot (bubble, top left): Same kernel. Lots of car makers build their dashboards on it. | A city street at sunset with cars in different colours. Dot stands on the pavement. |

Knowledge point: Many car makers build their dashboard screens on Linux. A shared project called
Automotive Grade Linux helps them do it.

## Characters

- Pip: the mascot, wearing the blue bobble hat.
- Dot: a second penguin with a green striped scarf. Dot already knows Linux and explains things.

## Facts to check before this ships

Every claim below must be confirmed against a primary source and listed in the PR:
- Linus Torvalds was a 21-year-old student in Helsinki in 1991.
- He announced the project on the comp.os.minix newsgroup on 25 August 1991, and the quoted words are exact.
- Linux runs most web servers. (Find a current, named source, or soften the wording.)
- All 500 systems on the TOP500 supercomputer list run Linux.
- Android is built on the Linux kernel.
- Many car makers build dashboard systems on Linux, and Automotive Grade Linux is a shared project for this.
If a claim cannot be confirmed, change the words to what the source supports. Do not ship it unverified.
