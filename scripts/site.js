/* NileCore Site Chrome — behaviour shared by the gallery and coming-soon pages
   Handles: nav scroll state (dark on the hero, light surface after it),
   scroll-reveal with stagger, and count-up numbers ([data-count]).
   Call ncSite.reveal(container) after rendering new content. */

(function () {
  "use strict";

  const reduceMotion =
    globalThis.matchMedia &&
    globalThis.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const hasIO = "IntersectionObserver" in globalThis;

  /* ── Nav scroll state ──────────────────────────────────── */
  const nav = document.querySelector(".nc-nav");
  const hero = document.querySelector(".nc-hero");

  if (nav) {
    const update = function () {
      const bottom = hero ? hero.getBoundingClientRect().bottom : 0;
      nav.dataset.scrolled = bottom <= 80 ? "true" : "false";
    };
    globalThis.addEventListener("scroll", update, { passive: true });
    update();
  }

  /* ── Scroll reveal ─────────────────────────────────────── */
  const revealObserver =
    hasIO && !reduceMotion
      ? new IntersectionObserver(
          function (entries) {
            entries.forEach(function (entry) {
              if (entry.isIntersecting) {
                entry.target.classList.add("is-visible");
                revealObserver.unobserve(entry.target);
              }
            });
          },
          { threshold: 0.08, rootMargin: "0px 0px -40px 0px" },
        )
      : null;

  function reveal(scope) {
    if (!revealObserver) return;
    (scope || document).querySelectorAll("[data-reveal]").forEach(function (el) {
      if (el.classList.contains("nc-animate")) return;
      el.classList.add("nc-animate");
      /* Stagger siblings inside a [data-reveal-group] */
      const group = el.closest("[data-reveal-group]");
      if (group) {
        const idx = Array.prototype.indexOf.call(
          group.querySelectorAll(":scope > [data-reveal]"),
          el,
        );
        if (idx >= 0) el.style.transitionDelay = (idx % 6) * 80 + "ms";
      }
      revealObserver.observe(el);
    });
  }

  /* ── Count-up ──────────────────────────────────────────── */
  function countUp(el) {
    const target = Number.parseFloat(el.dataset.count);
    const suffix = el.dataset.suffix || "";
    if (reduceMotion) {
      el.textContent = target + suffix;
      return;
    }
    const start = performance.now();
    const duration = 1400;
    const tick = function (now) {
      const p = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(eased * target) + suffix;
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  const counters = document.querySelectorAll("[data-count]");
  if (counters.length && hasIO) {
    const countObserver = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            countUp(entry.target);
            countObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.6 },
    );
    counters.forEach(function (el) {
      countObserver.observe(el);
    });
  }

  globalThis.ncSite = { reveal: reveal };
  reveal(document);
})();
