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
- One unprompted movement: the ball's flight in the opening. It respects reduced motion.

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

`<SceneSlot id="opening" />` reserves a fixed ratio, shows `media` when it is given and a still SVG
otherwise. The registry in `scene-slot.tsx` lists each id, its ratio and its still picture.

| id | Section | Still picture |
| --- | --- | --- |
| `opening` | Opening | Court from above: pass, set, ball ready for number 5 |
| `stats` | Profile | The net face on, with a scale in metres |
| `play` | How I play | Every option the setter has, and the one that solves the point |
| `video` | Video | The court from behind the end line |
| `availability` | Availability | A world with volleyball seams |
| `career` | Career | One bounce per season |
| `gallery` | Gallery | `variant` 0 to 2: net, lines, ball |
| `contact` | Contact | The ball crosses the net, on violet |

- `lib/court/geometry.ts` describes the court in metres, y up, origin under the middle of the net.
  The stills use it, and 3D scenes can use the same numbers.
- Still pictures are decorative and hidden from screen readers. Scenes should be too.
- Keep the still as the fallback for reduced motion, missing WebGL and first paint.

## Who changes what

- **Scenes and animation:** `components/scenes/` and new files under it. Keep `SceneSlot`'s props.
- **Admin, database, uploads, form:** `lib/content/index.ts` and new files beside it,
  `components/contact/contact-form.tsx` (a stub that says it is not connected), new routes for the
  admin. `proxy.ts` only redirects `/` to a language.
- **Shared:** `app/tokens.css`, `lib/i18n/dictionaries/`, `lib/content/types.ts`. Add, avoid renaming.

Never commit `.env` files.
