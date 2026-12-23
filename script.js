/* Fills the page from content.json. Edit content.json to change what the
   site says; this file only handles layout, the theme and the phone menu. */

const $ = (id) => document.getElementById(id);
const root = document.documentElement;

/* ---------- Theme ---------- */

const themeBtn = $("theme-toggle");

function savedTheme() {
  try {
    const t = localStorage.getItem("theme");
    return t === "light" || t === "dark" ? t : null;
  } catch (e) {
    return null;
  }
}

function applyTheme(theme) {
  root.dataset.theme = theme;
  themeBtn.setAttribute("aria-label", `Switch to ${theme === "dark" ? "light" : "dark"} theme`);
  document.querySelector('meta[name="theme-color"]').content = theme === "dark" ? "#17191d" : "#ffffff";
}

applyTheme(root.dataset.theme);
themeBtn.addEventListener("click", () => {
  const next = root.dataset.theme === "dark" ? "light" : "dark";
  applyTheme(next);
  try { localStorage.setItem("theme", next); } catch (e) {}
});
matchMedia("(prefers-color-scheme: dark)").addEventListener("change", (e) => {
  if (!savedTheme()) applyTheme(e.matches ? "dark" : "light");
});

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
  openedForPrint = [...document.querySelectorAll("details:not([open])")];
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

// Work items: "layout" in content.json picks one of these.
const WORK = {
  feature: (p) => `
    <article>
      <h3>${esc(p.title)}</h3>
      <p class="desc">${esc(p.description)}</p>
      <p class="result">${esc(p.result)}</p>
      ${list(p.points)}
      ${tools(p.tech)}
    </article>`,

  band: (p) => `
    <article class="wrap band-grid">
      <p class="figure"><b>${esc(p.figure)}</b> <span>${esc(p.figureLabel)}</span></p>
      <div class="band-text">
        <h3>${esc(p.title)}</h3>
        <p class="tag-line">${esc(p.tag)}</p>
        <p>${esc(p.description)}</p>
      </div>
      <ol class="steps">${p.steps.map((s) => `<li><span>${esc(s)}</span></li>`).join("")}</ol>
      <div class="band-points">${list(p.points)}${tools(p.tech)}</div>
    </article>`,

  compact: (p) => `
    <article>
      <h3>${esc(p.title)}</h3>
      <p class="desc">${esc(p.description)}</p>
      ${list(p.points)}
      ${tools(p.tech)}
    </article>`,
};

function renderWork(projects) {
  // Neighbours with the same layout share one group.
  const groups = [];
  projects.forEach((p) => {
    const layout = WORK[p.layout] ? p.layout : "compact";
    const last = groups[groups.length - 1];
    if (last && last.layout === layout) last.items.push(p);
    else groups.push({ layout, items: [p] });
  });
  $("work-list").innerHTML = groups
    .map((g) => {
      const items = g.items.map(WORK[g.layout]).join("");
      return g.layout === "band"
        ? `<div class="band">${items}</div>`
        : `<div class="wrap pair ${g.layout}">${items}</div>`;
    })
    .join("");
}

function renderRun(role, skills) {
  if (role.heading) $("run-h").textContent = role.heading;
  // Row ids come from each area's icon: run-network, run-security, run-server, run-storage.
  $("run-list").innerHTML = role.areas
    .map((a) => `
      <div class="row" id="run-${a.icon === "shield" ? "security" : esc(a.icon)}">
        <h3>${esc(a.title)}</h3>
        <p>${esc(a.text)}</p>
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

function renderExperience(jobs) {
  $("experience-list").innerHTML = jobs
    .map((job) => {
      const head = `
        <span class="period">${esc(job.period)}</span>
        <div class="job"><h3>${esc(job.role)}</h3><p>${esc(job.company)}</p></div>`;
      return job.current
        ? `<div class="job-item"><div class="job-head">${head}</div>${list(job.bullets)}</div>`
        : `<details class="job-item"><summary class="job-head">${head}<span class="toggle"></span></summary>${list(job.bullets)}</details>`;
    })
    .join("");
}

function renderProjects(projects) {
  $("projects-list").insertAdjacentHTML("beforeend", projects
    .map((p) => `
      <article class="project">
        <h3>${esc(p.title)}</h3>
        <p class="tag-line">${esc(p.status)}</p>
        <p>${esc(p.description)}</p>
        ${p.privateNote ? `<p class="note">${esc(p.privateNote)}</p>` : ""}
        ${p.link ? `<p><a href="${esc(p.link)}" target="_blank" rel="noopener">${esc(p.linkLabel || "View project")}</a></p>` : ""}
        ${(p.screenshots || []).map((src) => `<img src="${esc(src)}" alt="Screenshot of ${esc(p.title)}" loading="lazy">`).join("")}
        <details><summary>How it's built</summary>${list(p.points)}</details>
      </article>`)
    .join(""));
}

function renderEducation(data) {
  const entry = (title, detail, period) =>
    `<p><b>${esc(title)}</b><br>${esc(detail)}<br><span class="muted">${esc(period)}</span></p>`;
  $("education-list").innerHTML = `
    <div><h2>Education</h2>${data.education.map((e) => entry(e.institution, e.detail, e.period)).join("")}</div>
    <div><h2>Certification</h2>${data.certifications.map((c) => entry(c.title, c.detail, c.period)).join("")}</div>
    <div><h2>Languages</h2>${data.languages.map((l) => `<p><b>${esc(l.name)}</b><br>${esc(l.level)}</p>`).join("")}</div>`;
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
  const links = (attr, href) => document.querySelectorAll(`[${attr}]`).forEach((a) => {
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

async function main() {
  // no-cache: revalidate every load so content.json edits show immediately
  // (GitHub Pages otherwise lets browsers reuse it for 10 minutes).
  const res = await fetch("content.json", { cache: "no-cache" });
  if (!res.ok) throw new Error(`content.json: HTTP ${res.status}`);
  const data = await res.json();

  renderProfile(data);
  renderWork(data.projects);
  renderRun(data.currentRole, data.skills);
  renderExperience(data.experience);
  renderProjects(data.additionalProjects);
  renderEducation(data);
  renderTestimonials(data.testimonials);
  $("content").hidden = false;

  // The target of a link such as /#work did not exist until now.
  if (location.hash.length > 1) $(location.hash.slice(1))?.scrollIntoView();
}

main().catch((err) => {
  console.error("Failed to load content.json:", err);
  const box = $("load-error");
  box.innerHTML = 'The rest of this page could not be loaded. Please refresh, or see my <a href="resume.pdf">resume (PDF)</a>.';
  box.hidden = false;
});
