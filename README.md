# Touma

Recruitment portfolio of Touma, number 5, indoor middle blocker. French and English, one page per
language plus a printable CV.

```bash
npm install
npm run dev     # http://localhost:3000
npm run build
npm run lint
```

## Design tokens (`app/tokens.css`)

"White court, violet lines". Components use token names, never raw colors.

- `--floor` and `--lilac` are the space, `--violet` the lines, headings and buttons, `--ink` the text.
- `--ball` is yellow and belongs to the ball only: never text, never a button.
- Shapes are straight like a court line or round like the ball.
- Bodoni Moda (`--display`) for headings and key figures, Figtree (`--text`) for everything else.
- On violet, add `data-tone="violet"` and set `--focus: var(--floor)`.
- One big unprompted moment: the rally in the opening. Other scenes stay calm. All respect reduced motion.

## Content (`lib/content/`)

- `getSiteContent(locale)` in `index.ts` is the only way pages read player facts, media, career,
  references and editable copy. To plug in a database, change that function and nothing else.
- `types.ts` is the contract, `seed.ts` the current source.
- `null` means "not known yet" and renders as a marked placeholder. Never replace it with a guess.
- `facts.ts` turns raw values into labelled, localized ones for the site and the CV.
- Fixed interface text lives in `lib/i18n/dictionaries/`. `fr.ts` defines the keys; a key missing
  from `en.ts` fails the build.
- `lib/site.ts` holds `published: false`. While false, every page is `noindex` and the
  sitemap is empty. Set `NEXT_PUBLIC_SITE_URL` to the public address when there is one.
- Images on another host (Vercel Blob) need `images.remotePatterns` in `next.config.ts`.

## Scene slots (`components/scenes/`)

`<SceneSlot id="opening" />` reserves a fixed ratio and shows `media` when it is given. Otherwise it
shows a still SVG, and a WebGL scene fades in over it. A slot with media never loads its scene.
The registry in `scene-slot.tsx` lists each id, its ratio and its still picture.

| id | Section | Still picture | Live scene |
| --- | --- | --- | --- |
| `opening` | Opening | Court from above: pass, set, ball ready for number 5 | Plays that rally once, then holds number 5 in the air. Drag to look, click to replay |
| `stats` | Profile | The net face on, with a scale in metres | Scrolling bounces the ball above the tape and marks 2.24 m. Drag to look |
| `play` | How I play | Every option the setter has, and the one that solves the point | Time slows, the options appear, one is chosen. Drag to look |
| `video` | Video | The court from behind the end line | Scrolling sends the serve over the net |
| `availability` | Availability | A world with volleyball seams | The world turns. Drag to spin it |
| `career` | Career | A ball bouncing higher each time | Scrolling moves the ball along |
| `gallery` | Gallery | `variant` 0 to 2: net, lines, ball | Scrolling rolls the ball. Drag variant 2 to turn it |
| `contact` | Contact | The ball crosses the net, on violet | The ball crosses once, when it arrives |
| `game` | Block game | A frame of the game (`fallbacks/game.webp`) | Only after its button is pressed. Ten balls: read the setter, move, block |

How it works:

- `scene-mount.tsx` runs in the page. After the page has loaded and the slot is near the screen, it
  downloads `three/stage.tsx` (React Three Fiber and three.js) once for all scenes.
- `three/stage.tsx` owns the only WebGL context. It draws each visible scene and copies the result
  to that slot's canvas. Off screen or in a hidden tab, nothing is drawn. Far scenes are unmounted.
- `three/link.ts` hands the ball from scene to scene along the empty page margin, never over text.
- `three/kit.tsx` has the shared ball, court, net, light and camera; `three/figures.ts` the players
  and their poses. Colors come from the tokens. `aim()` takes the same numbers as `createCamera()`,
  so a scene starts framed like its still.
- `store.ts` holds each slot's scroll, drag and time.
- The figures stand for positions on court. Never put them beside the scale in metres: that would
  read as a claim about her height or reach.

Rules to keep:

- `lib/court/geometry.ts` describes the court in metres, y up, origin under the middle of the net.
  Stills and scenes share it.
- The still stays for first paint, reduced motion, missing WebGL and a lost context. The game is the
  exception to reduced motion, because the visitor starts it. It then moves the camera less and skips
  the slow motion.
- Scenes are hidden from screen readers and hold no unique information.
- Scenes that move by themselves are listed in `CONTINUOUS` (`store.ts`) and get a pause button.
- `three/stage.tsx` lists the three.js classes used in JSX. Add a class there before using it.

### The block game

Nothing of the game is downloaded or drawn before the visitor presses its button.

- `game/block-game.tsx` is the page side: words, buttons, score, and mouse, touch and key input.
  `game/game-store.ts` passes input to the scene and the score back.
- `three/game/rally.ts` is one ball after another: timing, what each player does, and `judge()`, which
  decides from where number 5's hands are when the ball arrives. The numbers at the top set the difficulty.
- Results: `block`, `touch` (a teammate digs it), `out` (off the outside hand), `early`, `late`, `spot`
  (wrong read; the page says what the setter showed) and `net` (she jumped in full run).
- `three/game/ball.ts` is the flight: gravity, drag, spin, floor and net.
- `three/game/athlete.ts` solves a body from hand and foot targets, `poses.ts` holds the poses as plain
  numbers, `body.ts` builds the players and their kit, `hall.ts` the hall and the net. No model files.
- The other scenes keep the simpler figures of `three/figures.ts`.
- After changing how the game looks, replace `fallbacks/game.webp` with a new frame of the same ratio.

## Who changes what

- **Scenes and animation:** `components/scenes/` and new files under it. Keep `SceneSlot`'s props.
- **Admin, database, uploads, form:** `lib/content/index.ts` and new files beside it,
  `components/contact/contact-form.tsx` (a stub that says it is not connected), new routes for the
  admin. `proxy.ts` only redirects `/` to a language.
- **Shared:** `app/tokens.css`, `lib/i18n/dictionaries/`, `lib/content/types.ts`. Add, avoid renaming.

Never commit `.env` files.
