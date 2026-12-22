# Personal website

A one-page personal site (About, Experience, Projects, Beyond Code, Resume) with a live,
self-changing noise background. Plain HTML, CSS and JavaScript: no build step
and nothing to install.

## Files

| File | What it holds |
| --- | --- |
| `index.html` | All the page content, one commented block per section. |
| `assets/css/style.css` | Colours, fonts and layout. The palette is at the top. |
| `assets/js/background.js` | The background. The look of each section is in `PRESETS` at the top. |
| `assets/js/main.js` | Highlights the current section in the navigation, runs the mood slider, and wakes the project demos early. |
| `assets/img/projects/` | Screenshots of the deployed projects. |
| `assets/img/blog/` | Thumbnails for blog posts. |
| `assets/img/resume-preview.png` | The resume preview shown on the page. |
| `assets/files/Zhuoran-Liu-Resume.pdf` | The resume that the Resume section links to. |
| `CNAME` | Tells GitHub Pages to serve the site at `zhuoran6.com`. |
| `.nojekyll` | Tells GitHub Pages to serve the files as they are. |

## Editing

- **Text and links:** edit `index.html`.
- **Projects:** each project is one `<a class="project">` block in
  `index.html`; the whole card opens the live app. The screenshot sits in a
  device frame: `browser` (with `tilt-a` or `tilt-b`) or `tablet`; or use a
  finished 5:4 picture as `<img class="stage-photo">`, as LoreTour does.
  `--tint` sets the backdrop colour. Keep
  `data-wake` on the card so the page wakes that app early (see below).
- **Resume:** replace `assets/files/Zhuoran-Liu-Resume.pdf`, then remake the
  preview image (macOS):

  ```bash
  swift tools/pdf2png.swift assets/files/Zhuoran-Liu-Resume.pdf assets/img/resume-preview.png 1700
  ```

  (Don't use `sips` for this: it renders the PDF at screen resolution and
  then enlarges it, which is why the old preview was blurry.)
- **Colours:** text and link colours are the variables under `:root` in
  `style.css`, with a dark-mode set under `:root[data-theme="dark"]` just
  below. Dark mode follows the visitor's system setting until they press the
  light/dark button in the top bar; their choice is remembered in their
  browser. Each section's page
  and pattern colours are `page` and `tint` in `PRESETS` in `background.js`,
  and `pageDark` and `tintDark` for dark mode. Keep text at 4.5:1 contrast or
  better against every section colour.
- **Background:** each section has a `data-bg="name"` attribute, and
  `PRESETS` in `background.js` has an entry with the same name. The comment
  above `PRESETS` explains each setting. Keep `contrast` modest so text stays easy
  to read.
- **Cursor lamp:** the glow that follows the cursor is set by `LAMP` in
  `background.js` (its size, how much it brightens the page, how much it calms
  the pattern, and how strongly the pattern bends around it).
- **Music posts:** each post is one `<article class="post">` in the Beyond
  Code section, newest first; copy one to add a post. Put a square cover in
  `assets/img/blog/`. For a YouTube video use `data-kind="youtube"` and
  `data-id` = the part after `v=` in its link; for a SoundCloud track use
  `data-kind="soundcloud"` and `data-id` = the track number (from the track's
  Share → Embed code, the number after `tracks/`). Add `data-bpm` with the
  track's tempo to make the background pulse on the beat. Nothing is loaded
  from YouTube or SoundCloud until someone presses the cover. If the pulse
  lands off the beat, adjust `offset` in `MUSIC` in `background.js`; the other
  `MUSIC` values set how far each beat moves the pattern (`travel`), how much
  it morphs (`surge`), and how soft the beat is (`attack`, `decay`).
- **Mood slider:** "How's your week going?" in About. The replies are in
  `REPLIES` in `main.js`; how far it pushes the background is `MOOD` in
  `background.js`. The visitor's answer is remembered in their browser only.
- **Waking the demos:** the projects run on Render's free plan, which sleeps
  after about 15 minutes idle and takes 15 to 30 seconds to wake. `main.js`
  pings every card marked `data-wake` shortly after this page loads, so they
  are usually awake by the time someone clicks.
- **New section:** add a `<section id="..." data-bg="...">`, a link in the
  navigation, and a matching entry in `PRESETS`.

## Preview on your computer

```bash
python3 -m http.server 4173
```

Then open <http://localhost:4173>.

## View count

Visits are counted privately by Cloudflare Web Analytics (Cloudflare
dashboard → Web Analytics → zhuoran6.com). The snippet is at the bottom of
`index.html` and runs only on the live site. Keep the site's setting on
"Enable with JS Snippet installation": automatic injection can't work while
the DNS records are DNS only.

## Before publishing

If you changed `style.css` or any script, run:

```bash
python3 tools/stamp_assets.py
```

It updates the version stamp (`?v=…`) on those links in `index.html`, so
visitors' browsers fetch the new files instead of mixing an old saved script
with the new page.

## Publish with GitHub Pages

The site lives in the GitHub repository `zhuan0352/portfolio` and is served
from its `main` branch at <https://zhuoran6.com>. To update the
live site, commit your changes and push:

```bash
git push origin main
```

The new version is live within a minute or so.

### Domain

`zhuoran6.com` is the site's custom domain (the `CNAME` file), with HTTPS
enforced. Its DNS is managed in Cloudflare: four `A` records for the bare
domain pointing at GitHub Pages (`185.199.108.153`, `185.199.109.153`,
`185.199.110.153`, `185.199.111.153`) and a `www` `CNAME` record pointing at
`zhuan0352.github.io`. Keep them set to **DNS only** (grey cloud) so GitHub
can renew the certificate.
