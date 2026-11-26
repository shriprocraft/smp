/* SMP INNOVATIONS — site behaviour (Baseline-style motion system)
   - Lenis smooth scroll (loaded from the import map; falls back to native scroll)
   - rAF spring engine ({tension, friction}) for reveals, hovers, overlays
   - Existing features kept: enquiry form (validation, spam check, WhatsApp/endpoint),
     portfolio filters + lightbox, lazy map, analytics events, toasts */

/* ---------- Config ----------
   FORM_ENDPOINT: set to a form backend URL (Formspree, Getform, Web3Forms, your own API)
   that accepts a JSON POST. Leave empty and the enquiry form sends the details
   to WhatsApp (+91 97875 51964) instead, so no enquiry is lost. */
const CONFIG = {
  FORM_ENDPOINT: "",
  WHATSAPP: "919787551964",
  MIN_FILL_MS: 3000
};

const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
const html = document.documentElement;
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
const isMobile = () => matchMedia("(max-width: 768px)").matches;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/* =========================================================================
   Adaptive scale-up above 1920px (media queries handle scale-down)
   ========================================================================= */
const FONT_BASE = 16, BASE_W = 1920, COEF = 0.6666;
function adaptFont() {
  const reduction = ((BASE_W - innerWidth) / BASE_W) * 100 * COEF;
  const size = FONT_BASE - (FONT_BASE * reduction) / 100;
  if (size > FONT_BASE) html.style.fontSize = size + "px";
  else html.style.removeProperty("font-size");
}
adaptFont();
addEventListener("resize", adaptFont);

/* =========================================================================
   Spring engine
   ========================================================================= */
const DEFAULTS = { x: 0, y: 0, scale: 1, rotate: 0, opacity: 1 };
const active = new Set();
let lastT = performance.now();

function parseProps(str) {
  const o = {};
  (str || "").split(",").forEach(p => {
    const [k, v] = p.split(":").map(s => s && s.trim());
    if (k) o[k] = parseFloat(v);
  });
  return o;
}
function parseCfg(str, fallback) {
  if (!str) return fallback || [170, 26];
  const [t, f] = str.split(",").map(Number);
  return [t, f];
}

function applyStyle(el, s) {
  const x = s.x || 0, y = s.y || 0, sc = s.scale == null ? 1 : s.scale, r = s.rotate || 0;
  const identity = Math.abs(x) < .01 && Math.abs(y) < .01 && Math.abs(sc - 1) < .0005 && Math.abs(r) < .01;
  el.style.transform = identity ? "" : `translate3d(${x}px, ${y}px, 0) scale(${sc}) rotate(${r}deg)`;
  if ("opacity" in s) el.style.opacity = s.opacity >= .999 ? "1" : String(Math.max(0, s.opacity));
}

function animator(el, initial) {
  const a = {
    el, x: { ...initial }, v: {}, t: { ...initial }, k: 170, c: 26, start: 0, onRest: null,
    to(target, cfg, delay, onRest) {
      Object.keys(target).forEach(key => {
        if (!(key in a.x)) { a.x[key] = DEFAULTS[key]; }
        if (!(key in a.v)) a.v[key] = 0;
      });
      Object.assign(a.t, target);
      [a.k, a.c] = cfg || [170, 26];
      a.start = performance.now() + (delay || 0);
      a.onRest = onRest || null;
      if (reduceMotion) { Object.assign(a.x, a.t); applyStyle(el, a.x); onRest && onRest(); return a; }
      active.add(a);
      kick();
      return a;
    },
    set(state) { Object.assign(a.x, state); Object.assign(a.t, state); Object.keys(state).forEach(k => a.v[k] = 0); applyStyle(el, a.x); return a; }
  };
  Object.keys(initial).forEach(k => a.v[k] = 0);
  applyStyle(el, a.x);
  return a;
}

function stepSprings(now) {
  const elapsed = Math.min(64, now - lastT) / 1000;
  lastT = now;
  const n = Math.max(1, Math.ceil(elapsed / 0.004));
  const dt = elapsed / n;
  active.forEach(a => {
    if (now < a.start) return;
    let resting = true;
    for (const key in a.t) {
      let x = a.x[key], v = a.v[key] || 0;
      const target = a.t[key];
      for (let i = 0; i < n; i++) {
        v += (-a.k * (x - target) - a.c * v) * dt;
        x += v * dt;
      }
      const prec = (key === "opacity" || key === "scale") ? 0.001 : 0.05;
      if (Math.abs(x - target) < prec && Math.abs(v) < prec * 10) { x = target; v = 0; } else resting = false;
      a.x[key] = x; a.v[key] = v;
    }
    applyStyle(a.el, a.x);
    if (resting) { active.delete(a); a.onRest && a.onRest(); }
  });
}

