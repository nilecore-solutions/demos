/* Business Website — Nour Dental Studio (fictional demo client)
   Handles: nav scroll state, mobile menu, direction-aware testimonial slider,
   scroll-spy, stats count-up, scroll reveal, timeline hover, FAQ accordion,
   and the booking form (inline validation + simulated success). */

(function () {
  "use strict";

  const reduceMotion =
    globalThis.matchMedia &&
    globalThis.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function tr(key, fallback) {
    return globalThis.bizI18n ? globalThis.bizI18n.t(key, fallback) : fallback;
  }

  function isRtl() {
    return document.documentElement.dir === "rtl";
  }

  /* ── Nav scroll state ──────────────────────────────────── */
  const nav = document.getElementById("js-nav");

  if (nav) {
    const heroSection =
      document.getElementById("home") ||
      document.querySelector(".biz-page-hero");

    const updateNavScroll = function () {
      const heroBottom = heroSection
        ? heroSection.getBoundingClientRect().bottom
        : 0;
      nav.dataset.scrolled = heroBottom <= 80 ? "true" : "false";
    };

    globalThis.addEventListener("scroll", updateNavScroll, { passive: true });
    updateNavScroll();
  }

  /* ── Mobile menu ───────────────────────────────────────── */
  const hamburger = document.getElementById("js-hamburger");
  const mobileMenu = document.getElementById("js-mobile-menu");

  if (hamburger && mobileMenu) {
    hamburger.addEventListener("click", function () {
      const isOpen = hamburger.getAttribute("aria-expanded") === "true";
      hamburger.setAttribute("aria-expanded", String(!isOpen));
      mobileMenu.setAttribute("aria-hidden", String(isOpen));
    });

    mobileMenu.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", function () {
        hamburger.setAttribute("aria-expanded", "false");
        mobileMenu.setAttribute("aria-hidden", "true");
      });
    });
  }

  /* ── Testimonials slider (mirrors in RTL) ──────────────── */
  const teTrack = document.getElementById("js-testi-track");
  const teDots = document.getElementById("js-testi-dots");
  const tePrev = document.getElementById("js-testi-prev");
  const teNext = document.getElementById("js-testi-next");

  if (teTrack && teDots && tePrev && teNext) {
    const teCards = teTrack.querySelectorAll(".biz-testi-card");
    const teTotal = teCards.length;
    let teCurrent = 0;
    let teTimer;

    const teVisible = function () {
      return globalThis.innerWidth <= 768 ? 1 : 3;
    };

    const teMaxIdx = function () {
      return Math.max(0, teTotal - teVisible());
    };

    const teStep = function () {
      const gap = Number.parseFloat(getComputedStyle(teTrack).gap) || 24;
      return teCards[0].offsetWidth + gap;
    };

    const teGoTo = function (idx) {
      const max = teMaxIdx();
      teCurrent = ((idx % (max + 1)) + max + 1) % (max + 1);
      /* In RTL the cards flow right-to-left, so the track moves the other way */
      const offset = teCurrent * teStep() * (isRtl() ? 1 : -1);
      teTrack.style.transform = "translateX(" + offset + "px)";
      teDots.querySelectorAll(".biz-testi-dot").forEach(function (d, i) {
        d.classList.toggle("is-active", i === teCurrent);
        d.setAttribute("aria-selected", String(i === teCurrent));
      });
      clearTimeout(teTimer);
      if (!reduceMotion) teTimer = globalThis.setTimeout(teAdvance, 5500);
    };

    const teAdvance = function () {
      teGoTo(teCurrent + 1);
    };

    const teBuildDots = function () {
      teDots.innerHTML = "";
      const count = teMaxIdx() + 1;
      for (let i = 0; i < count; i++) {
        const dot = document.createElement("button");
        dot.type = "button";
        dot.className = "biz-testi-dot";
        dot.setAttribute("role", "tab");
        dot.setAttribute("aria-label", tr("js.slide", "Go to slide") + " " + (i + 1));
        dot.addEventListener("click", function () {
          teGoTo(i);
        });
        teDots.appendChild(dot);
      }
    };

    tePrev.addEventListener("click", function () {
      teGoTo(teCurrent - 1);
    });
    teNext.addEventListener("click", function () {
      teGoTo(teCurrent + 1);
    });

    let teSwipeX = 0;
    teTrack.addEventListener(
      "touchstart",
      function (e) {
        teSwipeX = e.touches[0].clientX;
      },
      { passive: true },
    );
    teTrack.addEventListener(
      "touchend",
      function (e) {
        let dx = e.changedTouches[0].clientX - teSwipeX;
        if (isRtl()) dx = -dx;
        if (Math.abs(dx) > 40) teGoTo(teCurrent + (dx < 0 ? 1 : -1));
      },
      { passive: true },
    );

    const teRelayout = function () {
      teBuildDots();
      teGoTo(Math.min(teCurrent, teMaxIdx()));
    };

    globalThis.addEventListener("resize", teRelayout, { passive: true });
    document.addEventListener("biz:langchange", teRelayout);

    teRelayout();
  }

  /* ── Scroll-spy (active nav link for same-page sections) ─ */
  const spyLinks = document.querySelectorAll(".biz-nav-link, .biz-mobile-link");
  const spySections = document.querySelectorAll("main > section[id]");

  if (spyLinks.length && spySections.length && "IntersectionObserver" in globalThis) {
    const spyObserver = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          const id = entry.target.id;
          spyLinks.forEach(function (link) {
            link.classList.toggle("is-active", link.getAttribute("href") === "#" + id);
          });
        });
      },
      { rootMargin: "-35% 0px -60% 0px" },
    );
    spySections.forEach(function (s) {
      spyObserver.observe(s);
    });
  }

  /* ── Stats count-up (reads data-count / data-suffix / data-decimals) ── */
  const statsBar = document.querySelector(".biz-hero-stats-bar");

  if (statsBar) {
    const statNums = statsBar.querySelectorAll(".biz-stat-num[data-count]");

    const format = function (value, decimals) {
      return value.toLocaleString("en-US", {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
      });
    };

    const runCount = function () {
      statNums.forEach(function (el) {
        const target = Number.parseFloat(el.dataset.count);
        const decimals = Number.parseInt(el.dataset.decimals || "0", 10);
        const suffix = el.dataset.suffix || "";
        if (reduceMotion) {
          el.textContent = format(target, decimals) + suffix;
          return;
        }
        const duration = 1500;
        const startTime = performance.now();
        const tick = function (now) {
          const p = Math.min((now - startTime) / duration, 1);
          const ease = 1 - Math.pow(1 - p, 3);
          const raw = ease * target;
          const shown = decimals ? raw : Math.round(raw);
          el.textContent = format(shown, decimals) + suffix;
          if (p < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      });
    };

    if ("IntersectionObserver" in globalThis) {
      let statsRan = false;
      const statsObserver = new IntersectionObserver(
        function (entries) {
          if (entries[0].isIntersecting && !statsRan) {
            statsRan = true;
            runCount();
            statsObserver.disconnect();
          }
        },
        { threshold: 0.6 },
      );
      statsObserver.observe(statsBar);
    }
  }

  /* ── Scroll-reveal (staggered on card grids) ───────────── */
  const revealTargets = document.querySelectorAll(
    ".biz-section-hd, .biz-service-card, .biz-service-detail-card, " +
      ".biz-why-card, .biz-testi-slider, .biz-contact-info, " +
      ".biz-contact-form-wrap, .biz-process-step, .biz-team-card, " +
      ".biz-value-card, .biz-cs-card, .biz-cs-preview-card, " +
      ".biz-timeline-item, .biz-about-stat, .biz-founder-card, .biz-price-note",
  );

  if (revealTargets.length && "IntersectionObserver" in globalThis && !reduceMotion) {
    revealTargets.forEach(function (el) {
      el.classList.add("biz-animate");
      const parent = el.parentElement;
      if (!parent) return;
      const siblings = parent.querySelectorAll(
        ":scope > .biz-service-card, :scope > .biz-why-card, :scope > .biz-process-step",
      );
      if (siblings.length > 1) {
        const idx = Array.prototype.indexOf.call(siblings, el);
        if (idx >= 0) el.style.transitionDelay = (idx % 4) * 90 + "ms";
      }
    });

    const revealObserver = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            revealObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: "0px 0px -50px 0px" },
    );

    revealTargets.forEach(function (el) {
      revealObserver.observe(el);
    });
  }

  /* ── Timeline milestone hover ──────────────────────────── */
  const timelineItems = document.querySelectorAll(".biz-timeline-item");
  const timelineWrap = document.querySelector(".biz-timeline");

  if (timelineItems.length && timelineWrap) {
    timelineItems.forEach(function (item, index) {
      item.addEventListener("mouseenter", function () {
        timelineItems.forEach(function (i) {
          i.classList.remove("is-active", "is-highlight");
        });
        item.classList.add("is-active");
        for (let i = 0; i < index; i++) {
          timelineItems[i].classList.add("is-highlight");
        }
      });
    });

    timelineWrap.addEventListener("mouseleave", function () {
      timelineItems.forEach(function (i) {
        i.classList.remove("is-active", "is-highlight");
      });
    });
  }

  /* ── FAQ accordion (one open at a time) ───────────────── */
  const faqItems = document.querySelectorAll(".biz-faq-item");
  faqItems.forEach(function (item) {
    const btn = item.querySelector(".biz-faq-question");
    if (!btn) return;
    btn.addEventListener("click", function () {
      const isOpen = item.classList.contains("is-open");
      faqItems.forEach(function (i) {
        i.classList.remove("is-open");
        const q = i.querySelector(".biz-faq-question");
        if (q) q.setAttribute("aria-expanded", "false");
      });
      if (!isOpen) {
        item.classList.add("is-open");
        btn.setAttribute("aria-expanded", "true");
      }
    });
  });

  /* ── Booking form ──────────────────────────────────────── */
  const form = document.getElementById("js-contact-form");
  const formSuccess = document.getElementById("js-form-success");
  const submitBtn = document.getElementById("js-submit-btn");

  if (form && formSuccess && submitBtn) {
    /* Egyptian mobile: 01[0125] + 8 digits, optionally written as +20 / 0020 */
    const mobilePattern = /^(?:\+20|0020|0)?1[0125]\d{8}$/;

    const setError = function (input, errId, show) {
      const err = document.getElementById(errId);
      input.classList.toggle("is-invalid", show);
      input.setAttribute("aria-invalid", String(show));
      if (err) err.classList.toggle("is-visible", show);
    };

    form.addEventListener("submit", function (e) {
      e.preventDefault();

      const nameInput = document.getElementById("full-name");
      const phoneInput = document.getElementById("phone");

      const nameOk = nameInput.value.trim().length >= 2;
      const phoneOk = mobilePattern.test(phoneInput.value.replace(/[\s-]/g, ""));

      setError(nameInput, "err-name", !nameOk);
      setError(phoneInput, "err-phone", !phoneOk);

      if (!nameOk) {
        nameInput.focus();
        return;
      }
      if (!phoneOk) {
        phoneInput.focus();
        return;
      }

      submitBtn.disabled = true;
      submitBtn.textContent = submitBtn.dataset.sending || "Sending…";

      /* Simulate network delay, then show success */
      globalThis.setTimeout(function () {
        form.hidden = true;
        formSuccess.hidden = false;
      }, 900);
    });

    /* Clear invalid state as the visitor types */
    [["full-name", "err-name"], ["phone", "err-phone"]].forEach(function (pair) {
      const field = document.getElementById(pair[0]);
      if (!field) return;
      field.addEventListener("input", function () {
        setError(field, pair[1], false);
      });
    });
  }
})();
