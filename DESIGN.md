---
name: Kevin Trujillo Portfolio
description: A working whiteboard where one red event travels Kevin's stack.
colors:
  board: "#f3f4f1"
  board-2: "#e8eae5"
  ink: "#1c1c1c"
  ink-2: "#474a48"
  ink-3: "#6b6e6c"
  ink-ghost: "rgba(28, 28, 28, 0.05)"
  blue: "#1f4fb8"
  blue-ink: "#ffffff"
  red: "#c3322a"
  green: "#23714a"
  highlight: "rgba(253, 222, 84, 0.72)"
  paper: "#ffffff"
  paper-ink: "#1c1c1c"
  note-yellow: "#fde98b"
  note-mint: "#c9efd7"
  note-pink: "#f8d3dc"
  note-blue: "#d7e3fb"
  tape: "rgba(232, 222, 190, 0.78)"
  board-dark: "#0f1316"
  board-2-dark: "#151a1e"
  ink-dark: "#eceeea"
  ink-2-dark: "#b6bbb8"
  ink-3-dark: "#8f9592"
  ink-ghost-dark: "rgba(236, 238, 234, 0.035)"
  blue-dark: "#6cb4ff"
  blue-ink-dark: "#0b1116"
  red-dark: "#ff6b5e"
  green-dark: "#5be39a"
  highlight-dark: "rgba(255, 226, 92, 0.3)"
  paper-dark: "#ecebe6"
  note-yellow-dark: "#e9d36f"
  note-mint-dark: "#a9dcbc"
  note-pink-dark: "#e4b3c0"
  note-blue-dark: "#b5c8ee"
  tape-dark: "rgba(210, 200, 170, 0.55)"
typography:
  display:
    fontFamily: "Archivo Variable, Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(3.6rem, 9.2vw, 6rem)"
    fontWeight: 800
    lineHeight: 0.92
    letterSpacing: "-0.04em"
  headline:
    fontFamily: "Archivo Variable, Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(2.25rem, 5vw, 3.75rem)"
    fontWeight: 800
    lineHeight: 1
    letterSpacing: "-0.04em"
  title:
    fontFamily: "Archivo Variable, Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "2.25rem"
    fontWeight: 800
    lineHeight: 1.11
    letterSpacing: "-0.03em"
  body-lead:
    fontFamily: "Archivo Variable, Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 400
    lineHeight: 1.625
  body:
    fontFamily: "Archivo Variable, Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: 1.625
  label:
    fontFamily: "Archivo Variable, Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 600
    lineHeight: 1
  label-sm:
    fontFamily: "Archivo Variable, Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 600
  hand:
    fontFamily: "Kalam, Segoe Print, cursive"
    fontSize: "1.125rem"
    fontWeight: 700
    lineHeight: 1.25
rounded:
  none: "0px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  full: "9999px"
spacing:
  gutter: "20px"
  gutter-wide: "32px"
  thread-gutter: "22px"
  cluster: "12px"
  lead: "20px"
  block: "56px"
  section: "112px"
  section-wide: "144px"
components:
  button-primary:
    backgroundColor: "{colors.blue}"
    textColor: "{colors.blue-ink}"
    typography: "{typography.label}"
    rounded: "{rounded.md}"
    padding: "12px 18px"
    height: "46px"
  button-primary-hover:
    backgroundColor: "color-mix(in srgb, #1f4fb8 88%, #1c1c1c)"
  button-primary-dark:
    backgroundColor: "{colors.blue-dark}"
    textColor: "{colors.blue-ink-dark}"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.md}"
    padding: "12px 18px"
    height: "46px"
  button-ghost-hover:
    backgroundColor: "color-mix(in srgb, #1c1c1c 5%, transparent)"
  button-compact:
    rounded: "{rounded.md}"
    padding: "10px 14px"
    height: "40px"
  icon-button:
    textColor: "{colors.ink-2}"
    rounded: "{rounded.md}"
    size: "40px"
  tag:
    backgroundColor: "color-mix(in srgb, #1f4fb8 10%, transparent)"
    textColor: "{colors.blue}"
    typography: "{typography.label-sm}"
    rounded: "{rounded.sm}"
    padding: "6px 10px"
  nav-bar:
    backgroundColor: "color-mix(in srgb, #f3f4f1 84%, transparent)"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    padding: "8px 8px 8px 20px"
    width: "1120px"
  paper-sheet:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.paper-ink}"
    rounded: "{rounded.none}"
    padding: "32px"
  sticky-note:
    backgroundColor: "{colors.note-yellow}"
    textColor: "{colors.paper-ink}"
    rounded: "{rounded.none}"
    padding: "20px"
  toon-avatar:
    width: "520px"
  magnet-pin:
    backgroundColor: "{colors.blue}"
    rounded: "{rounded.full}"
    size: "28px"
  thread-dot:
    backgroundColor: "{colors.red}"
    rounded: "{rounded.full}"
    size: "12px"
