/* Fills the page from content.json, runs the menu, motion switch, project
   turntable and scroll route, and tells the 3D world where the page is.
   Edit content.json to change what the site says. */

const $ = (id) => document.getElementById(id);
const $$ = (sel, el = document) => [...el.querySelectorAll(sel)];
const root = document.documentElement;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const hasGL = () => root.classList.contains("gl");
const isStill = () => root.classList.contains("still");

/* ---------- Phone menu ---------- */

const menuBtn = $("menu-btn");
const nav = $("nav");

function setMenu(open) {
  nav.classList.toggle("open", open);
  menuBtn.setAttribute("aria-expanded", String(open));
}

menuBtn.addEventListener("click", () => setMenu(!nav.classList.contains("open")));
nav.addEventListener("click", (e) => { if (e.target.closest("a")) setMenu(false); });
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && nav.classList.contains("open")) {
    setMenu(false);
    menuBtn.focus();
  }
});

/* ---------- Print: closed <details> would be missing on paper ---------- */

let openedForPrint = [];
addEventListener("beforeprint", () => {
  openedForPrint = $$("details:not([open])");
  openedForPrint.forEach((d) => { d.open = true; });
});
addEventListener("afterprint", () => openedForPrint.forEach((d) => { d.open = false; }));

/* ---------- Rendering ---------- */

const ESCAPES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };

