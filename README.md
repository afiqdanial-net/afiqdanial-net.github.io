# Personal Portfolio — Muhammad Afiq Danial Bin Ahmad

Static portfolio website (HTML, CSS, JavaScript and Three.js, no build process) deployed on GitHub Pages.

Scrolling follows one glowing packet through a single 3D world: a data hall, a fibre tunnel, the campus
network, storage, the ticket wall, servers, a rack, the three jobs, the apps and finally the campus at
night. The text is ordinary HTML on top of it.

## Structure

| File | Purpose |
|------|---------|
| `index.html` | Page skeleton, plus the static hero text and contact details |
| `styles.css` | All styling (dark theme, responsive, no-WebGL page, print) |
| `script.js` | Renders `content.json`, ties the scroll position to the 3D world, menu, motion switch, app carousel |
| `scene/world.js` | The 3D world: renderer, camera flight, packet, effects, quality levels |
| `scene/path.js` | Where each scene sits, and the camera, packet and light positions along the way |
| `scene/*.js` (others) | One file per scene, all drawn in code. `kit.js` holds the shared colours, materials and shapes |
| `vendor/three/` | Three.js 0.187.0 (MIT) with only the addons in use. Served from this site, not a CDN |
| `vendor/archivo/` | Letter outlines of the Archivo font (SIL OFL) for the 3D words |
| `favicon.svg` | Tab icon |
| `content.json` | **The text content lives here — edit this to update the site** |
| `resume.pdf` | Resume behind the "Download resume" and "Open resume in a new tab" links |

## Editing the site

1. Open `content.json` and change any text (roles, bullets, skills, contact info).
2. To swap the resume, replace `resume.pdf` with a new file of the same name.
3. If you change the name, title, `headline`, `summary`, location or contact details, change the same text in `index.html` too. It is repeated there so the top of the page and the contact section work before (or without) JavaScript.
4. Commit and push — GitHub Pages redeploys automatically:

```bash
git add .
git commit -m "Update content"
git push
```

If you change the name, note that the 3D letters cover basic Latin letters, digits and punctuation only.

### Fields that control the layout

- `projects[].layout`: `"feature"` (a full scene with text and `result`), `"band"` (the ticket wall, uses `figure`, `figureLabel`, `steps` and `tag`) or `"compact"` (neighbours share one scene, bullets behind "What I did").
- Each 3D scene was made for the project it sits behind: the first `feature` gets the network, the second the storage array, the `band` gets the tickets and the `compact` pair gets the servers. **Changing the text is free. Adding, removing or reordering projects, jobs or apps also needs a change in `scene/`.**
- The ticket wall always has 220 cards, set in `scene/tickets.js`. If `figure` changes, the 3D digits follow it, but the card count must be changed there.
- `currentRole.areas[]`: each area lights its part of the rack. `icon` sets its link target (`network` → `#run-network`, `shield` → `#run-security`, `server` → `#run-server`, `storage` → `#run-storage`).
- `experience[]`: newest first in the file. The page shows them oldest first, so the climb ends at the current job.
- `additionalProjects[]`: optional `link` + `linkLabel`, `privateNote` and `screenshots` (image paths).
- `testimonials`: hidden until `enabled` is `true` and `items` has real quotes.
- `caseStudies` and `_metricsTodo` are notes and are not shown. Any "[To be added: ...]" text is never shown.

## Motion, speed and fallbacks

- The "Reduce motion" button (or the system setting) replaces the flight with still pictures. The choice is remembered in the browser.
- The scene lowers its own quality when frames are slow (`TIERS` in `scene/world.js`).
- Without WebGL the same content shows as a plain dark page. Without JavaScript, or if `content.json` fails, the hero and contact details still show.
- Add `?debug` to the address to get `debugWorld` in the console, e.g. `debugWorld.world.tier`.

## Preview locally

Browsers block `fetch()` of local files, so serve over HTTP:

```bash
python -m http.server 8000
# then open http://localhost:8000
```