---

# Design System: Kevin Trujillo Portfolio

## Overview

**Creative North Star: "The Working Whiteboard"**

The site is a whiteboard in use, not a gallery of cards. Everything sits on one continuous board surface, a daylit whiteboard by day and a glass lightboard by night, and every element is one of three things: printed (Archivo), written with a marker (Kalam and hand-drawn rough.js strokes), or a physical object stuck to the board (paper sheets, sticky notes, tape, round magnets), with Kevin's toon self standing in front of it. A single red marker line, the event thread, draws itself down the page as the visitor scrolls, with a red dot riding its tip. Sections only place anchors for it; the pinned Experience scene takes the dot over and hands it back.

Density is low and the pacing is generous: one 1200px column, 112px to 160px of open board between sections, and few objects, each carrying one specific fact. Motion is scroll-led and physical: strokes draw themselves, notes get slapped on and settle at a tilt, sheets swing in from their magnets, the hero name rises out of a mask. UI transitions use one strong ease-out curve; scroll scenes are scrubbed so the reader controls the pace. Under reduced motion everything collapses to the finished board, fully drawn and fully readable.

The world refuses the dark portfolio template of a glowing avatar on a black stage with glowing cards. Kevin's toon self stands in front of the board, lit like a vinyl toy, and a chibi version of him walks beside the red line. At night the board becomes a glass lightboard lit from its top edge by an LED rail, and only marker ink glows; paper, notes and controls stay matte. Two boards, one world: the same markers, papers and notes exist in both themes.

**Key Characteristics:**
- One flat board surface with a faint sheen and half-erased ghost marks; sections never get their own background.
- Four marker inks (black, blue, red, green) plus paper materials (white paper, four sticky-note colors, tape, highlighter).
- Printed type in Archivo extra bold with tight tracking; handwriting in Kalam for short annotations only.
- Hand-drawn rough.js strokes with fixed seeds, revealed by drawing, never by fading.
- Square-cornered paper objects tilted within 3 degrees, resting on soft downward shadows.
- The red event thread and its dot as the signature device, with mini Kevin, a chibi of the same avatar, walking beside its tip on wide screens.
- A complete static board under reduced motion, not a missing one.

## Colors

A whiteboard's palette: a cool off-white board, near-black ink, three marker colors and a small set of paper materials, mirrored by a glass lightboard where the same markers glow.