// Every value from content.json that is joined into HTML goes through here.
// Unfinished "[To be added: ...]" notes are dropped, so they can never show.
function esc(value) {
  return String(value ?? "")
    .replace(/\s*\[To be added[^\]]*\]/gi, "")
    .replace(/[&<>"']/g, (c) => ESCAPES[c]);
}

const list = (items) => `<ul>${items.map((i) => `<li>${esc(i)}</li>`).join("")}</ul>`;
const tools = (items) => `<p class="tools-line">${items.map(esc).join(", ")}</p>`;

// Work items: "layout" in content.json picks the shape; the first two features get scenes 2 and 3.
const feature = (p, scene) => `
  <article class="work-item" data-scene="${scene}" data-stop-name="${esc(p.title)}">
    <div class="pin"><div class="copy" data-scrim="left">
      <h3 class="rise">${esc(p.title)}</h3>
      <p class="desc rise">${esc(p.description)}</p>
      ${p.result ? `<p class="result rise">${esc(p.result)}</p>` : ""}
      <div class="rise">${list(p.points)}</div>
      ${tools(p.tech)}
    </div></div>
  </article>`;

const band = (p) => `
  <article class="work-item band" data-scene="4" data-stop-name="${esc(p.title)}">
    <div class="band-first"><div class="band-hold"><div class="copy" data-scrim="bottom">
      <p class="figure">${esc(p.figure)}</p>
      <p class="figure-label">${esc(p.figureLabel)}</p>
      <h3>${esc(p.title)}</h3>
    </div></div></div>
    <div class="band-gap"></div>
    <div class="pin band-text"><div class="copy" data-scrim="left">
      <p class="tag-line">${esc(p.tag)}</p>
      <ol class="steps">${(p.steps || []).map((s) => `<li>${esc(s)}</li>`).join("")}</ol>
      <p class="rise">${esc(p.description)}</p>
      <div class="rise">${list(p.points)}</div>
      ${tools(p.tech)}
    </div></div>
  </article>`;

const compact = (items) => `
  <div class="work-item" data-scene="5" data-stop-name="${esc(items.map((p) => p.title).join(" / "))}">
    <div class="pin"><div class="copy pair" data-scrim="left">
      ${items.map((p) => `
        <article class="item rise">
          <h3>${esc(p.title)}</h3>
          <p>${esc(p.description)}</p>
          ${p.result ? `<p class="result">${esc(p.result)}</p>` : ""}
          <details><summary class="more">What I did</summary>${list(p.points)}</details>
          ${tools(p.tech)}
        </article>`).join("")}
    </div></div>
  </div>`;

function renderWork(projects) {
  const features = projects.filter((p) => p.layout === "feature").slice(0, 2);
  const banded = projects.find((p) => p.layout === "band");
  const rest = projects.filter((p) => !features.includes(p) && p !== banded);
  $("work-list").innerHTML = features.map((p, i) => feature(p, 2 + i)).join("")
    + (banded ? band(banded) : "") + (rest.length ? compact(rest) : "");
  return banded;
}

function renderRun(role, skills) {
  if (role.heading) $("run-h").textContent = role.heading;
  // Row ids come from each area's icon: run-network, run-security, run-server, run-storage.
  $("run-list").innerHTML = role.areas
    .map((a, i) => `
      <div class="run-row copy" data-scrim="left" data-stop="${(0.12 * (i + 1)).toFixed(2)}" id="run-${a.icon === "shield" ? "security" : esc(a.icon)}">
        <h3 class="rise">${esc(a.title)}</h3>
        <p class="rise">${esc(a.text)}</p>
      </div>`)
    .join("");

  // Anything in "environment" that no skill group names yet gets its own line.
  const named = new Set(skills.flatMap((g) => g.items));
  const extra = role.environment.split("|").map((s) => s.trim()).filter((s) => s && !named.has(s));
  const groups = extra.length ? [...skills, { category: "Also in use", items: extra }] : skills;
  $("skills-list").innerHTML = groups
    .map((g) => `<div><dt>${esc(g.category)}</dt><dd>${g.items.map(esc).join(", ")}</dd></div>`)
    .join("");
}

// content.json lists the newest job first. The page climbs, so it starts with the first job.
function renderExperience(jobs) {
  const climb = [...jobs].reverse();
  $("experience-list").innerHTML = climb
    .map((job, i) => {
      const head = `<p class="period">${esc(job.period)}</p><h3 class="rise">${esc(job.role)}</h3><p class="desc">${esc(job.company)}</p>`;
      const at = 0.05 + (climb.length > 1 ? (i / (climb.length - 1)) * 0.54 : 0);
      return `<article class="job copy" data-scrim="left" data-stop="${at.toFixed(3)}">${head}${job.current
        ? list(job.bullets)
        : `<details><summary class="more">What I did</summary>${list(job.bullets)}</details>`}</article>`;
    })
    .join("");
}

function renderProjects(projects) {
  $("app-tabs").innerHTML = projects
    .map((p, i) => `<button type="button" role="tab" id="app-tab-${i}" aria-controls="app-${i}">${esc(p.title)}</button>`)
    .join("");
  $("projects-list").innerHTML = projects
    .map((p, i) => `
      <article class="panel" id="app-${i}">
        <h3>${esc(p.title)}</h3>
        <p class="tag-line">${esc(p.status)}</p>
        <p>${esc(p.description)}</p>
        ${p.privateNote ? `<p class="note">${esc(p.privateNote)}</p>` : ""}
        ${p.link ? `<p><a href="${esc(p.link)}" target="_blank" rel="noopener">${esc(p.linkLabel || "View project")}</a></p>` : ""}
        ${(p.screenshots || []).map((src) => `<img src="${esc(src)}" alt="Screenshot of ${esc(p.title)}" loading="lazy">`).join("")}
        <details><summary class="more">How it's built</summary>${list(p.points)}</details>
      </article>`)
    .join("");
}

function renderEducation(data) {
  const entry = (title, detail, period) =>
    `<p><b>${esc(title)}</b><br>${esc(detail)}<br><span class="muted">${esc(period)}</span></p>`;
  $("education-list").innerHTML = `
    <div class="rise"><h2>Education</h2>${data.education.map((e) => entry(e.institution, e.detail, e.period)).join("")}</div>
    <div class="rise"><h2>Certification</h2>${data.certifications.map((c) => entry(c.title, c.detail, c.period)).join("")}</div>
    <div class="rise"><h2>Languages</h2>${data.languages.map((l) => `<p><b>${esc(l.name)}</b><br>${esc(l.level)}</p>`).join("")}</div>`;
}

function renderTestimonials(t) {
  if (!t || !t.enabled || !Array.isArray(t.items) || !t.items.length) return;
  if (t.heading) $("testimonials-h").textContent = t.heading;
  $("testimonials-list").innerHTML = t.items
    .map((q) => `<figure><blockquote>${esc(q.quote)}</blockquote><figcaption><b>${esc(q.name)}</b><br>${esc(q.title)}</figcaption></figure>`)
    .join("");
  $("testimonials").hidden = false;
}

function renderProfile(data) {
  const p = data.profile;
  const text = (id, value) => { if (value) $(id).textContent = value; };
  const links = (attr, href) => $$(`[${attr}]`).forEach((a) => {
    if (href) a.href = href;
    else a.hidden = true;
  });

  document.title = data.meta.siteTitle;
  text("hero-name", p.shortName);
  text("hero-title", p.title);
  text("hero-lead", p.headline);
  text("hero-support", p.summary);
  text("hero-location", p.location);
  text("contact-h", data.contact.heading);
  text("contact-line", data.contact.line);
  text("contact-email", p.email);
  text("contact-phone", p.phone);
  text("footer-name", p.name);
  text("footer-year", new Date().getFullYear());
  $("contact-phone").href = `tel:${p.phone.replace(/[^+\d]/g, "")}`;
  links("data-email", `mailto:${p.email}`);
  links("data-linkedin", p.linkedin);
  links("data-github", p.github);
  links("data-resume", data.resume.file);
}

/* ---------- Project turntable: tabs, buttons, arrow keys and drag ---------- */

const apps = { n: 0, i: 0, angle: 0, goal: 0, drag: null, dragged: 0 };

function showApp(i, { focus = false, steps = null } = {}) {
  const n = apps.n, unit = (Math.PI * 2) / n, wrap = (k) => ((k % n) + n) % n, next = wrap(i);
  // Turn the short way round unless a direction was asked for.
  let by = steps ?? next - wrap(Math.round(apps.goal / unit));
  if (steps === null) { if (by > n / 2) by -= n; if (by < -n / 2) by += n; }
  apps.goal += by * unit;
  apps.i = next;
  $$("#app-tabs [role=tab]").forEach((t, k) => {
    t.setAttribute("aria-selected", String(k === next));
    t.tabIndex = k === next ? 0 : -1;
    if (focus && k === next) t.focus();
  });
  $$("#projects-list .panel").forEach((p, k) => {
    p.classList.toggle("on", k === next);
    p.classList.toggle("after", k > next);
  });
  if (isStill()) drawStill();
}

function initApps() {
  const tabs = $$("#app-tabs [role=tab]");
  apps.n = tabs.length;
  if (!apps.n) return;
  if (hasGL()) $$("#projects-list .panel").forEach((p, i) => { p.setAttribute("role", "tabpanel"); p.setAttribute("aria-labelledby", `app-tab-${i}`); });
  $("app-tabs").addEventListener("click", (e) => { const k = tabs.indexOf(e.target.closest("[role=tab]")); if (k >= 0) showApp(k); });
  $("app-tabs").addEventListener("keydown", (e) => {
    const to = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (to) showApp(apps.i + to, { focus: true, steps: to });
    else if (e.key === "Home") showApp(0, { focus: true });
    else if (e.key === "End") showApp(apps.n - 1, { focus: true });
    else return;
    e.preventDefault();
  });
  $("app-prev").addEventListener("click", () => showApp(apps.i - 1, { steps: -1 }));
  $("app-next").addEventListener("click", () => showApp(apps.i + 1, { steps: 1 }));

  const table = $("turntable");
  table.addEventListener("pointerdown", (e) => {
    apps.drag = { x: e.clientX, from: apps.goal, moved: false };
    table.setPointerCapture(e.pointerId); table.classList.add("drag");
  });
  table.addEventListener("pointermove", (e) => {
    if (!apps.drag) return;
    const dx = e.clientX - apps.drag.x;
    if (Math.abs(dx) > 6) apps.drag.moved = true;
    apps.goal = apps.drag.from - dx * 0.0052;
  });
  const end = () => {
    if (!apps.drag) return;
    const { moved, from } = apps.drag, unit = (Math.PI * 2) / apps.n;
    apps.drag = null; table.classList.remove("drag");
    if (!moved) { apps.goal = from; return; }
    apps.dragged = performance.now();
    apps.goal = Math.round(apps.goal / unit) * unit;
    showApp(Math.round(apps.goal / unit), { steps: 0 });
  };
  table.addEventListener("pointerup", end);
  table.addEventListener("pointercancel", end);
  showApp(0, { steps: 0 });
}

/* ---------- Scroll route: page position -> time in the 3D world ---------- */

let stops = [], vh = innerHeight, narrow = false;

function setPins() {
  // Text taller than the window scrolls to its end before it holds.
  $$(".pin").forEach((p) => p.style.setProperty("--pin", `${Math.min(0, innerHeight - p.offsetHeight)}px`));
}

function measure() {
  if (!hasGL()) return;
  setPins();
  vh = innerHeight; narrow = innerWidth < 900;
  const y0 = scrollY, top = (el) => el.getBoundingClientRect().top + y0;
  const scenes = $$("[data-scene]").filter((el) => el.offsetHeight);
  stops = [];
  scenes.forEach((el, k) => {
    const n = +el.dataset.scene, a = top(el), h = el.offsetHeight, inner = $$("[data-stop]", el);
    stops.push([a, n]);
    if (inner.length) {
      inner.forEach((s) => {
        const y = narrow ? top(s) - vh * 0.6 : top(s) + s.offsetHeight / 2 - vh / 2;
        stops.push([y, n + (+s.dataset.stop || 0.62)]);
      });
    } else {
      const last = k === scenes.length - 1;
      stops.push([a + Math.max(vh * 0.1, h - vh * (!last && narrow ? 0.9 : 1)), n + 0.6]);
    }
  });
  for (let i = 1; i < stops.length; i++) if (stops[i][0] <= stops[i - 1][0]) stops[i][0] = stops[i - 1][0] + 1;
  onScroll();
}

function timeAt(y) {
  if (!stops.length) return 0;
  if (y <= stops[0][0]) return stops[0][1];
  for (let i = 1; i < stops.length; i++) {
    const [y1, t1] = stops[i], [y0, t0] = stops[i - 1];
    if (y > y1) continue;
    const k = (y - y0) / (y1 - y0);
    return t1 - t0 > 1.6 ? (k < 0.5 ? t0 : t1) : t0 + (t1 - t0) * k;   // a missing scene is a cut, not a flight
  }
  return stops[stops.length - 1][1];
}

function scrollForTime(t) {
  for (let i = 1; i < stops.length; i++) {
    const [y1, t1] = stops[i], [y0, t0] = stops[i - 1];
    if (t <= t1) return y0 + (y1 - y0) * clamp((t - t0) / (t1 - t0 || 1));
  }
  return stops.length ? stops[stops.length - 1][0] : 0;
}

function buildRoute() {
  const box = $("route"), scenes = $$("[data-scene]").filter((el) => el.offsetHeight);
  if (!hasGL() || scenes.length < 3) { box.hidden = true; return; }
  const n = scenes.length, wave = (k) => 12 + Math.sin(k * 9.5) * 7;
  let d = "M";
  for (let i = 0; i <= 60; i++) d += `${i ? "L" : ""}${wave(i / 60).toFixed(1)} ${(i / 60 * 400).toFixed(1)}`;
  box.innerHTML = `<svg viewBox="0 0 24 400" preserveAspectRatio="none" aria-hidden="true"><path d="${d}"/><path d="${d}" pathLength="1"/></svg>`
    + scenes.map((el, i) => {
      if (!el.id) el.id = `stop-${el.dataset.scene}`;
      const k = i / (n - 1), id = el.classList.contains("dive") ? "work" : el.id;
      return `<a href="#${id}" data-k="${k}" data-t="${el.dataset.scene}" style="top:${k * 100}%;left:${wave(k)}px"><span>${esc(el.dataset.stopName)}</span></a>`;
    }).join("");
  box.hidden = false;
}

const progress = [$("route"), document.querySelector(".progress")];
function paintRoute(t) {
  const links = $$("#route a");
  let p = 0, at = null;
  links.forEach((a, i) => {
    const t0 = +a.dataset.t, t1 = links[i + 1] ? +links[i + 1].dataset.t : t0 + 0.6, k0 = +a.dataset.k, k1 = links[i + 1] ? +links[i + 1].dataset.k : 1;
    if (t >= t0 - 0.15) { at = a; p = k0 + (k1 - k0) * clamp((t - t0) / (t1 - t0)); }
    a.classList.toggle("past", t > t0);
  });
  links.forEach((a) => (a === at ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current")));
  // Set on the two elements that use it: on the root it would restyle the whole page.
  for (const el of progress) el.style.setProperty("--p", clamp(p).toFixed(4));
}

let world = null, shown = 0, cutting = 0;
const canvas = $("world");
const scrims = { left: document.querySelector(".scrim-left"), bottom: document.querySelector(".scrim-bottom") };

function paintNav() {
  let cur = null;
  $$("a", nav).forEach((a) => { const el = $(a.hash.slice(1)); if (el?.offsetHeight && el.getBoundingClientRect().top < innerHeight * 0.5) cur = a; });
  $$("a", nav).forEach((a) => (a === cur ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current")));
}

function onScroll() {
  paintNav();
  if (!hasGL()) return;
  // Darken behind text exactly while there is text to read.
  let textTop = innerHeight;
  const need = { left: 0, bottom: 0 }, figure = document.querySelector(".band-first .copy");
  $$(".copy[data-scrim]").forEach((el) => {
    const r = el.getBoundingClientRect();
    if (el.dataset.scrim === "bottom" && r.bottom > 0) textTop = Math.min(textTop, r.top);
    if (el === figure) {
      // This text sits on the big number, so it bows out as soon as it starts to move.
      const k = isStill() ? 1 : 1 - clamp((innerHeight * 0.92 - r.bottom) / (innerHeight * 0.16));
      el.style.opacity = k; need.bottom = Math.max(need.bottom, k * clamp((innerHeight - r.top) / 90));
      return;
    }
    need[el.dataset.scrim] = Math.max(need[el.dataset.scrim], clamp((Math.min(r.bottom, innerHeight) - Math.max(r.top, 0)) / 90));
  });
  scrims.left.style.opacity = need.left; scrims.bottom.style.opacity = need.bottom;
  scrims.bottom.style.height = `${Math.max(0, innerHeight - textTop) + 125}px`;
  const t = timeAt(scrollY);
  paintRoute(t);
  if (!world) return;
  if (isStill()) stillAt(t);
  else if (Math.abs(t - world.state.t) > 1.7) cut();
  else if (!cutting) world.setT(t);
}

// Long jumps (menu links, deep links) fade out and in instead of racing through every scene.
function cut() {
  if (cutting) return;
  canvas.classList.add("dip");
  cutting = setTimeout(() => {
    cutting = 0;
    world?.jump(timeAt(scrollY));
    requestAnimationFrame(() => canvas.classList.remove("dip"));
  }, 230);
}

// Reduced motion: one finished picture per stop, swapped with a short fade.
const POSES = { 0: 0, 1: 0.5, 9: 0.2, 10: 0.3 };
function stillPose(t) {
  const n = Math.min(10, Math.floor(t + 0.12)), f = t - n;
  if (n === 6) return n + 0.12 * Math.round(clamp(f, 0.12, 0.6) / 0.12) + (f > 0.55 ? 0.02 : 0);
  if (n === 7) return n + [0.05, 0.32, 0.59][clamp(Math.round((f - 0.05) / 0.27), 0, 2)];
  if (n === 4) return n + (f < 0.22 ? 0.06 : 0.6);
  return n + (POSES[n] ?? 0.55);
}
function stillAt(t) {
  const pose = stillPose(t);
  if (Math.abs(pose - shown) < 0.001) return;
  shown = pose;
  clearTimeout(cutting);
  canvas.classList.add("dip");
  cutting = setTimeout(() => { cutting = 0; drawStill(); canvas.classList.remove("dip"); }, 300);
}
function drawStill() {
  if (!world) return;
  apps.angle = apps.goal; world.state.appSpin = apps.angle;
  world.jump(shown); world.still();
}

/* ---------- Motion switch ---------- */

const motionBtn = $("motion-toggle");

function setStill(on, save) {
  // The page is shorter without the flights: keep the visitor in the same section.
  const t = timeAt(scrollY);
  endEgg(true);
  root.classList.toggle("still", on);
  motionBtn.setAttribute("aria-pressed", String(on));
  if (save) { try { localStorage.setItem("motion", on ? "reduce" : "full"); } catch (e) {} }
  clearTimeout(cutting); cutting = 0;
  canvas.classList.remove("dip");
  shown = stillPose(t);
  measure();
  if (hasGL()) scrollTo(0, scrollForTime(t));
  if (!world) return;
  if (on) { clearTimeout(cutting); cutting = 0; canvas.classList.remove("dip"); shown = stillPose(timeAt(scrollY)); world.setReduced(true); drawStill(); }
  else { world.jump(timeAt(scrollY)); world.setReduced(false); }
}
motionBtn.setAttribute("aria-pressed", String(isStill()));
motionBtn.addEventListener("click", () => setStill(!isStill(), true));
matchMedia("(prefers-reduced-motion: reduce)").addEventListener("change", (e) => {
  let saved = null;
  try { saved = localStorage.getItem("motion"); } catch (err) {}
  if (!saved) setStill(e.matches, false);
});

/* ---------- Pointer: camera drift, click pulses, buttons that lean ---------- */

addEventListener("pointermove", (e) => {
  if (e.pointerType !== "touch") world?.pointer((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1);
}, { passive: true });

document.addEventListener("click", (e) => {
  if (!world || isStill() || e.target.closest("a, button, summary, [role=tab], input")) return;
  if (String(getSelection()) || performance.now() - apps.dragged < 300) return;
  world.pulse(e.clientX, e.clientY);
});

if (matchMedia("(hover: hover) and (pointer: fine)").matches) {
  $$(".btn").forEach((b) => {
    b.addEventListener("pointermove", (e) => {
      if (isStill()) return;
      const r = b.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      b.style.setProperty("--bx", `${x * 12}px`); b.style.setProperty("--by", `${y * 9}px`);
      b.style.setProperty("--ry", `${x * 16}deg`); b.style.setProperty("--rx", `${-y * 22}deg`);
    });
    b.addEventListener("pointerleave", () => ["--bx", "--by", "--rx", "--ry"].forEach((v) => b.style.removeProperty(v)));
  });
}

/* ---------- Headings and blocks arrive as they enter ---------- */

const seen = new IntersectionObserver((entries) => entries.forEach((e) => {
  if (e.isIntersecting) { e.target.classList.add("in"); seen.unobserve(e.target); }
}), { rootMargin: "0px 0px -8% 0px" });

/* ---------- Easter egg: type "cat6", or tap the name in the header six times ---------- */

const eggNote = $("egg-note");
let eggOn = false, eggTimer = 0, typed = "", taps = [];

function endEgg(now = false) {
  if (!eggOn) return;
  root.classList.remove("egg");
  world?.endCats(now);
  if (now) closeEgg();
}
function closeEgg() {
  eggOn = false;
  clearTimeout(eggTimer);
  root.classList.remove("egg");
  eggNote.textContent = "";
}
function playEgg() {
  if (eggOn) return;
  eggOn = true;
  eggNote.textContent = "You found the Cat6. Good for 10 gigabit and a long nap.";
  // Without 3D or with reduced motion, the note is the whole surprise.
  if (!world || isStill()) { eggTimer = setTimeout(closeEgg, 6000); return; }
  setMenu(false);
  root.classList.add("egg");
  world.playCats(closeEgg).catch(closeEgg);
}

document.addEventListener("keydown", (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key.length === 1) {
    typed = (typed + e.key.toLowerCase()).slice(-4);
    if (typed === "cat6") { typed = ""; playEgg(); return; }
  }
  if (["Escape", "Tab", " ", "PageDown", "PageUp", "ArrowDown", "ArrowUp", "Home", "End"].includes(e.key)) endEgg();
});
for (const type of ["wheel", "touchmove"]) addEventListener(type, () => endEgg(), { passive: true });
document.querySelector(".brand").addEventListener("click", (e) => {
  const now = performance.now();
  taps = [...taps.filter((t) => now - t < 3000), now];
  if (taps.length < 6) return;
  taps = []; e.preventDefault(); playEgg();
});
console.info("Every network has a stray cable somewhere. This one answers to \"cat6\".");

/* ---------- The 3D world ---------- */

function dropWorld() {
  // No 3D after all: fall back to the plain page, which shows everything.
  const t = timeAt(scrollY);
  endEgg(true);
  world?.dispose(); world = null;
  root.classList.remove("gl", "ready");
  $("route").hidden = true;
  $$("#projects-list .panel").forEach((p) => { p.removeAttribute("role"); p.removeAttribute("aria-labelledby"); });
  const el = $$("[data-scene]").filter((s) => +s.dataset.scene <= t).pop();
  if (el && t > 0.5) el.scrollIntoView();
  paintNav();
}

async function startWorld(content) {
  if (!hasGL()) return;
  try {
    const { createWorld } = await import("./scene/world.js");
    world = await createWorld({ canvas, content, reduced: isStill() });
  } catch (err) {
    console.info("3D scene unavailable, showing the plain page.", err?.message || err);
    dropWorld();
    return;
  }
  // ?debug gives the checks in .claude/skills/verify a handle on the world.
  if (new URLSearchParams(location.search).has("debug")) window.debugWorld = { world, scrollForTime, timeAt, apps, dropWorld };
  canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); if (world) dropWorld(); });
  world.jump(timeAt(scrollY));
  if (isStill()) { shown = stillPose(timeAt(scrollY)); drawStill(); } else world.start();
  root.classList.add("ready");

  let last = performance.now();
  requestAnimationFrame(function turn(now) {
    if (!world) return;
    requestAnimationFrame(turn);
    const dt = clamp((now - last) / 1000, 0, 0.06);
    last = now;
    if (isStill()) return;
    apps.angle += (apps.goal - apps.angle) * (1 - Math.exp(-dt * 7));
    world.state.appSpin = apps.angle;
  });
}

let resizeTimer = 0, lastW = innerWidth;
addEventListener("resize", () => {
  clearTimeout(resizeTimer);
  // On phones the address bar changes the height all the time; only a new width needs a rebuild.
  const rebuild = innerWidth !== lastW || !matchMedia("(pointer: coarse)").matches;
  resizeTimer = setTimeout(() => {
    lastW = innerWidth;
    if (world && rebuild) { world.resize(); if (isStill()) drawStill(); }
    measure();
  }, 120);
});
addEventListener("scroll", onScroll, { passive: true });

/* ---------- Start ---------- */

const scene = { name: $("hero-name").textContent, figure: "220+", apps: 5 };

async function main() {
  // no-cache: revalidate every load so content.json edits show immediately
  // (GitHub Pages otherwise lets browsers reuse it for 10 minutes).
  const res = await fetch("content.json", { cache: "no-cache" });
  if (!res.ok) throw new Error(`content.json: HTTP ${res.status}`);
  const data = await res.json();

  renderProfile(data);
  const banded = renderWork(data.projects);
  renderRun(data.currentRole, data.skills);
  renderExperience(data.experience);
  renderProjects(data.additionalProjects);
  renderEducation(data);
  renderTestimonials(data.testimonials);
  $("content").hidden = false;
  scene.name = data.profile.shortName;
  scene.figure = banded?.figure || scene.figure;
  scene.apps = data.additionalProjects.length;
  initApps();
}

main().catch((err) => {
  console.error("Failed to load content.json:", err);
  const box = $("load-error");
  box.innerHTML = 'The rest of this page could not be loaded. Please refresh, or see my <a href="resume.pdf">resume (PDF)</a>.';
  box.hidden = false;
}).finally(() => {
  buildRoute();
  measure();
  // The target of a link such as /#work did not exist until now.
  if (location.hash.length > 1) $(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView();
  $$(".huge, .wide, .rise").forEach((el) => seen.observe(el));
  onScroll();
  // Fonts, opened details and resized text move the stops.
  // Its own timer: sharing the window's would cancel the 3D resize and leave the picture stretched.
  let flowTimer = 0;
  new ResizeObserver(() => { clearTimeout(flowTimer); flowTimer = setTimeout(measure, 80); }).observe($("main"));
  startWorld(scene);
});
