/* ==========================================================================
   Alejandro De La Rosa — Portfolio interactions
   Vanilla JS, no dependencies. Every effect respects prefers-reduced-motion.
   ========================================================================== */
(() => {
  "use strict";

  const root = document.documentElement;
  root.classList.remove("no-js");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

  /* ------------------------------------------------------------------
     1. Navigation: scrolled shadow, hide-on-scroll-down, mobile menu
     ------------------------------------------------------------------ */
  const header = $(".site-header");
  const navbar = $(".navbar");
  const toggle = $(".nav-toggle");
  let lastY = window.scrollY;

  if (toggle && navbar) {
    toggle.addEventListener("click", () => {
      const open = toggle.getAttribute("aria-expanded") !== "true";
      toggle.setAttribute("aria-expanded", String(open));
      navbar.classList.toggle("is-open", open);
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && navbar.classList.contains("is-open")) {
        toggle.setAttribute("aria-expanded", "false");
        navbar.classList.remove("is-open");
        toggle.focus();
      }
    });
  }

  /* ------------------------------------------------------------------
     2. Scroll-linked UI: progress bar, back-to-top ring, header state
     ------------------------------------------------------------------ */
  const progress = $(".progress");
  const toTop = $(".to-top");
  let ticking = false;

  function onScroll() {
    const y = window.scrollY;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const p = max > 0 ? Math.min(1, y / max) : 0;
    if (progress) progress.style.setProperty("--p", p.toFixed(4));
    if (toTop) {
      toTop.style.setProperty("--p", p.toFixed(4));
      toTop.classList.toggle("is-visible", y > window.innerHeight * 0.8);
    }
    if (header) {
      header.classList.toggle("is-scrolled", y > 24);
      const menuOpen = navbar && navbar.classList.contains("is-open");
      header.classList.toggle("is-hidden", !menuOpen && y > 400 && y > lastY + 4);
      if (y < lastY - 4) header.classList.remove("is-hidden");
    }
    lastY = y;
    ticking = false;
  }
  window.addEventListener("scroll", () => {
    if (!ticking) { requestAnimationFrame(onScroll); ticking = true; }
  }, { passive: true });
  onScroll();

  if (toTop) {
    toTop.addEventListener("click", () => {
      window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
      const skip = $("#main");
      if (skip) skip.focus({ preventScroll: true });
    });
  }

  // Keep the nav visible while it has keyboard focus.
  if (header) header.addEventListener("focusin", () => header.classList.remove("is-hidden"));

  /* ------------------------------------------------------------------
     3. Split headline into words for a staggered entrance
     ------------------------------------------------------------------ */
  $$("[data-split]").forEach((el) => {
    const text = el.textContent.trim();
    el.setAttribute("aria-label", text);
    el.textContent = "";
    text.split(/\s+/).forEach((w, i, arr) => {
      const word = document.createElement("span");
      word.className = "word";
      word.setAttribute("aria-hidden", "true");
      const inner = document.createElement("span");
      inner.style.setProperty("--i", i);
      inner.textContent = w;
      word.appendChild(inner);
      el.appendChild(word);
      if (i < arr.length - 1) el.appendChild(document.createTextNode(" "));
    });
    el.classList.add("split");
    requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add("is-in")));
  });

  /* ------------------------------------------------------------------
     4. Reveal-on-scroll (IntersectionObserver)
     ------------------------------------------------------------------ */
  const revealEls = $$(".reveal, .reveal-line");
  if ("IntersectionObserver" in window && !reduceMotion) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-in");
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    revealEls.forEach((el) => io.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add("is-in"));
  }

  /* ------------------------------------------------------------------
     5. Interactive dot grid (hero background)
        Dots light up near the cursor, get flung by fast pointer moves,
        and ripple out from clicks, then spring back into place.
     ------------------------------------------------------------------ */
  function initDotGrid(canvas) {
    const opts = {
      dotSize: 4, gap: 26, proximity: 150,
      baseColor: hexToRgb(canvas.dataset.base || "#e2e2e2"),
      activeColor: hexToRgb(canvas.dataset.active || "#1877f2"),
      speedTrigger: 100, maxSpeed: 5000, shockRadius: 250, shockStrength: 4,
      stiffness: 120, damping: 11,
    };
    const ctx = canvas.getContext("2d");
    let dots = [], w = 0, h = 0, raf = 0, visible = true, last = performance.now();
    const pointer = { x: -9999, y: -9999, lastX: 0, lastY: 0, lastT: 0 };

    function hexToRgb(hex) {
      const m = hex.replace("#", "").match(/.{2}/g).map((x) => parseInt(x, 16));
      return { r: m[0], g: m[1], b: m[2] };
    }

    function build() {
      const rect = canvas.getBoundingClientRect();
      w = rect.width; h = rect.height;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const cell = opts.dotSize + opts.gap;
      const cols = Math.floor((w + opts.gap) / cell);
      const rows = Math.floor((h + opts.gap) / cell);
      const offX = (w - (cell * cols - opts.gap)) / 2 + opts.dotSize / 2;
      const offY = (h - (cell * rows - opts.gap)) / 2 + opts.dotSize / 2;
      dots = [];
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          dots.push({ cx: offX + c * cell, cy: offY + r * cell, x: 0, y: 0, vx: 0, vy: 0 });
        }
      }
      if (reduceMotion) draw(0);
    }

    function push(d, ox, oy) {
      // impulse expressed as velocity so the spring produces the elastic return
      d.vx += ox * 6; d.vy += oy * 6;
    }

    function draw(dt) {
      ctx.clearRect(0, 0, w, h);
      const prox2 = opts.proximity * opts.proximity;
      const { baseColor: b, activeColor: a } = opts;
      for (const d of dots) {
        if (dt) {
          // damped spring back to rest
          const ax = -opts.stiffness * d.x - opts.damping * d.vx;
          const ay = -opts.stiffness * d.y - opts.damping * d.vy;
          d.vx += ax * dt; d.vy += ay * dt;
          d.x += d.vx * dt; d.y += d.vy * dt;
        }
        const dx = d.cx - pointer.x, dy = d.cy - pointer.y;
        const dist2 = dx * dx + dy * dy;
        let fill = `rgb(${b.r},${b.g},${b.b})`;
        let size = opts.dotSize / 2;
        if (dist2 <= prox2) {
          const t = 1 - Math.sqrt(dist2) / opts.proximity;
          fill = `rgb(${Math.round(b.r + (a.r - b.r) * t)},${Math.round(b.g + (a.g - b.g) * t)},${Math.round(b.b + (a.b - b.b) * t)})`;
          size += t * 1.2;
        }
        ctx.beginPath();
        ctx.fillStyle = fill;
        ctx.arc(d.cx + d.x, d.cy + d.y, size, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    function loop(now) {
      const dt = Math.min(0.033, (now - last) / 1000);
      last = now;
      draw(dt);
      raf = visible ? requestAnimationFrame(loop) : 0;
    }

    function onMove(e) {
      const rect = canvas.getBoundingClientRect();
      const now = performance.now();
      const dtMs = pointer.lastT ? now - pointer.lastT : 16;
      let vx = ((e.clientX - pointer.lastX) / dtMs) * 1000;
      let vy = ((e.clientY - pointer.lastY) / dtMs) * 1000;
      let speed = Math.hypot(vx, vy);
      if (speed > opts.maxSpeed) { const s = opts.maxSpeed / speed; vx *= s; vy *= s; speed = opts.maxSpeed; }
      pointer.lastT = now; pointer.lastX = e.clientX; pointer.lastY = e.clientY;
      pointer.x = e.clientX - rect.left; pointer.y = e.clientY - rect.top;
      if (reduceMotion) { draw(0); return; }
      if (speed > opts.speedTrigger) {
        for (const d of dots) {
          const dist = Math.hypot(d.cx - pointer.x, d.cy - pointer.y);
          if (dist < opts.proximity && Math.hypot(d.vx, d.vy) < 40) {
            push(d, (d.cx - pointer.x) * 0.12 + vx * 0.004, (d.cy - pointer.y) * 0.12 + vy * 0.004);
          }
        }
      }
    }

    function onDown(e) {
      if (reduceMotion) return;
      const rect = canvas.getBoundingClientRect();
      const px = e.clientX - rect.left, py = e.clientY - rect.top;
      for (const d of dots) {
        const dist = Math.hypot(d.cx - px, d.cy - py);
        if (dist < opts.shockRadius) {
          const f = (1 - dist / opts.shockRadius) * opts.shockStrength;
          push(d, (d.cx - px) * f * 0.1, (d.cy - py) * f * 0.1);
        }
      }
    }

    function onLeave() { pointer.x = pointer.y = -9999; if (reduceMotion) draw(0); }

    // listen on the hero so pointer events still register over the text
    const host = canvas.parentElement;
    host.addEventListener("pointermove", onMove, { passive: true });
    host.addEventListener("pointerdown", onDown, { passive: true });
    host.addEventListener("pointerleave", onLeave);

    let resizeRaf = 0;
    new ResizeObserver(() => {
      cancelAnimationFrame(resizeRaf);
      resizeRaf = requestAnimationFrame(build);
    }).observe(canvas);

    build();
    if (!reduceMotion) {
      new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        if (visible && !raf) { last = performance.now(); raf = requestAnimationFrame(loop); }
      }).observe(canvas);
    }
  }
  $$(".dot-grid").forEach(initDotGrid);

  /* ------------------------------------------------------------------
     6. Scroll-reactive marquee ("Process ✦ Process ✦ …")
        Drifts continuously, speeds up and reverses with scroll direction.
     ------------------------------------------------------------------ */
  $$(".marquee").forEach((marquee) => {
    const track = $(".marquee__track", marquee);
    const seq = $(".marquee__seq", marquee);
    if (!track || !seq) return;
    // fill the track so it can loop seamlessly at any viewport width
    const clones = Math.max(2, Math.ceil((window.innerWidth * 2) / seq.offsetWidth));
    for (let i = 0; i < clones; i++) {
      const c = seq.cloneNode(true);
      c.setAttribute("aria-hidden", "true");
      track.appendChild(c);
    }
    if (reduceMotion) return;
    let x = 0, dir = -1, boost = 0, prevY = window.scrollY, running = false, last = 0;
    const base = 40; // px per second
    function frame(t) {
      const dt = last ? Math.min(0.05, (t - last) / 1000) : 0.016;
      last = t;
      const y = window.scrollY;
      const dy = y - prevY;
      prevY = y;
      if (Math.abs(dy) > 0.5) { dir = dy > 0 ? -1 : 1; boost = Math.min(900, boost + Math.abs(dy) * 6); }
      boost *= 0.92;
      x += dir * (base + boost) * dt;
      const width = seq.offsetWidth;
      if (x <= -width) x += width;
      if (x > 0) x -= width;
      track.style.transform = `translate3d(${x.toFixed(2)}px,0,0)`;
      if (running) requestAnimationFrame(frame);
    }
    new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !running) { running = true; last = 0; requestAnimationFrame(frame); }
      else if (!e.isIntersecting) running = false;
    }).observe(marquee);
  });

  /* ------------------------------------------------------------------
     7. Gallery slider: arrows, dots, keyboard, swipe
     ------------------------------------------------------------------ */
  $$(".slider").forEach((slider) => {
    const track = $(".slider__track", slider);
    const slides = $$(".slider__slide", slider);
    const dotsWrap = slider.parentElement.querySelector(".slider__dots");
    let index = 0;
    const dots = slides.map((_, i) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "slider__dot";
      b.setAttribute("aria-label", `Show screen ${i + 1} of ${slides.length}`);
      b.addEventListener("click", () => go(i));
      dotsWrap && dotsWrap.appendChild(b);
      return b;
    });
    function go(i) {
      index = (i + slides.length) % slides.length;
      track.style.transform = `translateX(${-index * 100}%)`;
      slides.forEach((s, n) => s.setAttribute("aria-hidden", String(n !== index)));
      dots.forEach((d, n) => d.setAttribute("aria-current", String(n === index)));
    }
    $(".slider__arrow--prev", slider).addEventListener("click", () => go(index - 1));
    $(".slider__arrow--next", slider).addEventListener("click", () => go(index + 1));
    slider.addEventListener("keydown", (e) => {
      if (e.key === "ArrowLeft") go(index - 1);
      if (e.key === "ArrowRight") go(index + 1);
    });
    let startX = null;
    slider.addEventListener("pointerdown", (e) => { startX = e.clientX; });
    slider.addEventListener("pointerup", (e) => {
      if (startX === null) return;
      const dx = e.clientX - startX;
      if (Math.abs(dx) > 40) go(index + (dx < 0 ? 1 : -1));
      startX = null;
    });
    go(0);
  });

  /* ------------------------------------------------------------------
     8. Infinite carousel: duplicate items so the CSS loop is seamless
     ------------------------------------------------------------------ */
  $$(".carousel__track").forEach((track) => {
    $$(":scope > *", track).forEach((item) => {
      const c = item.cloneNode(true);
      c.setAttribute("aria-hidden", "true");
      $$("img", c).forEach((img) => (img.alt = ""));
      track.appendChild(c);
    });
  });

  /* ------------------------------------------------------------------
     9. Count-up stats (+30%, +17%, +70%)
     ------------------------------------------------------------------ */
  const counters = $$("[data-count]");
  if (counters.length && "IntersectionObserver" in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const el = entry.target;
        io.unobserve(el);
        const end = parseFloat(el.dataset.count);
        const prefix = el.dataset.prefix || "", suffix = el.dataset.suffix || "";
        if (reduceMotion) { el.textContent = prefix + end + suffix; return; }
        const dur = 1400, t0 = performance.now();
        (function tick(t) {
          const k = Math.min(1, (t - t0) / dur);
          const eased = 1 - Math.pow(1 - k, 4);
          el.textContent = prefix + Math.round(end * eased) + suffix;
          if (k < 1) requestAnimationFrame(tick);
        })(t0);
      });
    }, { threshold: 0.6 });
    counters.forEach((el) => io.observe(el));
  }

  /* ------------------------------------------------------------------
     10. Lightbox for case-study artifacts (personas, flows, wireframes)
     ------------------------------------------------------------------ */
  const zoomables = $$(".zoomable");
  if (zoomables.length && typeof HTMLDialogElement === "function") {
    const dlg = document.createElement("dialog");
    dlg.className = "lightbox";
    dlg.setAttribute("aria-label", "Image viewer");
    dlg.innerHTML = `
      <div class="lightbox__inner">
        <img alt="">
        <p class="lightbox__caption"></p>
      </div>
      <button class="lightbox__close" type="button" aria-label="Close image viewer">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>
      </button>`;
    document.body.appendChild(dlg);
    const img = $("img", dlg), cap = $(".lightbox__caption", dlg);
    let opener = null;
    zoomables.forEach((btn) => {
      btn.addEventListener("click", () => {
        const source = $("img", btn);
        opener = btn;
        img.src = btn.dataset.full || source.currentSrc || source.src;
        img.alt = source.alt;
        cap.textContent = source.alt;
        dlg.showModal();
        root.style.overflow = "hidden";
      });
    });
    const close = () => dlg.close();
    $(".lightbox__close", dlg).addEventListener("click", close);
    dlg.addEventListener("click", (e) => { if (e.target === dlg || e.target.classList.contains("lightbox__inner")) close(); });
    dlg.addEventListener("close", () => { root.style.overflow = ""; opener && opener.focus(); });
  }

  /* ------------------------------------------------------------------
     11. Copy email to clipboard with toast feedback
     ------------------------------------------------------------------ */
  let toastTimer;
  function toast(msg) {
    let t = $(".toast");
    if (!t) {
      t = document.createElement("div");
      t.className = "toast";
      t.setAttribute("role", "status");
      document.body.appendChild(t);
    }
    t.textContent = msg;
    t.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove("is-visible"), 2200);
  }
  $$("[data-copy]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const value = btn.dataset.copy;
      try {
        await navigator.clipboard.writeText(value);
        toast("Email copied to clipboard ✓");
      } catch {
        window.location.href = "mailto:" + value;
      }
    });
  });

  /* ------------------------------------------------------------------
     12. Case-study scrollspy (desktop section index)
     ------------------------------------------------------------------ */
  const toc = $(".toc");
  if (toc) {
    const sections = $$("[data-toc]");
    const list = document.createElement("ol");
    const links = sections.map((sec) => {
      const li = document.createElement("li");
      const a = document.createElement("a");
      a.href = "#" + sec.id;
      a.innerHTML = `<span>${sec.dataset.toc}</span>`;
      a.setAttribute("aria-label", sec.dataset.toc);
      li.appendChild(a);
      list.appendChild(li);
      return a;
    });
    toc.appendChild(list);
    const spy = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          const i = sections.indexOf(entry.target);
          links.forEach((l, n) => l.setAttribute("aria-current", String(n === i)));
        }
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    sections.forEach((s) => spy.observe(s));
    const firstSection = sections[0];
    const showToc = () => toc.classList.toggle("is-visible", firstSection && firstSection.getBoundingClientRect().top < window.innerHeight * 0.6);
    window.addEventListener("scroll", showToc, { passive: true });
    showToc();
  }

  /* ------------------------------------------------------------------
     13. Subtle 3D tilt on project thumbnails (fine pointers only)
     ------------------------------------------------------------------ */
  if (!reduceMotion && window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
    $$(".project__link, .next-cs__card").forEach((card) => {
      const thumb = $(".project__thumb", card);
      if (!thumb) return;
      card.addEventListener("pointermove", (e) => {
        const r = thumb.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width - 0.5;
        const py = (e.clientY - r.top) / r.height - 0.5;
        thumb.style.setProperty("--ry", (px * 6).toFixed(2) + "deg");
        thumb.style.setProperty("--rx", (-py * 6).toFixed(2) + "deg");
      });
      card.addEventListener("pointerleave", () => {
        thumb.style.setProperty("--ry", "0deg");
        thumb.style.setProperty("--rx", "0deg");
      });
    });
  }

  /* ------------------------------------------------------------------
     14. Footer year
     ------------------------------------------------------------------ */
  $$("[data-year]").forEach((el) => (el.textContent = new Date().getFullYear()));
})();
