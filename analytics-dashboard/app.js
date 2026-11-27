/* Demo 01 — Analytics Dashboard (steps 1–2: shell + KPI cards)
   Handles: collapsible sidebar groups, the date range control (switches the
   KPI data), KPI count-up with up/down deltas, and keeping sticky offsets in
   line with the demo banner's real height.
   Theme: ../scripts/theme.js · Language: ../scripts/i18n.js · Drawer: ../scripts/drawer.js */

(function () {
  "use strict";

  /* ── Sticky offsets: banner can wrap to two lines on small screens ── */
  const banner = document.querySelector(".demo-banner");
  const root = document.documentElement;

  const syncBannerHeight = function () {
    if (!banner) return;
    root.style.setProperty("--ga-banner-h", banner.offsetHeight + "px");
  };

  syncBannerHeight();
  globalThis.addEventListener("resize", syncBannerHeight, { passive: true });

  /* ── Sidebar groups: expand / collapse ───────────────────── */
  document.querySelectorAll(".ga-nav-group-btn").forEach(function (btn) {
    const list = document.getElementById(btn.getAttribute("aria-controls"));
    if (!list) return;

    btn.addEventListener("click", function () {
      const open = btn.getAttribute("aria-expanded") === "true";
      btn.setAttribute("aria-expanded", String(!open));
      list.hidden = open;
    });
  });

  /* ── Date range: switches the pressed state and re-renders the KPIs.
        The top bar and the mobile drawer each have a copy; keep them in sync. ── */
  const rangeButtons = document.querySelectorAll(".ga-range-btn");

  rangeButtons.forEach(function (btn) {
    btn.addEventListener("click", function () {
      rangeButtons.forEach(function (b) {
        b.setAttribute("aria-pressed", String(b.dataset.range === btn.dataset.range));
      });
      renderKpis(true);
    });
  });

  /* ── KPI cards (step 2) ───────────────────────────────────
     Fictional data for yourclient.net (a Cairo dental clinic).
     delta = % change vs the previous period of the same length.
     Bounce rate is "lower is better", so a drop is shown as good. */
  const KPI_DATA = {
    7: {
      users: { value: 1047, delta: 5.9 },
      sessions: { value: 1486, delta: 3.1 },
      bounce: { value: 43.8, delta: 1.4, lowerIsBetter: true },
      duration: { value: 151, delta: 4.2 },
    },
    30: {
      users: { value: 4286, delta: 12.4 },
      sessions: { value: 6173, delta: 8.7 },
      bounce: { value: 41.3, delta: -3.2, lowerIsBetter: true },
      duration: { value: 138, delta: -6.1 },
    },
  };

  const reduceMotion =
    globalThis.matchMedia &&
    globalThis.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const ARROW_UP =
    '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="12" y1="19" x2="12" y2="5"/><polyline points="5 12 12 5 19 12"/></svg>';
  const ARROW_DOWN =
    '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="12" y1="5" x2="12" y2="19"/><polyline points="19 12 12 19 5 12"/></svg>';

  function t(key, fallback) {
    return globalThis.ncI18n ? globalThis.ncI18n.t(key, fallback) : fallback;
  }

  function currentRange() {
    const pressed = document.querySelector('.ga-range-btn[aria-pressed="true"]');
    return pressed ? pressed.dataset.range : "30";
  }

  function format(key, value) {
    if (key === "bounce") return value.toFixed(1) + "%";
    if (key === "duration") {
      const total = Math.round(value);
      const m = Math.floor(total / 60);
      const s = String(total % 60).padStart(2, "0");
      return m + t("kpi.min", "m") + " " + s + t("kpi.sec", "s");
    }
    return Math.round(value).toLocaleString("en-US");
  }

  /* Count from the value currently shown to the new one */
  function animateValue(el, key, from, to) {
    if (reduceMotion || from === to) {
      el.textContent = format(key, to);
      return;
    }
    const start = performance.now();
    const duration = 900;
    const tick = function (now) {
      const p = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      el.textContent = format(key, from + (to - from) * eased);
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  const kpiCards = document.querySelectorAll("[data-kpi]");
  const shown = {};

  function renderKpis(animate) {
    const range = currentRange();
    const data = KPI_DATA[range];

    kpiCards.forEach(function (card) {
      const key = card.dataset.kpi;
      const item = data[key];
      const valueEl = card.querySelector("[data-kpi-value]");
      const deltaEl = card.querySelector("[data-kpi-delta]");
      const compareEl = card.querySelector("[data-kpi-compare]");

      /* Arabic minutes/seconds ("2د 18ث") read right-to-left; everything else stays LTR */
      const arabic = globalThis.ncI18n && globalThis.ncI18n.lang() === "ar";
      valueEl.dir = key === "duration" && arabic ? "rtl" : "ltr";

      const from = shown[key] === undefined ? 0 : shown[key];
      if (animate) animateValue(valueEl, key, from, item.value);
      else valueEl.textContent = format(key, item.value);
      shown[key] = item.value;

      const rising = item.delta >= 0;
      const good = item.lowerIsBetter ? !rising : rising;
      deltaEl.className = "ga-kpi-delta " + (good ? "is-good" : "is-bad");
      deltaEl.innerHTML =
        (rising ? ARROW_UP : ARROW_DOWN) +
        '<span dir="ltr">' + Math.abs(item.delta).toFixed(1) + "%</span>";
      deltaEl.setAttribute(
        "aria-label",
        (rising ? t("kpi.up", "Up") : t("kpi.down", "Down")) + " " + Math.abs(item.delta).toFixed(1) + "%",
      );
      compareEl.textContent =
        range === "7" ? t("kpi.vs7", "vs previous 7 days") : t("kpi.vs30", "vs previous 30 days");
    });
  }

  if (kpiCards.length) {
    /* First paint: count up from zero once the cards scroll into view */
    renderKpis(false);
    kpiCards.forEach(function (card) {
      card.querySelector("[data-kpi-value]").textContent = format(card.dataset.kpi, 0);
    });
    Object.keys(shown).forEach(function (k) {
      shown[k] = 0;
    });

    const kpiRow = document.querySelector(".ga-kpis");
    if ("IntersectionObserver" in globalThis) {
      const io = new IntersectionObserver(
        function (entries) {
          if (entries[0].isIntersecting) {
            renderKpis(true);
            io.disconnect();
          }
        },
        { threshold: 0.4 },
      );
      io.observe(kpiRow);
    } else {
      renderKpis(false);
    }

    document.addEventListener("nc:langchange", function () {
      renderKpis(false);
    });
  }

  /* ── Sessions over time — SVG line chart (step 3) ─────────
     Daily sessions; totals match the Sessions KPI exactly
     (30 days: 6,173 vs 5,679 · 7 days: 1,486 vs 1,441).
     Fridays dip (clinic closed), Saturdays peak. Last day = 27 Nov 2026.
     Previous-period points are matched by day of week (as analytics tools
     do), so each comparison is like-for-like. */
  const SESSIONS = {
    30: {
      current: [183, 125, 244, 247, 207, 205, 231, 194, 123, 242, 218, 240, 223, 201, 225,
        138, 233, 238, 228, 189, 224, 199, 130, 265, 245, 234, 213, 200, 189, 140],
      previous: [179, 113, 239, 202, 203, 189, 185, 186, 112, 234, 204, 192, 192, 208, 177,
        116, 243, 233, 208, 193, 214, 177, 128, 234, 210, 197, 193, 211, 182, 125],
    },
    7: {
      current: [265, 245, 234, 213, 200, 189, 140],
      previous: [233, 238, 228, 189, 224, 199, 130],
    },
  };
  const LAST_DAY = new Date(2026, 10, 27);
  const SVG_NS = "http://www.w3.org/2000/svg";

  const chartBox = document.querySelector("[data-chart]");
  const chartSub = document.querySelector("[data-chart-sub]");
  const tooltip = document.querySelector("[data-chart-tooltip]");

  if (chartBox && tooltip) {
    let state = null; /* geometry of the drawn chart, used by the tooltip */
    let activeIndex = -1;

    const isAr = function () {
      return globalThis.ncI18n && globalThis.ncI18n.lang() === "ar";
    };

    const dayDate = function (count, i) {
      const d = new Date(LAST_DAY);
      d.setDate(d.getDate() - (count - 1 - i));
      return d;
    };

    const fmtDate = function (date, withWeekday) {
      const opts = { day: "numeric", month: "short" };
      if (withWeekday) opts.weekday = "short";
      return new Intl.DateTimeFormat(isAr() ? "ar-u-nu-latn" : "en-GB", opts).format(date);
    };

    const fmtNum = function (n) {
      return Math.round(n).toLocaleString("en-US");
    };

    const el = function (name, attrs) {
      const node = document.createElementNS(SVG_NS, name);
      Object.keys(attrs).forEach(function (k) {
        node.setAttribute(k, attrs[k]);
      });
      return node;
    };

    /* Round the y-axis top up to a tidy step */
    const niceMax = function (value) {
      const step = value > 200 ? 50 : 25;
      return Math.ceil((value * 1.08) / step) * step;
    };

    const drawChart = function (animate) {
      const range = currentRange();
      const data = SESSIONS[range];
      const count = data.current.length;
      const width = Math.max(chartBox.clientWidth, 160);
      const narrow = width < 520;
      const height = narrow ? 210 : 280;
      const pad = { top: 16, right: 12, bottom: 30, left: narrow ? 34 : 42 };
      const innerW = width - pad.left - pad.right;
      const innerH = height - pad.top - pad.bottom;
      const max = niceMax(Math.max.apply(null, data.current.concat(data.previous)));

      const x = function (i) {
        return pad.left + (count === 1 ? innerW / 2 : (innerW * i) / (count - 1));
      };
      const y = function (v) {
        return pad.top + innerH - (innerH * v) / max;
      };
      const linePath = function (values) {
        return values
          .map(function (v, i) {
            return (i ? "L" : "M") + x(i).toFixed(1) + " " + y(v).toFixed(1);
          })
          .join(" ");
      };

      const svg = el("svg", {
        class: "ga-chart-svg",
        viewBox: "0 0 " + width + " " + height,
        width: width,
        height: height,
        "aria-hidden": "true",
        focusable: "false",
      });

      /* Gradient fill + reveal mask (lines "draw" left to right) */
      const defs = el("defs", {});
      const grad = el("linearGradient", { id: "ga-area-grad", x1: "0", y1: "0", x2: "0", y2: "1" });
      grad.appendChild(el("stop", { offset: "0%", class: "ga-area-stop-top" }));
      grad.appendChild(el("stop", { offset: "100%", class: "ga-area-stop-bottom" }));
      defs.appendChild(grad);
      const clip = el("clipPath", { id: "ga-reveal" });
      const clipRect = el("rect", { x: "0", y: "0", width: animate ? "0" : String(width), height: String(height) });
      clip.appendChild(clipRect);
      defs.appendChild(clip);
      svg.appendChild(defs);

      /* Grid + y-axis labels */
      const grid = el("g", { class: "ga-chart-grid" });
      for (let s = 0; s <= 4; s++) {
        const v = (max / 4) * s;
        const gy = y(v);
        grid.appendChild(el("line", { x1: pad.left, x2: width - pad.right, y1: gy, y2: gy }));
        const label = el("text", { x: pad.left - 8, y: gy + 4, class: "ga-chart-ylabel" });
        label.textContent = fmtNum(v);
        grid.appendChild(label);
      }
      svg.appendChild(grid);

      /* X-axis labels: as many as fit. Arabic month names are longer, so
         they get more room (≈56/84px English, ≈80/120px Arabic) */
      const xAxis = el("g", { class: "ga-chart-xlabels" });
      const slot = isAr() ? 80 : 56;
      const slotWeekday = isAr() ? 120 : 84;
      const withWeekday = count <= 7 && innerW / count >= slotWeekday;
      const fits = Math.max(2, Math.floor(innerW / (withWeekday ? slotWeekday : slot)));
      const every = Math.max(1, Math.ceil(count / fits));
      for (let i = count - 1; i >= 0; i -= every) {
        /* Edge labels anchor inwards so they never hang off the chart */
        const anchor = i === count - 1 ? "end" : x(i) - pad.left < 24 ? "start" : "middle";
        const t = el("text", { x: anchor === "end" ? width - pad.right : x(i), y: height - 8, "text-anchor": anchor });
        t.textContent = fmtDate(dayDate(count, i), withWeekday);
        xAxis.appendChild(t);
      }
      svg.appendChild(xAxis);

      /* Series */
      const series = el("g", { "clip-path": "url(#ga-reveal)" });
      const areaD =
        linePath(data.current) +
        " L" + x(count - 1).toFixed(1) + " " + y(0) +
        " L" + x(0).toFixed(1) + " " + y(0) + " Z";
      series.appendChild(el("path", { d: areaD, class: "ga-chart-area" }));
      series.appendChild(el("path", { d: linePath(data.previous), class: "ga-chart-line ga-chart-line-prev" }));
      series.appendChild(el("path", { d: linePath(data.current), class: "ga-chart-line ga-chart-line-cur" }));
      svg.appendChild(series);

      /* Hover guide + markers (hidden until a day is active) */
      const guide = el("line", { class: "ga-chart-guide", x1: 0, x2: 0, y1: pad.top, y2: pad.top + innerH });
      const dotPrev = el("circle", { r: 4, class: "ga-chart-dot ga-chart-dot-prev" });
      const dotCur = el("circle", { r: 5, class: "ga-chart-dot ga-chart-dot-cur" });
      [guide, dotPrev, dotCur].forEach(function (n) {
        n.style.display = "none";
        svg.appendChild(n);
      });

      const old = chartBox.querySelector("svg");
      if (old) old.remove();
      chartBox.insertBefore(svg, tooltip);

      /* Measure the real labels and drop any that would collide
         (labels were added newest-first, so the newest date always stays) */
      let keptLeft = Infinity;
      Array.prototype.forEach.call(xAxis.querySelectorAll("text"), function (label) {
        const box = label.getBBox();
        if (box.x + box.width + 6 > keptLeft) label.remove();
        else keptLeft = box.x;
      });

      state = { data: data, count: count, x: x, y: y, guide: guide, dotPrev: dotPrev, dotCur: dotCur, width: width, pad: pad };

      /* Animate the reveal */
      if (animate && !reduceMotion) {
        const start = performance.now();
        const duration = 1100;
        const tick = function (now) {
          const p = Math.min((now - start) / duration, 1);
          const eased = 1 - Math.pow(1 - p, 3);
          clipRect.setAttribute("width", String(width * eased));
          if (p < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      } else {
        clipRect.setAttribute("width", String(width));
      }

      /* Subtitle + accessible summary */
      const cur = data.current.reduce(function (a, b) { return a + b; }, 0);
      const prev = data.previous.reduce(function (a, b) { return a + b; }, 0);
      const change = ((cur - prev) / prev) * 100;
      chartSub.textContent = range === "7"
        ? t("chart.sub7", "Daily sessions · last 7 days")
        : t("chart.sub30", "Daily sessions · last 30 days");
      chartBox.setAttribute(
        "aria-label",
        t("chart.summary", "Sessions in this period:") + " " + fmtNum(cur) +
          " (" + (change >= 0 ? "+" : "−") + Math.abs(change).toFixed(1) + "%)",
      );

      if (activeIndex >= count) activeIndex = -1;
      if (activeIndex >= 0) showDay(activeIndex);
      else hideDay();
    };

    const hideDay = function () {
      activeIndex = -1;
      tooltip.hidden = true;
      if (!state) return;
      [state.guide, state.dotPrev, state.dotCur].forEach(function (n) {
        n.style.display = "none";
      });
    };

    function showDay(i) {
      if (!state) return;
      activeIndex = i;
      const cx = state.x(i);
      const cur = state.data.current[i];
      const prev = state.data.previous[i];
      state.guide.setAttribute("x1", cx);
      state.guide.setAttribute("x2", cx);
      state.dotCur.setAttribute("cx", cx);
      state.dotCur.setAttribute("cy", state.y(cur));
      state.dotPrev.setAttribute("cx", cx);
      state.dotPrev.setAttribute("cy", state.y(prev));
      [state.guide, state.dotPrev, state.dotCur].forEach(function (n) {
        n.style.display = "";
      });

      const change = ((cur - prev) / prev) * 100;
      const good = change >= 0;
      tooltip.innerHTML =
        '<p class="ga-tip-date">' + fmtDate(dayDate(state.count, i), true) + "</p>" +
        '<p class="ga-tip-row ga-tip-cur"><span class="ga-tip-key"></span><span>' + t("chart.current", "This period") + '</span><b dir="ltr">' + fmtNum(cur) + "</b></p>" +
        '<p class="ga-tip-row ga-tip-prev"><span class="ga-tip-key"></span><span>' + t("chart.previous", "Previous period") + '</span><b dir="ltr">' + fmtNum(prev) + "</b></p>" +
        '<p class="ga-tip-change ' + (good ? "is-good" : "is-bad") + '" dir="ltr">' + (good ? "+" : "−") + Math.abs(change).toFixed(1) + "%</p>";
      tooltip.hidden = false;

      /* Keep the tooltip inside the chart */
      const tipW = tooltip.offsetWidth;
      let left = cx + 14;
      if (left + tipW > state.width - 4) left = cx - tipW - 14;
      /* Neither side fits (very narrow chart): pin inside the chart */
      if (left < 4) left = Math.max(4, state.width - tipW - 4);
      tooltip.style.left = left + "px";
      tooltip.style.top = state.pad.top + "px";
    }

    const indexFromEvent = function (clientX) {
      if (!state) return -1;
      const rect = chartBox.getBoundingClientRect();
      const px = clientX - rect.left;
      const step = state.count > 1 ? (state.x(1) - state.x(0)) : 1;
      const i = Math.round((px - state.pad.left) / step);
      return Math.min(state.count - 1, Math.max(0, i));
    };

    chartBox.addEventListener("pointermove", function (e) {
      showDay(indexFromEvent(e.clientX));
    });
    chartBox.addEventListener("pointerdown", function (e) {
      showDay(indexFromEvent(e.clientX));
    });
    chartBox.addEventListener("pointerleave", function (e) {
      if (e.pointerType === "mouse") hideDay();
    });

    /* Keyboard: arrows step through days, Home/End jump, Esc hides */
    chartBox.addEventListener("keydown", function (e) {
      if (!state) return;
      const last = state.count - 1;
      let i = activeIndex;
      if (e.key === "ArrowRight") i = i < 0 ? 0 : Math.min(last, i + 1);
      else if (e.key === "ArrowLeft") i = i < 0 ? last : Math.max(0, i - 1);
      else if (e.key === "Home") i = 0;
      else if (e.key === "End") i = last;
      else if (e.key === "Escape") {
        hideDay();
        return;
      } else return;
      e.preventDefault();
      showDay(i);
    });
    chartBox.addEventListener("blur", hideDay);

    /* Redraw: on range change (animated), language change, and resize */
    rangeButtons.forEach(function (btn) {
      btn.addEventListener("click", function () {
        drawChart(true);
      });
    });
    document.addEventListener("nc:langchange", function () {
      drawChart(false);
    });

    let lastWidth = 0;
    if ("ResizeObserver" in globalThis) {
      new ResizeObserver(function () {
        const w = chartBox.clientWidth;
        if (Math.abs(w - lastWidth) > 2) {
          lastWidth = w;
          drawChart(false);
        }
      }).observe(chartBox);
    }

    /* First draw: static, then animate when scrolled into view */
    drawChart(false);
    lastWidth = chartBox.clientWidth;
    if ("IntersectionObserver" in globalThis && !reduceMotion) {
      const chartIO = new IntersectionObserver(
        function (entries) {
          if (entries[0].isIntersecting) {
            drawChart(true);
            chartIO.disconnect();
          }
        },
        { threshold: 0.3 },
      );
      chartIO.observe(chartBox);
    }
  }
})();