/* Single rAF loop: springs + parallax + Lenis */
let lenis = null;
let rafOn = false;
function kick() { if (!rafOn) { rafOn = true; lastT = performance.now(); requestAnimationFrame(frame); } }
function frame(t) {
  if (lenis) lenis.raf(t);
  stepSprings(t);
  updateParallax();
  if (active.size || lenis || parallaxDirty) requestAnimationFrame(frame);
  else rafOn = false;
}

/* =========================================================================
   Lenis + scroll lock
   ========================================================================= */
let lockCount = 0;
function lockScroll() {
  lockCount++;
  html.classList.add("is-locked");
  if (lenis) lenis.stop();
}
function unlockScroll() {
  lockCount = Math.max(0, lockCount - 1);
  if (lockCount) return;
  html.classList.remove("is-locked");
  if (lenis) lenis.start();
}
function scrollToTarget(target) {
  const offset = -(parseFloat(getComputedStyle(html).fontSize) * 5);
  if (lenis) lenis.scrollTo(target === "top" ? 0 : target, { offset: target === "top" ? 0 : offset, duration: 1.2 });
  else if (target === "top") scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
  else scrollTo({ top: target.getBoundingClientRect().top + scrollY + offset, behavior: reduceMotion ? "auto" : "smooth" });
}

history.scrollRestoration = "manual";
window.scrollTo(0, 0);

import("lenis").then(({ default: Lenis }) => {
  lenis = new Lenis({ smoothWheel: true });
  if (lockCount) lenis.stop();
  lenis.on("scroll", () => { parallaxDirty = true; onScrollUI(); });
  kick();
}).catch(() => { /* CDN unavailable: native scrolling still works */ });

/* =========================================================================
   Analytics + toasts
   ========================================================================= */
function track(event, params) {
  params = params || {};
  try {
    if (typeof window.gtag === "function") window.gtag("event", event, params);
    else if (Array.isArray(window.dataLayer)) window.dataLayer.push(Object.assign({ event }, params));
  } catch (e) { /* analytics must never break the page */ }
}
document.addEventListener("click", e => {
  const el = e.target.closest("[data-track]");
  if (el) track(el.getAttribute("data-track"), { label: el.getAttribute("data-track-label") || "" });
});

const toastStack = $("#toasts");
function toast(type, title, msg, ms) {
  const t = document.createElement("div");
  t.className = "toast " + (type || "");
  t.innerHTML = "<div><strong></strong><p></p></div>";
  t.querySelector("strong").textContent = title;
  t.querySelector("p").textContent = msg || "";
  toastStack.appendChild(t);
  setTimeout(() => { t.classList.add("out"); setTimeout(() => t.remove(), 300); }, ms || 4500);
}

/* =========================================================================
   Text reveals (clip-mask words / lines, fade words)
   ========================================================================= */
function splitWords(el) {
  const words = el.textContent.trim().split(/\s+/);
  el.textContent = "";
  words.forEach((w, i) => {
    const outer = document.createElement("span"); outer.className = "w";
    const inner = document.createElement("span"); inner.className = "wi"; inner.textContent = w;
    outer.appendChild(inner); el.appendChild(outer);
    if (i < words.length - 1) el.appendChild(document.createTextNode(" "));
  });
}
function playReveal(el) {
  const kind = el.dataset.reveal;
  const isLines = kind === "lines";
  const stagger = +(el.dataset.stagger || (isLines ? 120 : 140));
  const dur = +(el.dataset.dur || (isLines ? 950 : 1100));
  const base = +(el.dataset.delay || 0);
  const ease = kind === "fade-words" ? "var(--ease-quart)" : "var(--ease-expo)";
  const items = $$(isLines ? ".li" : ".wi", el);
  el.classList.remove("is-in");
  items.forEach(i => { i.style.transition = "none"; });
  void el.offsetWidth;
  items.forEach((i, idx) => {
    const d = base + idx * stagger;
    i.style.transition = `transform ${dur}ms ${ease} ${d}ms, opacity ${dur}ms ${ease} ${d}ms`;
  });
  el.classList.add("is-in");
}

const readyQueue = [];
let isReady = false;
function whenReady(fn) { if (isReady) fn(); else readyQueue.push(fn); }

