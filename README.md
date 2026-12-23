# Personal Portfolio — Muhammad Afiq Danial Bin Ahmad

Static portfolio website (plain HTML/CSS/JS, no build process) deployed on GitHub Pages.

## Structure

| File | Purpose |
|------|---------|
| `index.html` | Page skeleton, plus the static hero text, rack drawing (inline SVG) and contact details |
| `styles.css` | All styling (light/dark themes, responsive, print) |
| `script.js` | Renders content from `content.json`, theme toggle, phone menu |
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

### Fields that control the layout

- `projects[].layout`: `"feature"` (large, side by side, shows `result`), `"band"` (full-width blue band, uses `figure`, `figureLabel`, `steps` and `tag`) or `"compact"` (small, side by side). Neighbours with the same layout share a row.
- `currentRole.areas[].icon`: sets the row's link target (`network` → `#run-network`, `shield` → `#run-security`, `server` → `#run-server`, `storage` → `#run-storage`). The rack units in the hero link to these.
- `currentRole.environment`: any item not spelled exactly the same in a `skills` group is listed as "Also in use".
- `additionalProjects[]`: optional `link` + `linkLabel`, `privateNote` and `screenshots` (image paths).
- `testimonials`: hidden until `enabled` is `true` and `items` has real quotes.
- `caseStudies` and `_metricsTodo` are notes and are not shown. Any "[To be added: ...]" text is never shown.

## Preview locally

Browsers block `fetch()` of local files, so serve over HTTP:

```bash
python -m http.server 8000
# then open http://localhost:8000
```
