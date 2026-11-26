/* SMP INNOVATIONS — site behaviour */
(function () {
  "use strict";

  /* ---------- Config ----------
     FORM_ENDPOINT: set to a form backend URL (Formspree, Getform, Web3Forms, your own API)
     that accepts a JSON POST. Leave empty and the enquiry form sends the details
     to WhatsApp (+91 97875 51964) instead, so no enquiry is lost. */
  var CONFIG = {
    FORM_ENDPOINT: "",
    WHATSAPP: "919787551964",
    MIN_FILL_MS: 3000
  };

  document.documentElement.classList.add("js");
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ---------- Analytics (works with GA4 gtag or GTM dataLayer if installed) ---------- */
  function track(event, params) {
    params = params || {};
    try {
      if (typeof window.gtag === "function") window.gtag("event", event, params);
      else if (Array.isArray(window.dataLayer)) window.dataLayer.push(Object.assign({ event: event }, params));
    } catch (e) { /* analytics must never break the page */ }
  }
  document.addEventListener("click", function (e) {
    var el = e.target.closest("[data-track]");
    if (el) track(el.getAttribute("data-track"), { label: el.getAttribute("data-track-label") || "" });
  });

  /* ---------- Toasts ---------- */
  var toastStack = $("#toasts");
  function toast(type, title, msg, ms) {
    var t = document.createElement("div");
    t.className = "toast " + (type || "");
    t.innerHTML = "<div><strong></strong><p></p></div>";
    t.querySelector("strong").textContent = title;
    t.querySelector("p").textContent = msg || "";
    toastStack.appendChild(t);
    setTimeout(function () {
      t.classList.add("out");
      setTimeout(function () { t.remove(); }, 300);
    }, ms || 4500);
  }

  /* ---------- Header: scrolled state + mobile nav ---------- */
  var header = $(".site-header");
  var onScroll = function () { header.classList.toggle("is-scrolled", window.scrollY > 8); };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  var toggle = $(".nav-toggle");
  var nav = $("#primary-nav");
  function setNav(open) {
    toggle.setAttribute("aria-expanded", String(open));
    nav.classList.toggle("is-open", open);
    toggle.querySelector(".sr-only").textContent = open ? "Close menu" : "Open menu";
  }
  toggle.addEventListener("click", function () { setNav(toggle.getAttribute("aria-expanded") !== "true"); });
  nav.addEventListener("click", function (e) { if (e.target.closest("a")) setNav(false); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") setNav(false); });

  /* Current-section highlight in nav */
  var navLinks = $$(".primary-nav ul a");
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        navLinks.forEach(function (a) { a.classList.toggle("is-current", a.getAttribute("href") === "#" + en.target.id); });
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    ["home", "about", "services", "work", "contact"].forEach(function (id) { var s = document.getElementById(id); if (s) io.observe(s); });
  }

  /* ---------- Portfolio ---------- */
  var grid = $("#portfolio-grid");
  var items = window.SMP_PORTFOLIO || [];
  var cats = window.SMP_PORTFOLIO_CATEGORIES || [];
  var lightbox = $("#lightbox");

  function waLink(text) { return "https://wa.me/" + CONFIG.WHATSAPP + "?text=" + encodeURIComponent(text); }

  function renderPortfolio(filter) {
    grid.innerHTML = "";
    var shown = items.filter(function (it) { return filter === "all" || it.category === filter; });
    var frag = document.createDocumentFragment();

    shown.forEach(function (it, i) {
      var fig = document.createElement("figure");
      fig.className = "pf-item";
      var btn = document.createElement("button");
      btn.type = "button";
      btn.setAttribute("aria-label", "View larger: " + (it.title || it.alt));
      var img = document.createElement("img");
      img.src = it.image; img.alt = it.alt || ""; img.loading = "lazy"; img.decoding = "async";
      img.width = 800; img.height = 600;
      btn.appendChild(img);
      btn.addEventListener("click", function () { openLightbox(it); });
      fig.appendChild(btn);
      var cap = document.createElement("figcaption");
      cap.className = "pf-cap";
      cap.innerHTML = '<p class="pf-cat"></p>' + (it.title ? "<h3></h3>" : "") + (it.description ? "<p></p>" : "");
      cap.querySelector(".pf-cat").textContent = it.category;
      if (it.title) cap.querySelector("h3").textContent = it.title;
      if (it.description) cap.querySelector("p:last-child").textContent = it.description;
      fig.appendChild(cap);
      frag.appendChild(fig);
    });

    // Categories without real work yet: invite visitors to request samples (no fabricated projects)
    var withWork = {};
    items.forEach(function (it) { withWork[it.category] = true; });
    cats.forEach(function (c) {
      if (withWork[c.name] || (filter !== "all" && filter !== c.name)) return;
      var slot = document.createElement("div");
      slot.className = "pf-slot";
      slot.innerHTML = '<div><p class="pf-cat"></p><h3></h3><p></p></div><a target="_blank" rel="noopener" data-track="portfolio_sample_request"></a>';
      slot.querySelector(".pf-cat").textContent = c.name;
      slot.querySelector("h3").textContent = "Ask for " + c.name.toLowerCase() + " samples";
      slot.querySelector("p:not(.pf-cat)").textContent = c.blurb;
      var a = slot.querySelector("a");
      a.href = waLink("Hi SMP INNOVATIONS, please share some " + c.name + " samples.");
      a.textContent = "Request samples on WhatsApp";
      a.setAttribute("data-track-label", c.name);
      frag.appendChild(slot);
    });

    if (filter === "all") {
      var cta = document.createElement("a");
      cta.className = "pf-cta";
      cta.href = "#enquiry";
      cta.setAttribute("data-track", "quote_click");
      cta.setAttribute("data-track-label", "portfolio");
      cta.innerHTML = "<strong>Have a project in mind?</strong><span>Tell us what you need and get a free quote.</span>";
      frag.appendChild(cta);
    }

    if (!frag.childNodes.length) {
      var empty = document.createElement("div");
      empty.className = "pf-empty";
      empty.innerHTML = 'No work to show in this category yet. <a target="_blank" rel="noopener">Ask us for samples on WhatsApp</a>.';
      empty.querySelector("a").href = waLink("Hi SMP INNOVATIONS, please share some work samples.");
      frag.appendChild(empty);
    }
    grid.appendChild(frag);
  }

  function openLightbox(it) {
    $("#lb-img").src = it.image;
    $("#lb-img").alt = it.alt || "";
    $("#lb-cat").textContent = it.category;
    $("#lb-title").textContent = it.title || "";
    $("#lb-desc").textContent = it.description || "";
    track("portfolio_open", { category: it.category, title: it.title || "" });
    if (typeof lightbox.showModal === "function") lightbox.showModal();
  }
  $(".lb-close").addEventListener("click", function () { lightbox.close(); });
  lightbox.addEventListener("click", function (e) { if (e.target === lightbox) lightbox.close(); });

  $$(".filter").forEach(function (b) {
    b.addEventListener("click", function () {
      $$(".filter").forEach(function (x) { x.classList.toggle("is-active", x === b); x.setAttribute("aria-pressed", String(x === b)); });
      var f = b.getAttribute("data-filter");
      renderPortfolio(f);
      track("portfolio_filter", { category: f });
    });
  });
  renderPortfolio("all");

  /* ---------- Map: load on demand / when near viewport ---------- */
  var mapIframe = $("#map-iframe");
  var mapPh = $("#map-placeholder");
  function loadMap() {
    if (!mapIframe.dataset.src) return;
    mapIframe.src = mapIframe.dataset.src;
    mapIframe.removeAttribute("data-src");
    mapIframe.hidden = false;
    mapPh.hidden = true;
  }
  $("#load-map").addEventListener("click", loadMap);
  if ("IntersectionObserver" in window) {
    var mio = new IntersectionObserver(function (en) { if (en[0].isIntersecting) { loadMap(); mio.disconnect(); } }, { rootMargin: "300px" });
    mio.observe($(".map-frame"));
  }

  /* ---------- Service CTAs preselect the form ---------- */
  var serviceSelect = $("#f-service");
  $$("[data-service]").forEach(function (a) {
    a.addEventListener("click", function () {
      serviceSelect.value = a.getAttribute("data-service");
      clearError("service");
      setTimeout(function () { $("#f-name").focus({ preventScroll: true }); }, 600);
    });
  });

  /* ---------- Enquiry form ---------- */
  var form = $("#enquiry");
  var submitBtn = $("#f-submit");
  var startedAt = Date.now();

  var rules = {
    name: function (v) {
      if (!v) return "Enter your full name.";
      if (v.length < 2) return "Name must be at least 2 characters.";
      return "";
    },
    phone: function (v) {
      var d = v.replace(/\D/g, "");
      if (!d) return "Enter your phone number so we can call you back.";
      if (d.length === 12 && d.indexOf("91") === 0) d = d.slice(2);
      else if (d.length === 11 && d[0] === "0") d = d.slice(1);
      if (d.length !== 10 || !/^[6-9]/.test(d)) return "Enter a valid 10-digit mobile number, e.g. 98765 43210.";
      return "";
    },
    email: function (v) {
      if (!v) return "";
      return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? "" : "Enter a valid email address, e.g. you@business.com, or leave it empty.";
    },
    service: function (v) { return v ? "" : "Choose the service you need."; },
    details: function (v) {
      if (!v) return "Tell us briefly what you need.";
      if (v.length < 10) return "Add a little more detail (at least 10 characters).";
      return "";
    }
  };

  function field(name) { return form.elements[name]; }
  function setError(name, msg) {
    var wrap = field(name).closest(".field");
    wrap.classList.add("has-error");
    field(name).setAttribute("aria-invalid", "true");
    field(name).setAttribute("aria-describedby", "e-" + name);
    $("#e-" + name).textContent = msg;
  }
  function clearError(name) {
    var wrap = field(name).closest(".field");
    wrap.classList.remove("has-error");
    field(name).removeAttribute("aria-invalid");
    $("#e-" + name).textContent = "";
  }
  Object.keys(rules).forEach(function (name) {
    var el = field(name);
    var evt = el.tagName === "SELECT" ? "change" : "blur";
    el.addEventListener(evt, function () {
      var msg = rules[name](el.value.trim());
      if (msg) setError(name, msg); else clearError(name);
    });
    el.addEventListener("input", function () {
      if (el.closest(".field").classList.contains("has-error") && !rules[name](el.value.trim())) clearError(name);
    });
  });

  function setBusy(busy) {
    submitBtn.classList.toggle("is-busy", busy);
    submitBtn.disabled = busy;
    submitBtn.setAttribute("aria-busy", String(busy));
    submitBtn.querySelector(".btn-label").textContent = busy ? "Sending…" : "Send Enquiry";
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (submitBtn.disabled) return;

    var data = {};
    var errors = [];
    Object.keys(rules).forEach(function (name) {
      var v = field(name).value.trim();
      data[name] = v;
      var msg = rules[name](v);
      if (msg) { setError(name, msg); errors.push({ name: name, msg: msg }); } else clearError(name);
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

    var message =
      "New enquiry from website\n" +
      "Name: " + data.name + "\n" +
      "Phone: " + data.phone + "\n" +
      (data.email ? "Email: " + data.email + "\n" : "") +
      "Service: " + data.service + "\n" +
      "Details: " + data.details;

    if (!CONFIG.FORM_ENDPOINT) {
      // No backend configured: hand the enquiry to WhatsApp (opened synchronously so pop-up blockers allow it)
      var win = window.open(waLink(message), "_blank");
      if (win) { try { win.opener = null; } catch (err) { /* ignore */ } }
      track("enquiry_submit", { service: data.service, method: "whatsapp" });
      setTimeout(function () {
        setBusy(false);
        if (!win) window.location.href = waLink(message); // pop-up blocked: open WhatsApp in this tab
        form.reset();
        startedAt = Date.now();
        toast("ok", "Enquiry ready in WhatsApp", "Press send in WhatsApp and we'll get back to you with a quote.", 6000);
      }, 700);
      return;
    }

    fetch(CONFIG.FORM_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Accept": "application/json" },
      body: JSON.stringify(Object.assign({ source: "website", message: message }, data))
    }).then(function (res) {
      if (!res.ok) throw new Error("HTTP " + res.status);
      track("enquiry_submit", { service: data.service, method: "form" });
      form.reset();
      startedAt = Date.now();
      toast("ok", "Enquiry sent", "Thank you, " + data.name.split(" ")[0] + ". We'll contact you on " + data.phone + " soon.", 6000);
    }).catch(function () {
      toast("err", "Enquiry not sent", "Check your connection and try again, or call +91 97875 51964.", 7000);
    }).then(function () { setBusy(false); });
  });

  /* ---------- Footer year ---------- */
  var y = $("#year");
  if (y) y.textContent = new Date().getFullYear();
})();