const ioOnce = new IntersectionObserver(entries => {
  entries.forEach(en => {
    if (!en.isIntersecting) return;
    ioOnce.unobserve(en.target);
    en.target.__inview && en.target.__inview();
  });
}, { rootMargin: "0px 0px -8% 0px", threshold: 0.12 });

$$("[data-reveal]").forEach(el => {
  if (el.dataset.reveal !== "lines") splitWords(el);
  if (el.hasAttribute("data-manual")) return;
  if (el.dataset.gate === "ready") whenReady(() => playReveal(el));
  else { el.__inview = () => playReveal(el); ioOnce.observe(el); }
});

/* =========================================================================
   In-view spring reveals
   ========================================================================= */
$$("[data-iv]").forEach(el => {
  const from = parseProps(el.dataset.iv);
  const to = {}; Object.keys(from).forEach(k => to[k] = DEFAULTS[k]);
  const cfg = parseCfg(el.dataset.ivCfg, [200, 26]);
  const delay = +(el.dataset.ivDelay || 0);
  const a = animator(el, from);
  const play = () => a.to(to, cfg, delay);
  if (el.dataset.ivGate === "ready") whenReady(play);
  else { el.__inview = play; ioOnce.observe(el); }
});

/* =========================================================================
   Hover springs (disabled on mobile)
   ========================================================================= */
$$("[data-hover]").forEach(el => {
  const [props, cfgStr] = el.dataset.hover.split("|");
  const to = parseProps(props);
  const from = Object.assign({}, ...Object.keys(to).map(k => ({ [k]: DEFAULTS[k] })), parseProps(el.dataset.hoverFrom));
  const cfg = parseCfg(cfgStr, [300, 20]);
  const a = animator(el, from);
  const root = el.closest("[data-hover-root]") || el;
  root.addEventListener("pointerenter", () => { if (!isMobile()) a.to(to, cfg); });
  root.addEventListener("pointerleave", () => a.to(from, cfg));
  root.addEventListener("focusin", () => { if (!isMobile()) a.to(to, cfg); });
  root.addEventListener("focusout", () => a.to(from, cfg));
});

/* =========================================================================
   Scroll-progress parallax
   ========================================================================= */
let parallaxDirty = true;
const parallaxEls = $$("[data-parallax]").map(el => {
  const [axis, from, to] = el.dataset.parallax.split(":");
  return { el, axis, from: +from, to: +to, root: el.closest("[data-parallax-root]") || el.parentElement };
});
function updateParallax() {
  if (!parallaxDirty || reduceMotion) return;
  parallaxDirty = false;
  const vh = innerHeight;
  parallaxEls.forEach(p => {
    const r = p.root.getBoundingClientRect();
    if (r.bottom < -200 || r.top > vh + 200) return;
    const prog = clamp((vh - r.top) / (vh + r.height), 0, 1);
    const v = p.from + (p.to - p.from) * prog;
    p.el.style.transform = p.axis === "y" ? `translate3d(0, ${v}%, 0)` : `translate3d(${v}%, 0, 0)`;
  });
}
addEventListener("scroll", () => { parallaxDirty = true; onScrollUI(); kick(); }, { passive: true });
addEventListener("resize", () => { parallaxDirty = true; kick(); });

/* =========================================================================
   Loader
   ========================================================================= */
const MIN_VISIBLE_MS = reduceMotion ? 200 : 1400, MAX_VISIBLE_MS = 2600, EXIT_MS = reduceMotion ? 0 : 850;
const loader = $("#loader");
lockScroll();
animator($("#loader-mark"), { opacity: 0, y: 16 }).to({ opacity: 1, y: 0 }, [200, 22]);
requestAnimationFrame(() => loader.classList.add("is-filling"));
let loaderStarted = false;
function startCountdown() {
  if (loaderStarted) return;
  loaderStarted = true;
  setTimeout(() => {
    isReady = true;
    html.classList.add("is-ready");
    readyQueue.splice(0).forEach(fn => fn());
    unlockScroll();
    window.scrollTo(0, 0);
    loader.classList.add("is-exit");
    setTimeout(() => loader.remove(), EXIT_MS + 50);
  }, MIN_VISIBLE_MS);
}
if (document.readyState === "complete") startCountdown();
else addEventListener("load", startCountdown);
setTimeout(startCountdown, MAX_VISIBLE_MS - MIN_VISIBLE_MS);

/* =========================================================================
   Carousel dots helper
   ========================================================================= */
