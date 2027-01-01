# Touma

Recruitment portfolio of Touma, number 5, indoor middle blocker. French and English, one page per
language plus a printable CV.

```bash
npm install
npm run dev     # http://localhost:3000
npm run build
npm run lint
```

Without a database the site shows `lib/content/seed.ts`, the contact form says it cannot send, and
`/admin` stays closed. For the real thing, connect the services:

1. `npx vercel link`, then `npx vercel env pull .env.local`. It brings the Neon and Blob settings.
   Production and Preview secrets are not pulled: put your own `BETTER_AUTH_SECRET` in `.env.local`.
2. `npm run db:setup` creates the tables and fills the empty sections from the seed. Run it again
   after adding a file to `db/migrations/`. It never overwrites what was edited in the admin.
3. Give someone access (below).

| Variable | Use |
| --- | --- |
| `DATABASE_URL` | Neon Postgres, set by the Vercel integration |
| `DATABASE_URL_UNPOOLED` | Direct address, used by `db:setup` when present |
| `BETTER_AUTH_SECRET` | Protects sign-in and hides visitors' addresses. 32 random characters or more |
| `BETTER_AUTH_URL` | Optional public address for sign-in, otherwise taken from each request |
| `BLOB_READ_WRITE_TOKEN` or `BLOB_STORE_ID` | Vercel Blob, for photos and videos |
| `NEXT_PUBLIC_SITE_URL` | Public address for links, previews and admin invitations |

**Local, preview and online share one database and one file store.** An edit on `localhost` is live.

## Who can enter the admin

There is no public sign-up. Create a private link and send it to one person:

```bash
npm run admin -- invite "Touma" her@address.com   # works once, for 48 hours; she chooses her password
npm run admin -- list
npm run admin -- remove her@address.com           # removes access and ends open sessions
```

For a forgotten password, run `invite` again with the same address. Links start with
`NEXT_PUBLIC_SITE_URL`: set it to the public address in `.env.local`, otherwise they open `localhost`.

## The admin (`app/admin/`)

- In French, for a phone. Saving is live at once: `updateTag("site-content")` refreshes the pages,
  the CV and the metadata.
- `proxy.ts` only sends signed-out visitors to the sign-in page. The real check is `requireAdmin()` on
  every page, `asAdmin()` in every action and `getAdmin()` before every upload. Keep all three.
- Saves carry a version, so two open tabs cannot silently overwrite each other.
- Photos and videos go straight from the browser to Blob. The browser removes location and other
  metadata first, and `lib/media/server.ts` checks the stored file. Limits are in `lib/media/config.ts`.
- A photo or video replaces the drawn scene through `SceneSlot`'s `media`. Hidden ones stay stored.
- Contact messages: `app/actions/contact.ts` validates, sets aside bot-like messages as "Suspects" and
  limits senders per hour. They are read in the admin only; no email is sent.

### The home screen

Messages, what clubs still miss on the site, and visits, above the list of pages to edit.
`getOverview()` in `lib/admin/data.ts` reads it, `lib/admin/dashboard.ts` does the arithmetic and
`scoutPoints()` in `lib/admin/missing.ts` holds the checklist and its order. Charts are plain HTML in
`components/admin/columns.tsx`: one color, and a table with every number.

### Counting visits

- `VisitCounter` runs on the main page and the CV and tells `app/api/visit/route.ts` about an arrival, a page
  opened or the match video started, each at most once per visit. A reload does not count.
- `visit_counts` holds totals per day, language and country. No cookie, address or identifier: two visits
  by the same person count twice, and nobody can tell. Keep it that way, the footer says so.
- Only the real site counts (`VERCEL_ENV`), because local and preview copies share its database. Devices
  with an admin session and known robots are left out.
- Time before the first counted day shows as "not counted yet", never as zero.
- A YouTube or Vimeo video counts when someone presses inside its player.

## Going online

Every push to `main` publishes on Vercel (functions in Frankfurt, beside the database) at
`https://touma.vercel.app`. That address is open to everyone, and the admin has its own sign-in. Preview and
single-deployment addresses ask for a Vercel login (Settings, Deployment Protection, "Standard Protection").
Search engines stay out until `published` is `true` in `lib/site.ts`.

## Design tokens (`app/tokens.css`)

"White court, violet lines". Components use token names, never raw colors.