### Primary
- **Marker Blue** (#1f4fb8 by day, #6cb4ff by night): the action ink. Fills the primary button (with white text by day and near-black #0b1116 by night), draws the focus ring, colors tags and Verify links, and writes the Experience timeline and its dates. If something acts when clicked, its color comes from here.

### Secondary
- **Event Red** (#c3322a by day, #ff6b5e by night): the route and the marks around proof. The event thread and its dot, the hero name underline, the active nav underline, architecture arrows and the AWS cloud, certification rings, the contact board frame, the dash bullets on job sheets, the text caret. It is a stroke and dot color.

### Tertiary
- **Marker Green** (#23714a by day, #5be39a by night): the margin note. The hero note and its arrow, the diploma ring, the pushed-event arrow in the polling sketch, the AI node in the architecture diagram. Used sparingly, for annotations that add a fact.

### Neutral
- **Daylight Board** (#f3f4f1) and **Glass Lightboard** (#0f1316): the page background, one surface for the whole page.
- **Board Shade** (#e8eae5 by day, #151a1e by night): recessed areas such as the magnet pit floor (at 70%) and empty media frames.
- **Marker Black** (#1c1c1c by day, #eceeea by night): headings, body copy on the board, the ghost button ring (at 40%), black magnets.
- **Faded Marker** (#474a48 by day, #b6bbb8 by night): leads, secondary text, nav links and icon buttons at rest.
- **Dry Marker** (#6b6e6c by day, #8f9592 by night): the footer, pending-slot sketches, the faint scaffolding a diagram draws over. The lightest text tone (4.67:1 on the daylight board), so nothing readable goes lighter.
- **Ghost Ink** (ink at 5% by day, 3.5% by night): erased residue on the board. Never for anything that must be read.
- **Paper White** (#ffffff by day, #ecebe6 by night) with **Paper Ink** (#1c1c1c in both themes): job sheets and certification discs.
- **Sticky Notes** (yellow #fde98b, mint #c9efd7, pink #f8d3dc, blue #d7e3fb, each a deeper shade by night): fact notes, stack groups, course links and the architecture side notes, assigned in the rotation yellow, mint, pink, blue.
- **Masking Tape** (rgba(232, 222, 190, 0.78) by day, rgba(210, 200, 170, 0.55) by night): the strips that hold project media.
- **Highlighter Yellow** (rgba(253, 222, 84, 0.72) by day, rgba(255, 226, 92, 0.3) by night): text selection and the band behind marked phrases. By night the band becomes a thin bright stroke under the line and the marked words glow warm.

### Named Rules
**The Four Markers Rule.** Every ink on the board is black, blue, red or green. Anything else that carries color is a material (paper, sticky note, tape, highlighter), never a fifth ink. Brand logos on the stack magnets are drawn in white on marker colors, never in brand colors.

**The Blue Acts, Red Travels Rule.** Blue is the only color of action: the primary fill, the focus ring, tags and links. Red draws the route and circles the proof. Red never fills a button, a card or a background; its only fills are small round things (the thread dot, magnets).

**The Paper Stays Paper Rule.** Paper and sticky notes stay light in both themes, so text on them is always Paper Ink or a fixed dark gray, never a theme ink that turns light at night.

**The Marker Text Contrast Rule.** On the daylight board red (#c3322a) measures 4.99:1 and green (#23714a) 5.38:1, so both pass AA as text at any size; they were darkened from #d23a2e and #2a7f50 for exactly that reason. Any new marker color has to clear 4.5:1 on #f3f4f1 before it carries words.

## Typography

**Display Font:** Archivo Variable (with Archivo, ui-sans-serif, system-ui, sans-serif)
**Body Font:** Archivo Variable (same stack)
**Label/Mono Font:** Kalam 400 and 700 (with Segoe Print, cursive) for handwriting; there is no mono face.

**Character:** A grotesque printed extra bold with tight tracking does the talking, like a sheet pinned to the board; Kalam is the person at the board, adding dates, captions and margin notes in marker. The pairing works because print and hand never imitate each other.

### Hierarchy
- **Display** (800, clamp(3.6rem, 9.2vw, 6rem), 0.92, -0.04em): the hero name only, set on two lines, with the red marker underline that becomes the thread. The closing contact title shares this role at clamp(2.75rem, 8vw, 6rem) with 0.95 leading and -0.045em tracking.
- **Headline** (800, clamp(2.25rem, 5vw, 3.75rem), 1, -0.04em): section headings. The architecture heading tops out a step lower (3.5rem, 20ch max). The manifesto statement is the one bold (700) paragraph at headline scale: clamp(2rem, 4.6vw, 3.75rem), 1.08 leading, -0.035em, 22ch max.
- **Title** (800, 2.25rem, 1.11, -0.03em): company names on job sheets (1.875rem on phones), project names and architecture step titles (fluid up to 2.4rem at 1.04 leading).
- **Body lead** (400, 1.125rem, 1.625): section leads and the hero line in Faded Marker, capped between 34ch and 48ch; the hero and contact lines step up to 1.25rem from 640px.
- **Body** (400, 0.9375rem, 1.625): job bullets, stack lists, course names, the small print on paper (16px on job sheets from 640px).
- **Label** (600, 0.9375rem, 1): buttons. Label small (600, 0.8125rem) serves tags and the ES/EN switch; nav links are 0.875rem at regular weight.
- **Hand** (Kalam 700, 1.125rem, 1.25): annotations, note labels, dates and captions. Kalam runs from 12px (fluid diagram labels at their floor) to 26px (dates and pending-slot labels): 700 for anything that annotates, 400 for captions and quiet metadata such as job places and the stack hint.

### Named Rules
**The Print and Hand Rule.** Archivo prints everything a reader must parse: section headings, body copy, buttons, links, names. Kalam only writes what a person would scribble on a board: dates, captions, note labels, diagram labels and short margin notes. Never more than a phrase, never a section heading, never a paragraph.

**The Plain Punctuation Rule.** Visible copy uses plain punctuation only: no em dashes, en dashes, curly quotes, ellipsis characters, arrow characters or middle dots. Ranges are written in words ("ago 2021 a ene 2022"); arrows are drawn with the marker or come from the icon set, never typed.

**The 12px Floor Rule.** No text renders below 12px. Fluid diagram labels clamp at 12px and disappear on diagrams narrower than 520px rather than shrink further; running text stays at 15px or more.

## Layout

One centered column, 1200px max (the contact board 1100px, the nav 1120px), with 20px side gutters on phones and 32px from 640px. Section heads are left aligned: a heading plus an optional lead below it, capped near 46ch. The only centered composition is the closing contact board.

The side gutters are the thread's lane. Thread anchors sit 10px from the screen edge on phones and 22px outside the content column from 640px, and content stays out of that lane. The thread is layered under every section, so where it crosses the column it passes through open board or behind objects, never over text; only mini Kevin sits above the content, and it keeps to the margin on the outer side of the tip.

Vertical rhythm: each section opens with 112px of board on phones and 144px to 160px from 640px; 20px from heading to lead; 56px from lead to content (64px before the certificate grid, 80px to 96px before the fact notes); 12px between buttons in a row and 8px between tags.

Grids are few and loose. The hero centers Kevin's name, printed huge, with his toon avatar under it; from 1024px the name is one line above his head (min(8.2vw, 13vh)) and the avatar is no taller than leaves his hair under it, the lead at his left and the buttons at his right, level with his waist. Below 1024px he stands right under the name instead (80vw, at most 420px), the top of his hair just under the red underline, so the whole name reads on a phone, and the lead and buttons follow below him, never over him; leaving the hero he rises only 24px there (70px from 1024px), so his head never climbs over the name while it is on screen. Fact notes go 2 then 4 columns; stack notes sit 2 across beside the magnet pit (0.95fr to 1.05fr); certificates run 2, 3 and 5 columns at 0, 640 and 1024px; the projects turn on a ring of screens around a cylinder, one in front at a time with its neighbours seen at an angle, and under it the front project's text at 1fr to 1.05fr from 1024px with its six stills 3 across.

One scene pins. Experience pins a full-height horizontal pan: job sheets hang from a blue marker timeline that draws up to a red dot riding at 60% of the screen width. Before the pin the thread ends at a gap anchor and the scene takes the dot; the thread resumes after it. Architecture does not pin: it is a six-step carousel (prev and next buttons, step dashes, the left and right arrow keys, a sideways swipe on touch) that plays the diagram to each step while the page scrolls freely. The thread's tip rides at 62% of the viewport height.

Breakpoints are Tailwind's (640, 768, 1024, 1280px). The traveling mini Kevin and the contact margin note appear only from 1280px (below it a smaller mini Kevin rides the right screen edge); the nav collapses to a menu below 1024px. Below 1024px the Architecture diagram sits above the step card; the card area keeps the height of the tallest card, so changing step never moves the page. Under reduced motion the Experience pan and the Architecture steps become stacked static columns, the thread is drawn complete, smooth scrolling is off and the magnet pit becomes a tag list.

## Elevation & Depth

Depth is physical and shallow: one flat board and objects resting on it. Shadows exist only under things stuck to the board (paper, notes, tape, magnets) and under the floating nav. They are soft, cast downward, and use a negative spread so they read as contact rather than lift. Every shadow is tinted from one shared shadow color (a warm 40, 38, 30 by day, black by night). The board itself casts nothing; its depth is a fixed diagonal sheen and, at night, an LED rail that lights the glass from its top edge (a 1px cold highlight plus a 120px inner shade).

### Shadow Vocabulary
- **Paper rest** (`box-shadow: 0 1px 2px rgba(var(--shadow-rgb), 0.08), 0 28px 50px -30px rgba(var(--shadow-rgb), 0.5)`): job sheets, certification discs.
- **Note rest** (`box-shadow: 0 1px 1px rgba(var(--shadow-rgb), 0.06), 0 18px 26px -20px rgba(var(--shadow-rgb), 0.55)`): sticky notes.
- **Tape** (`box-shadow: 0 1px 2px rgba(var(--shadow-rgb), 0.06)`): tape strips.
- **Magnet** (`box-shadow: 0 6px 10px -4px rgba(var(--shadow-rgb), 0.55)`): the round pins that hold job sheets.
- **Nav float** (`box-shadow: 0 1px 0 rgba(var(--shadow-rgb), 0.06), 0 14px 34px -22px rgba(var(--shadow-rgb), 0.45)`): the nav bar, over an 84% board fill with a strong backdrop blur.
- **Blue pool** (`box-shadow: 0 10px 22px -14px color-mix(in srgb, var(--blue) 80%, transparent)`): the tinted pool under the primary button.
- **Ghost ring** (`box-shadow: inset 0 0 0 1.5px color-mix(in srgb, var(--ink) 40%, transparent)`): the ghost button's outline, drawn inset; full ink on hover.
- **Marker glow** (`filter: drop-shadow(0 0 5px color-mix(in srgb, currentColor 55%, transparent))`, night only): applied to every marker stroke and to marker-colored handwriting written straight on the board, so the lightboard's ink glows; writing on paper never glows.

### Named Rules
**The Stuck, Not Floating Rule.** A shadow means an object is stuck to the board: a short contact shadow plus a long, negative-spread fall-off pointing down. No hard offset shadows, no shadows on text or on the board, no elevation ladder.

**The Only Ink Glows Rule.** At night, marker strokes and the highlighter glow; paper, notes, buttons and the nav never do.

## Shapes

Objects are square and tilted. Paper sheets, sticky notes and tape keep square corners (0px) and take a small tilt: sheets and notes between -3 and 3 degrees, tape strips about 6 to 7 degrees. Tilts repeat in a fixed sequence so neighbors lean different ways.

Controls are rounded: tags 8px, buttons and icon buttons 12px, the nav bar 16px, the magnet pit well 18px. The focus ring is a 2.5px blue outline at 3px offset with a 6px radius.

Circles are things: magnets, certification discs (paper circles), the thread dot (a 6px-radius core with a 10px-radius halo at 16%), the architecture packet.

Everything drawn is a rough.js marker stroke: 1.4px for faint scaffolding up to 3.4px for the hero underline, roughness 0.8 to 1.7, round caps and joins. The thread is a smooth 3.2px path with round caps. Architecture boxes get a hachure fill at 16% opacity under their outline. A faint copy of a diagram (Dry Marker at 40%) sits underneath so each box and arrow is inked over its own ghost.

### Named Rules
**The Fixed Seed Rule.** Every hand-drawn shape carries its own explicit seed, so the same wobble renders every time and can be drawn on scroll without flicker. A stroke that changes between renders is a bug.

**The Tilt, Don't Round Rule.** Physical objects get their character from tilt and shadow, never from rounded corners; only controls are rounded.

## Components

### Buttons
- **Shape:** a gently rounded rectangle (12px), at least 46px tall, padding 12px 18px, Archivo 600 at 15px with line-height 1, with an optional 16px to 18px bold icon before the label.
- **Primary:** Marker Blue fill, blue-ink text, the blue pool shadow. Reserved for the one contact action (write to Kevin) in the hero, the nav, the menu and the contact board.
- **Hover / Focus:** on fine pointers, hover mixes 12% ink into the blue (deeper by day, lighter by night); press scales to 0.97 in 160ms on the strong ease-out; focus shows the global blue outline.
- **Ghost:** transparent with the ghost ring; hover turns the ring to full ink and adds a 5% ink wash. Every secondary action is a ghost button: projects, GitHub, LinkedIn, CV, copy email, drop the magnets again.
- **Compact:** in the nav, beside the email and under the magnet pit: 40px tall, 14px text.
- **Icon buttons:** 40px square, 12px radius, Faded Marker at rest and Marker Black on hover, bold icons at 20px; the menu icon morphs between list and close with a 300ms rotate and scale.

### Chips
- **Style:** tags are Marker Blue text on a 10% blue wash, 8px radius, padding 6px 10px, 13px at 600, no border.
- **State:** static labels on architecture steps and projects, never interactive. Under reduced motion the stack magnets render as the same tags in Marker Black on an 8% ink wash.

### Cards / Containers
There are no UI cards; containers are paper objects.
- **Corner Style:** square (0px) on sheets and notes; certification discs are full circles.
- **Background:** Paper White for sheets and discs; the four note colors in rotation for notes.
- **Shadow Strategy:** paper rest or note rest (see Elevation & Depth), plus a magnet or tape where the object is held.
- **Border:** none; outlines, when present, are marker strokes.
- **Internal Padding:** 24px on job sheets (32px from 640px), 20px on notes (24px on fact notes from 640px).
- **Job sheet:** hung from a 28px magnet (blue, red or green) centered on its top edge and tilted; company as Title, role at 15px semibold, place in Kalam, bullets marked with a 10 by 3px red dash.
- **Sticky note:** a Kalam label (70% opacity on fact notes) over an Archivo value, or a Kalam heading over a 15px list.
- **Certification disc:** a 132px (150px from 640px) paper circle holding the badge at 78%, circled by a red rough ring (green for the diploma), with Kalam metadata and a blue Verify link below.
- **Project ring:** paper screens with a strip of tape, taped around a cylinder (backfaces hidden, faces turned away sink into the board colour up to 62%), turned one at a time by round ghost arrows, the red Kalam numbers 01 to 07, a drag with momentum that settles on the nearest screen, or the arrow keys; turns use the expo ease-out in 850ms, and under reduced motion the ring jumps. The front screen holds the 16:10 walkthrough video, recorded while using the real product, with a round pause button (72% Ink Black glass, white glyph) in its corner; under reduced motion it waits for a click. Under the ring the front project's text fades up in 420ms: a red Kalam number, the name, the story, the tags and six stills as small paper prints tilted up to 1.4 degrees, which open in a full screen viewer on an 86% black wash.

### Navigation
- **Style:** a floating bar 12px from the top (16px from 640px), 1120px max, 16px radius, the board at 84% under a strong backdrop blur, nav float shadow. The name sits left at 15px bold.
- **Links:** 14px in Faded Marker, Marker Black on hover; the current section gets a red rough underline that fades in over 300ms.
- **Controls:** the language switch is text (ES or EN, 13px semibold), the theme toggle is a bold sun or moon icon, then the compact primary button.
- **Mobile:** below 1024px the links move into a full-height panel (the board at 94%, heavier blur) where 36px extra bold links arrive on a 60ms stagger above a full-width primary button; Escape closes it and focus returns to the menu button.

### Event Thread (signature)
One red marker path (3.2px, round caps) runs from the hero underline to the contact board and draws itself with the scroll, its tip at 62% of the viewport height, the red dot riding the tip. Sections never draw it; they place invisible anchors, and the path is rebuilt from them on resize and once fonts load. A gap anchor ends a run so the pinned Experience scene can carry the dot (its timeline dot) and hand it back. Each run is its own path, because browsers restart the dash pattern at every subpath: one path with several runs draws the later runs ahead of the dot. Under reduced motion the whole path is drawn and the dot is hidden.

### Toon Avatar and Mini Kevin (signature)
Two sizes of one character.

**The toon avatar (hero).** A stylized 3D cartoon of Kevin from the waist up, made less realistic on purpose so it never reads as uncanny. It is centered in front of his name, waving with one hand and holding the red marker in the other. The body and the waving arm are rigid layers on springs, never bent; the head is real 3D, the front picture laid on a relief mesh raised from the skull's own outline, with the back of the skull behind it for the edge of a turn. The GPU draws all of it in one canvas, from pictures made at twice the display size on big screens:
- the head turns toward the cursor continuously, like a person's, within a natural range (about 15 degrees each way), with a little tilt on top;
- blinks use real closed eyes at any angle (from the same picture with eyes closed, faded in for a few frames), sometimes twice;
- every few seconds he winks, nods, or smiles with closed eyes and waves;
- the arm waves from the elbow on arrival, on hover and on click;
- the whole figure breathes and sways a touch, head included.

His waist dissolves into the board, and on scroll the two lines of the name slide apart.

**Mini Kevin (scroll).** A chibi of the same avatar, from 1280px with motion allowed, like a small game hero. He is born from the big avatar: as the visitor scrolls, the big Kevin holds his place on screen, shrinks toward his own head to the chibi's size and, with both heads lined up, his body melts into the chibi body, over most of a screen of scrolling and on a soft spring, so a quick flick still plays as one move. He then glides down to the thread's tip on a speed-limited spring (no jumps when the line changes section) and walks beside it in the margin on the outer side:
- his legs step and his arms swing while the page moves, and he leans with speed;
- he looks at the cursor when it stops and blinks like the big one;
- he hops, waves, winks, smiles or looks up thinking as he reaches each section;
- while the pinned Experience scene holds the red dot he stands completely still in the margin, in view: no steps, no sway, no drift with the scroll;
- he follows the tip on screen, so a fast scroll or back to top never leaves him behind;
- he lands standing on the contact board's bottom edge, at its left, waving, in full view at the end of the page;
- touched by the cursor, he sways a little side to side and smiles with closed eyes.

Below 1280px a smaller one (40px wide on phones, 52px from 640px) stands whole beside the section titles, to the right of one of a title's first lines, as if stuck to the board next to it: the Projects title, the active project's name in the carousel (he walks along when it changes), the manifesto statement, then Experience, Stack, Certifications, Architecture and the contact title, wherever he and his way in from the right edge are clear of text, tags, buttons, links, pictures, notes and cards. His walk is tied to the scroll: as a title's spot comes up from the bottom of the screen until 65% of its height, he walks in from beyond the right edge to it, and scrolling back up walks him out again; when the next title comes up while the last spot is still on screen, the same stretch first walks him out of the old spot, then in at the new one. Once in place he scrolls up with his title. He never fades while in view (the big avatar's hand-over is the only fade), and the contact board's bottom-right corner under the buttons is his last spot, walked into from the right on the scroll the same way (finished by the corner's height at the very end of the page) and walked out of going up. Spots are measured again once the web fonts load and after every layout refresh. Under reduced motion he stands in that landing spot (bottom-right below 1280px, bottom-left from 1280px).

**Edges.** Both are keyed from their plain grey background, and edge pixels take the colour from inside, so no light line shows on the lightboard and no dark line on the whiteboard.

Under reduced motion both are still pictures. Both are decorative for assistive technology; the hero carries the description.

### Magnet Pit
A 440px (500px from 640px) recessed well, Board Shade at 70% with a 1.5px inset ink ring at 10% and an 18px radius, where the stack magnets fall under gravity: circles in the four marker inks carrying white brand glyphs or short labels (board-colored on black magnets), each with a soft offset shadow. Fine pointers drag and throw, touch taps nudge so the page still scrolls, the physics runs only while the pit is on screen, and a compact ghost button drops them again.

### Highlighter and Ghost Marks
The highlighter paints a yellow band across the lower 56% of every line of a marked phrase (3px radius), grown left to right by the scroll; at night it narrows to a bright stroke under glowing text. Ghost marks are half-erased words and small diagrams in Ghost Ink behind the hero, masked in uneven eraser bands: real words only, never figures.

## Do's and Don'ts

### Do:
- **Do** keep every section on the one board surface (#f3f4f1 by day, #0f1316 by night) and separate sections with open board (112px to 160px), never with background bands.
- **Do** draw lines, frames, arrows, rings and underlines as rough.js marker strokes (1.4px to 3.4px, explicit seed) and reveal them by drawing, not by fading.
- **Do** reserve the blue primary button for the contact action; every other action is a ghost button.
- **Do** put new facts on paper objects: square corners, a tilt within 3 degrees, paper rest or note rest shadow, Paper Ink text in both themes.
- **Do** give every new section thread anchors in the gutter lane so the red line passes through it, and end the run with a gap anchor before any pinned scene.
- **Do** ship a reduced-motion version of every scroll scene that shows its finished state, fully drawn and readable.
- **Do** draw content that does not exist yet as a marker sketch with a Kalam label.

### Don't:
- **Don't** build the dark portfolio template (a glowing avatar on a black stage, glowing cards); Kevin stands on the board itself, and at night only marker ink and the highlighter glow.
- **Don't** add kicker or eyebrow labels above section headings; a heading stands alone, with an optional lead below it.
- **Don't** fill a button, card or background with red; red is the thread, its dot and the marks around proof.
- **Don't** add a fifth ink or recolor the stack magnets in brand colors.
- **Don't** round the corners of sheets or notes, and don't use hard offset shadows.
- **Don't** set section headings, paragraphs, buttons or links in Kalam.
- **Don't** type em dashes, en dashes, curly quotes, ellipsis characters, arrow characters or middle dots in visible copy.
- **Don't** set red or green text below 19px bold on the daylight board; small words go in black, faded or blue ink.
- **Don't** fill empty slots with stock imagery or invented figures; ghost marks carry words, never numbers.