function buildDots(container, count, label, onPick) {
  container.innerHTML = "";
  const dots = [];
  for (let i = 0; i < count; i++) {
    const b = document.createElement("button");
    b.type = "button"; b.className = "dot";
    b.setAttribute("aria-label", label(i));
    b.innerHTML = "<i></i>";
    b.addEventListener("click", () => onPick(i));
    container.appendChild(b); dots.push(b);
  }
  return idx => dots.forEach((d, i) => d.setAttribute("aria-current", String(i === idx)));
}

/* =========================================================================
   About: ghost-word carousel
   ========================================================================= */
/* The studio photo and its caption stay fixed; each slide changes the ghost words */
const ABOUT_SLIDES = [
  { words: ["Creative", "Ideas.", "Quality", "Designs."] },
  { words: ["Powerful", "Brand", "Visual", "Stories"] },
  { words: ["Design", "Print", "Photo", "Video"] }
];
const gws = $$("#ghost .gw");
let aboutIdx = 0, aboutSeen = false;
const setAboutDots = buildDots($("#about-dots"), ABOUT_SLIDES.length, i => "Show slide " + (i + 1), i => showAbout(i));
function playGhost() {
  gws.forEach((g, i) => {
    g.classList.remove("is-in");
    const inner = g.firstElementChild;
    inner.style.transitionDelay = "0ms";
    void g.offsetWidth;
    inner.style.transitionDelay = (i * 70) + "ms";
    g.classList.add("is-in");
  });
}
function showAbout(i, first) {
  aboutIdx = (i + ABOUT_SLIDES.length) % ABOUT_SLIDES.length;
  const s = ABOUT_SLIDES[aboutIdx];
  gws.forEach((g, k) => { g.firstElementChild.textContent = s.words[k]; });
  setAboutDots(aboutIdx);
  if (aboutSeen) playGhost();
}
showAbout(0, true);
$("#about-prev").addEventListener("click", () => showAbout(aboutIdx - 1));
$("#about-next").addEventListener("click", () => showAbout(aboutIdx + 1));
const ghostEl = $("#ghost");
ghostEl.__inview = () => { aboutSeen = true; playGhost(); };
ioOnce.observe(ghostEl);

/* =========================================================================
   Services accordion
   ========================================================================= */
const svcRows = $$(".svc-row");
function setRow(row, open) {
  row.classList.toggle("is-open", open);
  $(".svc-head", row).setAttribute("aria-expanded", String(open));
}
svcRows.forEach(row => {
  $(".svc-head", row).addEventListener("click", () => {
    const open = !row.classList.contains("is-open");
    svcRows.forEach(r => setRow(r, false));
    setRow(row, open);
    if (open) track("service_open", { label: $(".svc-kind", row).textContent });
  });
});
setRow(svcRows[0], true);

/* =========================================================================
   Compact sticky bar
   ========================================================================= */
const miniBar = $("#mini-bar");
const hero = $(".hero");
function onScrollUI() {
  const past = hero.getBoundingClientRect().bottom < innerHeight * 0.25;
  miniBar.classList.toggle("is-on", past && !html.classList.contains("menu-open"));
  html.classList.toggle("past-hero", past);
}
onScrollUI();

/* =========================================================================
   Active navigation (scroll-spy) — current section link turns red
   ========================================================================= */
const navLinks = $$(".hdr-nav a, .mini-nav a, .menu-nav a");
const spy = new IntersectionObserver(entries => {
  entries.forEach(en => {
    if (!en.isIntersecting) return;
    const id = "#" + en.target.id;
    navLinks.forEach(a => {
      const on = a.getAttribute("href") === id;
      a.classList.toggle("is-current", on);
      if (on) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current");
    });
  });
}, { rootMargin: "-45% 0px -50% 0px" });
["home", "about", "services", "work", "contact"].forEach(id => { const s = document.getElementById(id); if (s) spy.observe(s); });

/* =========================================================================
   Fullscreen menu
   ========================================================================= */