- `--floor` and `--lilac` are the space, `--violet` the lines, headings and buttons, `--ink` the text.
- `--accent` is the ball's yellow, `--accent-soft` its pale version. They mark secondary things: the stroke
  under a heading, dots, the current language, her position, the photo's button. Text on them is `--ink`.
  Yellow is never text or a thin line on white, and never the main button: that one is violet.
- Shapes are straight like a court line or round like the ball.
- Outfit (`--display`) for headings and key figures, Figtree (`--text`) for everything else. The link
  preview image (`opengraph-image.tsx`) needs its own fixed-weight Outfit file, `outfit-latin-600-normal.ttf`.
- On violet, add `data-tone="violet"` and set `--focus: var(--floor)`.
- One big unprompted moment: the rally in the opening. Other scenes stay calm. All respect reduced motion.

### One section, one screen

- `--screen` is the height left under the sticky header, `--section` the space above and below a section.
- A scene keeps its ratio, so its height is limited through its width: `.fit` with `--tall` (most height it
  may take) and `--ratio`, in `sections.module.css`.
- On a computer every section fits, from 1024x768 up. On a phone (checked at 375x812) all fit except Profile,
  with its photo and two lists of facts, and Contact, with its form and privacy text. They stay whole: no
  hidden text, no scrolling inside a section.
- Phone rules sit together near the end of each stylesheet, under `max-width: 47.99rem`. After them come the rules
  for a phone on its side (`max-height: 30rem`, landscape): a slimmer header, and words beside the picture.
- From 1680px wide, `app/globals.css` enlarges the root text size, by 25% at most. Everything is in rem, so the
  whole public site grows together. The admin does not (`data-site="public"`).
- Under 64rem the header's links move into `components/ui/menu.tsx`, and under 30rem only the other language shows.

### Her photo (`components/portrait/`)

- `PhotoHero`, in Profile, shows `assets/photos/touma-portrait.jpg`, or the photo marked "Photo du profil" in
  the admin. Pressing it sends the ball across, which turns it into her 3D avatar and back.
- The 3D (`portrait` scene) is downloaded at the first press only. With reduced motion or without WebGL it
  swaps to `assets/photos/touma-avatar.webp`: render that again when the avatar changes.

## Content (`lib/content/`)

- `getSiteContent(locale)` in `index.ts` is the only way pages read player facts, media, career,
  references and editable copy. It reads the database, or the seed when there is none.
- `types.ts` is the contract. `sections.ts` describes what is stored: one record per section, both
  languages together. `schemas.ts` checks every save. `seed.ts` is the starting content.
- `null` means "not known yet" and renders as a marked placeholder. Never replace it with a guess.
- `facts.ts` turns raw values into labelled, localized ones for the site and the CV.
- Fixed interface text lives in `lib/i18n/dictionaries/`. `fr.ts` defines the keys; a key missing
  from `en.ts` fails the build.
- `lib/site.ts` holds `published: false`. While false, every page is `noindex` and the
  sitemap is empty. Set `NEXT_PUBLIC_SITE_URL` to the public address when there is one.
- `next.config.ts` allows images from this project's own Blob store only.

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
| `portrait` | Profile | Her photo | After a press: the ball crosses and leaves her 3D avatar behind it |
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
- `shots.ts` holds the framing that stills and scenes share. `playShot()`, `videoShot()` and `contactShot()`
  work out their own zoom so the whole court, the players and the highest ball stay in the picture. Change
  the framing there, never in only one of the two.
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
- `three/game/touma.ts` is number 5's own head, hair and face: a stylised likeness of Touma, made with her
  agreement and approved. The other players must never share it. Its reference photos are private: never commit them.
- `three/game/avatar.ts` gives her alone, for a scene outside the game (`createTouma`). Load it with `import()`.
- The other scenes keep the simpler figures of `three/figures.ts`, with number 5 in Touma's colours.
- After changing how the game looks, replace `fallbacks/game.webp` with a new frame of the same ratio.

## Who changes what

- **Scenes and animation:** `components/scenes/` and new files under it. Keep `SceneSlot`'s props.
- **Admin, database, uploads, form:** `app/admin/`, `app/api/`, `app/actions/`, `components/admin/`,
  `components/contact/`, `lib/` (except `lib/court/`), `db/`, `scripts/` and `proxy.ts`.
- **Shared:** `app/tokens.css`, `lib/i18n/dictionaries/`, `lib/content/types.ts`. Add, avoid renaming.

Never commit `.env` files.
