# Alejandro De La Rosa — UX Portfolio

**Live site → https://delarosax5.github.io/ux-portfolio/**

UX designer at Apple, designing mobile experiences where user behavior, AI, and real-world constraints meet.

| Page | What's inside |
| --- | --- |
| [Home](https://delarosax5.github.io/ux-portfolio/) | Interactive dot-grid hero and case study index |
| [LevelUp Basketball](https://delarosax5.github.io/ux-portfolio/levelup-basketball.html) | Messaging and AI Coach redesign: interviews, iteration, usability testing (+30% downloads, +17% retention) |
| [X (Twitter) Spaces](https://delarosax5.github.io/ux-portfolio/x-spaces.html) | Research-led Spaces redesign: competitive research, personas, flows, wireframes, hi-fi |
| [About](https://delarosax5.github.io/ux-portfolio/about.html) | Background, tools and resume |

## How it's built

No frameworks or build step. Just semantic HTML, modern CSS and about 500 lines of vanilla JavaScript.

- **Interactive dot-grid hero.** A canvas grid where dots light up near the cursor, get pushed by fast pointer movement, and ripple out from clicks before springing back. It uses a damped-spring simulation and pauses when it's off screen.
- **Scroll-driven motion.** Elements reveal as they enter the viewport (IntersectionObserver), headlines animate in word by word, and the "Process / Outcome" marquees speed up and change direction as you scroll.
- **Case study tooling.** A reading-progress bar, a section index with scrollspy (on wide screens), a keyboard- and swipe-friendly gallery slider, an infinite phone carousel, count-up impact stats, and a lightbox for personas, flows and wireframes.
- **Pure-CSS device frames.** All phone mockups are drawn in CSS (bezel and Dynamic Island), so screens stay sharp and lightweight.
- **Accessibility.** Skip link, visible focus states, landmark and heading structure, descriptive alt text, ARIA on interactive components, a focus-returning `<dialog>` lightbox, body text that meets WCAG AA contrast, and full support for `prefers-reduced-motion`.
- **Performance.** Images were converted to WebP and resized (about 21 MB down to about 2 MB), lazy-loaded, and given explicit dimensions so the layout doesn't jump. Large case-study images use `srcset`/`sizes`, so phones download smaller files while the lightbox still opens the full-resolution original. Fonts are self-hosted WOFF2 files, the two above-the-fold ones preloaded, with `font-display: swap` — no third-party requests.
- **Idle means idle.** The hero dot grid draws only when something moves: it batches every resting dot into one path, skips settled springs, and stops its animation loop entirely once they come to rest. Infinite CSS animations (carousel, marquee, floating phone) pause while off-screen, and scroll-linked UI uses IntersectionObserver or one cached, rAF-throttled handler instead of layout reads on every scroll event.
- **Shareability.** Each page has its own Open Graph card and canonical URL, and the home page includes JSON-LD `Person` data.

## Structure

```
index.html               Home
levelup-basketball.html  Case study
x-spaces.html            Case study
about.html               About
assets/css/style.css     Design tokens, layout, components, motion
assets/js/main.js        All interactions (no dependencies)
assets/img/              Optimized WebP images and share cards
```

## Run locally

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000.