const menu = $("#menu");
const menuBg = animator($(".menu-bg", menu), { opacity: 0 });
const menuPanel = animator($(".menu-panel", menu), { opacity: 0, y: -24 });
const menuLinks = $$(".menu-nav a", menu).map(a => animator(a, { opacity: 0, y: 28 }));
let menuOpen = false, menuTimer = null, lastFocus = null;
function openMenu() {
  if (menuOpen) return;
  menuOpen = true; clearTimeout(menuTimer);
  lastFocus = document.activeElement;
  menu.classList.add("is-open"); menu.setAttribute("aria-hidden", "false");
  html.classList.add("menu-open"); onScrollUI();
  $$("[data-open-menu]").forEach(b => b.setAttribute("aria-expanded", "true"));
  lockScroll();
  menuBg.to({ opacity: 1 }, [260, 30]);
  menuPanel.to({ opacity: 1, y: 0 }, [220, 28]);
  menuLinks.forEach((a, i) => a.set({ opacity: 0, y: 28 }).to({ opacity: 1, y: 0 }, [200, 26], 120 + i * 70));
  setTimeout(() => $(".menu-top .round-btn", menu).focus(), 80);
}
function closeMenu(restoreFocus) {
  if (!menuOpen) return;
  menuOpen = false;
  menuBg.to({ opacity: 0 }, [260, 30]);
  menuPanel.to({ opacity: 0, y: -24 }, [220, 28]);
  menuLinks.forEach(a => a.to({ opacity: 0, y: 28 }, [260, 30]));
  html.classList.remove("menu-open");
  $$("[data-open-menu]").forEach(b => b.setAttribute("aria-expanded", "false"));
  unlockScroll();
  menuTimer = setTimeout(() => { menu.classList.remove("is-open"); menu.setAttribute("aria-hidden", "true"); onScrollUI(); }, 420);
  if (restoreFocus !== false && lastFocus) lastFocus.focus({ preventScroll: true });
}
$$("[data-open-menu]").forEach(b => b.addEventListener("click", openMenu));
$$("[data-close-menu]", menu).forEach(b => b.addEventListener("click", e => { if (b.tagName !== "A") { e.preventDefault(); closeMenu(); } }));

/* =========================================================================
   Quote modal — hosts the enquiry form (moved in on open, back on close)
   ========================================================================= */
const modal = $("#modal");
const modalBg = animator($(".modal-bg", modal), { opacity: 0 });
const modalPanel = animator($(".modal-panel", modal), { opacity: 0, y: 28, scale: 0.96 });
const formCard = $("#form-card");
const formHome = $("#form-home");
const modalSlot = $("#modal-slot");
let modalOpen = false, modalTimer = null, modalReturn = null;
function openModal(service) {
  if (modalOpen) return;
  modalOpen = true; clearTimeout(modalTimer);
  modalReturn = document.activeElement;
  if (!successEl.hidden) resetForm();
  modalSlot.appendChild(formCard);
  if (service) { serviceSelect.value = service; clearError("service"); }
  modal.classList.add("is-open"); modal.setAttribute("aria-hidden", "false"); html.classList.add("modal-open");
  lockScroll();
  modalBg.to({ opacity: 1 }, [240, 30]);
  modalPanel.set({ opacity: 0, y: 28, scale: 0.96 }).to({ opacity: 1, y: 0, scale: 1 }, [240, 26]);
  playReveal($("#modal-title"));
  setTimeout(() => $("#f-name").focus({ preventScroll: true }), 120);
}
function closeModal() {
  if (!modalOpen) return;
  modalOpen = false;
  html.classList.remove("modal-open");
  modalBg.to({ opacity: 0 }, [240, 30]);
  modalPanel.to({ opacity: 0, y: 28, scale: 0.96 }, [240, 26]);
  unlockScroll();
  modalTimer = setTimeout(() => {
    modal.classList.remove("is-open"); modal.setAttribute("aria-hidden", "true");
    formHome.appendChild(formCard);
    if (!successEl.hidden) resetForm();
  }, 350);
  if (modalReturn) modalReturn.focus({ preventScroll: true });
}
$$("[data-close-modal]", modal).forEach(b => b.addEventListener("click", closeModal));

document.addEventListener("keydown", e => {
  if (e.key !== "Escape") return;
  if (modalOpen) closeModal(); else if (menuOpen) closeMenu();
});
/* Keep keyboard focus inside open overlays */
document.addEventListener("keydown", e => {
  if (e.key !== "Tab") return;
  const scope = modalOpen ? $(".modal-panel", modal) : menuOpen ? $(".menu-panel", menu) : null;
  if (!scope) return;
  const f = $$("a[href], button:not([disabled]), input:not([tabindex='-1']), select, textarea", scope).filter(x => x.offsetParent !== null);
  if (!f.length) return;
  if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
  else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
});

/* =========================================================================
   In-page links: quote modal, service rows, smooth scroll
   ========================================================================= */
document.addEventListener("click", e => {
  const a = e.target.closest('a[href^="#"]');
  if (!a || e.defaultPrevented) return;
  const hash = a.getAttribute("href");
  if (a.hasAttribute("data-open-quote") || hash === "#enquiry") {
    e.preventDefault();
    const fromMenu = menuOpen;
    if (fromMenu) closeMenu(false);
    setTimeout(() => openModal(a.dataset.service), fromMenu ? 250 : 0);
    return;
  }
  if (hash === "#" || hash.length < 2) return;
  const target = hash === "#home" ? "top" : document.getElementById(hash.slice(1));
  if (!target) return;
  e.preventDefault();
  if (menuOpen) closeMenu(false);
  if (modalOpen) closeModal();
  if (target !== "top" && target.classList.contains("svc-row")) { svcRows.forEach(r => setRow(r, r === target)); }
  setTimeout(() => scrollToTarget(target), menuOpen ? 60 : 0);
  if (target !== "top" && target.contains(form)) setTimeout(() => { if (!form.hidden) $("#f-name").focus({ preventScroll: true }); }, 1100);
  history.replaceState(null, "", hash === "#home" ? location.pathname : hash);
});

/* =========================================================================
   Portfolio (data from js/portfolio.js)
   ========================================================================= */
const grid = $("#portfolio-grid");
const items = window.SMP_PORTFOLIO || [];
const cats = window.SMP_PORTFOLIO_CATEGORIES || [];
const lightbox = $("#lightbox");
const waLink = text => "https://wa.me/" + CONFIG.WHATSAPP + "?text=" + encodeURIComponent(text);

// An item may list one category (string) or several (array); `base` points to responsive AVIF/WebP files
const catsOf = it => [].concat(it.category);
const imgSrc = it => (it.base ? `${it.base}-768.webp` : it.image);
function renderPortfolio(filter) {
  grid.innerHTML = "";
  const frag = document.createDocumentFragment();
  const nodes = [];
  items.filter(it => filter === "all" || catsOf(it).includes(filter)).forEach(it => {
    const fig = document.createElement("figure");
    fig.className = "pf-item";
    const btn = document.createElement("button");
    btn.type = "button";
    btn.setAttribute("aria-label", "View larger: " + (it.title || it.alt));
    const img = document.createElement("img");
    img.src = imgSrc(it); img.alt = it.alt || ""; img.loading = "lazy"; img.decoding = "async"; img.width = 1280; img.height = 960;
    if (it.base) {
      // Responsive AVIF + WebP for generated/optimised assets
      const sizes = "(min-width: 1025px) 25vw, (min-width: 641px) 50vw, 100vw";
      const pic = document.createElement("picture");
      [["image/avif", "avif"], ["image/webp", "webp"]].forEach(([type, ext]) => {
        const s = document.createElement("source");
        s.type = type; s.sizes = sizes; s.srcset = `${it.base}-768.${ext} 768w, ${it.base}-1280.${ext} 1280w`;
        pic.appendChild(s);
      });
      img.sizes = sizes;
      pic.appendChild(img);
      btn.appendChild(pic);
    } else btn.appendChild(img);
    btn.addEventListener("click", () => openLightbox(it));
    fig.appendChild(btn);
    const cap = document.createElement("figcaption");
    cap.className = "pf-cap";
    cap.innerHTML = '<p class="pf-cat"></p>' + (it.title ? "<h3></h3>" : "") + (it.description ? '<p class="pf-desc"></p>' : "");
    cap.querySelector(".pf-cat").textContent = catsOf(it).join(" · ");
    if (it.title) cap.querySelector("h3").textContent = it.title;
    if (it.description) cap.querySelector(".pf-desc").textContent = it.description;
    fig.appendChild(cap);
    nodes.push(fig);
  });

  // Categories without real work yet: invite visitors to request samples (no fabricated projects)
  const withWork = {};
  items.forEach(it => { catsOf(it).forEach(c => { withWork[c] = true; }); });
  cats.forEach(c => {
    if (withWork[c.name] || (filter !== "all" && filter !== c.name)) return;
    const slot = document.createElement("div");
    slot.className = "pf-slot";
    slot.innerHTML = '<div><p class="pf-cat"></p><h3></h3><p class="pf-blurb"></p></div><a target="_blank" rel="noopener" data-track="portfolio_sample_request"></a>';
    slot.querySelector(".pf-cat").textContent = c.name;
    slot.querySelector("h3").textContent = "Ask for " + c.name.toLowerCase() + " samples";
    slot.querySelector(".pf-blurb").textContent = c.blurb;
    const a = slot.querySelector("a");
    a.href = waLink("Hi SMP INNOVATIONS, please share some " + c.name + " samples.");
    a.textContent = "Request samples on WhatsApp";
    a.setAttribute("data-track-label", c.name);
    nodes.push(slot);
  });

  if (filter === "all") {
    const cta = document.createElement("a");
    cta.className = "pf-cta";
    cta.href = "#enquiry";
    cta.setAttribute("data-open-quote", "");
    cta.setAttribute("data-track", "quote_click");
    cta.setAttribute("data-track-label", "portfolio");
    cta.innerHTML = "<strong>Have a project in mind?</strong><span>Tell us what you need and get a free quote.</span>";
    nodes.push(cta);
  }

  if (!nodes.length) {
    const empty = document.createElement("div");
    empty.className = "pf-empty";
    empty.innerHTML = 'No work to show in this category yet. <a target="_blank" rel="noopener">Ask us for samples on WhatsApp</a>.';
    empty.querySelector("a").href = waLink("Hi SMP INNOVATIONS, please share some work samples.");
    nodes.push(empty);
  }
  nodes.forEach((n, i) => {
    frag.appendChild(n);
    animator(n, { opacity: 0, y: 24 }).to({ opacity: 1, y: 0 }, [200, 26], i * 60);
  });
  grid.appendChild(frag);
}
function openLightbox(it) {
  $("#lb-img").src = it.base ? `${it.base}-1280.webp` : it.image;
  $("#lb-img").alt = it.alt || "";
  $("#lb-cat").textContent = catsOf(it).join(" · ");
  $("#lb-title").textContent = it.title || "";
  $("#lb-desc").textContent = it.description || "";
  track("portfolio_open", { category: catsOf(it)[0], title: it.title || "" });
  if (typeof lightbox.showModal === "function") { lightbox.showModal(); lockScroll(); }
}
lightbox.addEventListener("close", unlockScroll);
$(".lb-close").addEventListener("click", () => lightbox.close());
lightbox.addEventListener("click", e => { if (e.target === lightbox) lightbox.close(); });

$$(".filter").forEach(b => {
  b.addEventListener("click", () => {
    $$(".filter").forEach(x => { x.classList.toggle("is-active", x === b); x.setAttribute("aria-pressed", String(x === b)); });
    const f = b.getAttribute("data-filter");
    renderPortfolio(f);
    track("portfolio_filter", { category: f });
  });
});
grid.__inview = () => renderPortfolio("all");
ioOnce.observe(grid);

/* =========================================================================
   Map: load on demand / when near viewport
   ========================================================================= */
const mapIframe = $("#map-iframe");
const mapPh = $("#map-placeholder");
function loadMap() {
  if (!mapIframe.dataset.src) return;
  mapIframe.src = mapIframe.dataset.src;
  mapIframe.removeAttribute("data-src");
  mapIframe.hidden = false;
  mapPh.hidden = true;
}
$("#load-map").addEventListener("click", loadMap);
const mio = new IntersectionObserver(en => { if (en[0].isIntersecting) { loadMap(); mio.disconnect(); } }, { rootMargin: "300px" });
mio.observe($(".map-frame"));

/* =========================================================================
   Enquiry form
   ========================================================================= */
const form = $("#enquiry");
const submitBtn = $("#f-submit");
const serviceSelect = $("#f-service");
const successEl = $("#form-success");
let startedAt = Date.now();

const rules = {
  name: v => !v ? "Enter your full name." : v.length < 2 ? "Name must be at least 2 characters." : "",
  phone: v => {
    let d = v.replace(/\D/g, "");
    if (!d) return "Enter your phone number so we can call you back.";
    if (d.length === 12 && d.indexOf("91") === 0) d = d.slice(2);
    else if (d.length === 11 && d[0] === "0") d = d.slice(1);
    if (d.length !== 10 || !/^[6-9]/.test(d)) return "Enter a valid 10-digit mobile number, e.g. 98765 43210.";
    return "";
  },
  email: v => !v ? "" : (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? "" : "Enter a valid email address, e.g. you@business.com, or leave it empty."),
  service: v => v ? "" : "Choose the service you need.",
  details: v => !v ? "Tell us briefly what you need." : v.length < 10 ? "Add a little more detail (at least 10 characters)." : ""
};
const field = name => form.elements[name];
function setError(name, msg) {
  field(name).closest(".field").classList.add("has-error");
  field(name).setAttribute("aria-invalid", "true");
  field(name).setAttribute("aria-describedby", "e-" + name);
  $("#e-" + name).textContent = msg;
}
function clearError(name) {
  field(name).closest(".field").classList.remove("has-error");
  field(name).removeAttribute("aria-invalid");
  $("#e-" + name).textContent = "";
}
Object.keys(rules).forEach(name => {
  const el = field(name);
  el.addEventListener(el.tagName === "SELECT" ? "change" : "blur", () => {
    const msg = rules[name](el.value.trim());
    if (msg) setError(name, msg); else clearError(name);
  });
  el.addEventListener("input", () => {
    if (el.closest(".field").classList.contains("has-error") && !rules[name](el.value.trim())) clearError(name);
  });
});
function setBusy(busy) {
  submitBtn.classList.toggle("is-busy", busy);
  submitBtn.disabled = busy;
  submitBtn.setAttribute("aria-busy", String(busy));
  submitBtn.querySelector(".btn-label").textContent = busy ? "Sending…" : "Send Enquiry";
}
function showSuccess(title, text) {
  $("#success-title").textContent = title;
  $("#success-text").textContent = text;
  form.hidden = true;
  successEl.hidden = false;
  animator(successEl, { opacity: 0, y: 16 }).to({ opacity: 1, y: 0 }, [220, 24]);
  $("#success-done").focus({ preventScroll: true });
}
function resetForm() {
  form.reset();
  Object.keys(rules).forEach(clearError);
  form.hidden = false;
  successEl.hidden = true;
  startedAt = Date.now();
}
$("#success-done").addEventListener("click", () => { if (modalOpen) closeModal(); else resetForm(); });

form.addEventListener("submit", e => {
  e.preventDefault();
  if (submitBtn.disabled) return;
  const data = {};
  const errors = [];
  Object.keys(rules).forEach(name => {
    const v = field(name).value.trim();
    data[name] = v;
    const msg = rules[name](v);
    if (msg) { setError(name, msg); errors.push({ name, msg }); } else clearError(name);
  });
  if (errors.length) {
    field(errors[0].name).focus();
    toast("err", errors.length === 1 ? "Check one field" : "Check " + errors.length + " fields", errors[0].msg);
    return;
  }
  // Spam protection: honeypot filled or form submitted unrealistically fast
  if (field("website").value || Date.now() - startedAt < CONFIG.MIN_FILL_MS) {
    toast("err", "Enquiry not sent", "Please wait a moment and press Send Enquiry again.");
    startedAt = Date.now() - CONFIG.MIN_FILL_MS + 1500;
    return;
  }
  setBusy(true);
  const first = data.name.split(" ")[0] || "there";
  const message =
    "New enquiry from website\n" +
    "Name: " + data.name + "\n" +
    "Phone: " + data.phone + "\n" +
    (data.email ? "Email: " + data.email + "\n" : "") +
    "Service: " + data.service + "\n" +
    "Details: " + data.details;

  if (!CONFIG.FORM_ENDPOINT) {
    // No backend configured: hand the enquiry to WhatsApp (opened synchronously so pop-up blockers allow it)
    const win = window.open(waLink(message), "_blank");
    if (win) { try { win.opener = null; } catch (err) { /* ignore */ } }
    track("enquiry_submit", { service: data.service, method: "whatsapp" });
    setTimeout(() => {
      setBusy(false);
      if (!win) window.location.href = waLink(message); // pop-up blocked: open WhatsApp in this tab
      showSuccess("Enquiry ready in WhatsApp", "Thanks, " + first + " — press send in WhatsApp and our team will get back to you with a quote.");
      toast("ok", "Enquiry ready in WhatsApp", "Press send in WhatsApp and we'll get back to you with a quote.", 6000);
    }, 700);
    return;
  }

  fetch(CONFIG.FORM_ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json", "Accept": "application/json" },
    body: JSON.stringify(Object.assign({ source: "website", message }, data))
  }).then(res => {
    if (!res.ok) throw new Error("HTTP " + res.status);
    track("enquiry_submit", { service: data.service, method: "form" });
    showSuccess("Enquiry sent", "Thanks, " + first + " — we'll contact you on " + data.phone + " soon.");
    toast("ok", "Enquiry sent", "Thank you, " + first + ". We'll contact you on " + data.phone + " soon.", 6000);
  }).catch(() => {
    toast("err", "Enquiry not sent", "Check your connection and try again, or call +91 97875 51964.", 7000);
  }).then(() => setBusy(false));
});

/* ---------- Footer year ---------- */
const y = $("#year");
if (y) y.textContent = new Date().getFullYear();

kick();
