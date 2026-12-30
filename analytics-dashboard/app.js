/* Demo 01 — Analytics Dashboard
   Handles: collapsible sidebar groups, the date range control (switches all
   period data), KPI count-up with deltas, sessions line chart, traffic sources
   donut, top pages / countries tables, devices, goals, the live realtime panel, the CSV export,
   and keeping sticky offsets in line with the demo banner's real height.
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
     Fictional data for smileclinic.example (a Cairo dental clinic).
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

  /* ── Traffic sources — SVG donut + bar list (step 4) ──────
     Sessions by channel; each period sums to the Sessions KPI
     (30 days: 6,173 · 7 days: 1,486). */
  const SOURCES = {
    30: { organic: 2692, direct: 1518, social: 1247, referral: 716 },
    7: { organic: 641, direct: 372, social: 307, referral: 166 },
  };
  const SOURCE_META = [
    { key: "organic", label: "Organic search", detail: "Google", color: "var(--ga-primary)" },
    { key: "direct", label: "Direct", detail: "Typed URL or bookmark", color: "var(--ga-chart-2)" },
    { key: "social", label: "Social", detail: "Facebook · Instagram", color: "var(--ga-chart-3)" },
    { key: "referral", label: "Referral", detail: "Partner & directory sites", color: "var(--ga-live)" },
  ];

  const donutBox = document.querySelector("[data-donut]");
  const sourceList = document.querySelector("[data-sources]");

  if (donutBox && sourceList) {
    const donutValue = donutBox.querySelector("[data-donut-value]");
    const donutLabel = donutBox.querySelector("[data-donut-label]");
    const sourcesSub = document.querySelector("[data-sources-sub]");
    const SIZE = 200;
    const STROKE = 26;
    const R = (SIZE - STROKE) / 2;
    const CIRC = 2 * Math.PI * R;
    const GAP = 2.5; /* px of space between segments */
    let segments = [];
    let rows = [];
    let totals = null;
    let focusKey = null;

    const sum = function (obj) {
      return Object.keys(obj).reduce(function (a, k) {
        return a + obj[k];
      }, 0);
    };

    const pct = function (v, total) {
      return ((v / total) * 100).toFixed(1) + "%";
    };

    const setCenter = function (key) {
      if (!totals) return;
      if (key) {
        donutValue.textContent = Math.round(totals.data[key]).toLocaleString("en-US");
        donutLabel.textContent = t("src." + key, SOURCE_META.find(function (m) { return m.key === key; }).label);
      } else {
        donutValue.textContent = totals.total.toLocaleString("en-US");
        donutLabel.textContent = t("src.total", "Total sessions");
      }
    };

    const highlight = function (key) {
      focusKey = key;
      segments.forEach(function (s) {
        s.node.classList.toggle("is-dim", key !== null && s.key !== key);
        s.node.classList.toggle("is-active", s.key === key);
      });
      rows.forEach(function (r) {
        r.classList.toggle("is-dim", key !== null && r.dataset.source !== key);
        r.classList.toggle("is-active", r.dataset.source === key);
      });
      setCenter(key);
    };

    const drawSources = function (animate) {
      const range = currentRange();
      const data = SOURCES[range];
      const total = sum(data);
      totals = { data: data, total: total };

      /* Donut */
      const svg = document.createElementNS(SVG_NS, "svg");
      svg.setAttribute("viewBox", "0 0 " + SIZE + " " + SIZE);
      svg.setAttribute("class", "ga-donut-svg");
      svg.setAttribute("aria-hidden", "true");
      svg.setAttribute("focusable", "false");

      const track = document.createElementNS(SVG_NS, "circle");
      track.setAttribute("cx", SIZE / 2);
      track.setAttribute("cy", SIZE / 2);
      track.setAttribute("r", R);
      track.setAttribute("class", "ga-donut-track");
      svg.appendChild(track);

      segments = [];
      let offset = 0;
      SOURCE_META.forEach(function (meta) {
        const len = (data[meta.key] / total) * CIRC;
        const c = document.createElementNS(SVG_NS, "circle");
        c.setAttribute("cx", SIZE / 2);
        c.setAttribute("cy", SIZE / 2);
        c.setAttribute("r", R);
        c.setAttribute("class", "ga-donut-seg");
        c.style.stroke = meta.color;
        c.setAttribute("stroke-dasharray", Math.max(len - GAP, 0.1) + " " + CIRC);
        c.setAttribute("stroke-dashoffset", String(-offset));
        c.dataset.source = meta.key;
        c.addEventListener("pointerenter", function () { highlight(meta.key); });
        c.addEventListener("pointerdown", function () { highlight(meta.key); });
        svg.appendChild(c);
        segments.push({ key: meta.key, node: c, len: len });
        offset += len;
      });

      const old = donutBox.querySelector("svg");
      if (old) old.remove();
      donutBox.insertBefore(svg, donutBox.firstChild);

      /* Sweep in: each segment grows from 0 to its length */
      if (animate && !reduceMotion) {
        const start = performance.now();
        const duration = 1000;
        const tick = function (now) {
          const p = Math.min((now - start) / duration, 1);
          const eased = 1 - Math.pow(1 - p, 3);
          let drawn = 0;
          segments.forEach(function (s) {
            const visible = Math.max(0, Math.min(s.len, CIRC * eased - drawn));
            s.node.setAttribute("stroke-dasharray", Math.max(visible - GAP, 0.1) + " " + CIRC);
            s.node.setAttribute("stroke-dashoffset", String(-drawn));
            drawn += s.len;
          });
          if (p < 1) requestAnimationFrame(tick);
        };
        segments.forEach(function (s) {
          s.node.setAttribute("stroke-dasharray", "0.1 " + CIRC);
        });
        requestAnimationFrame(tick);
      }

      /* Bar list */
      sourceList.innerHTML = "";
      rows = [];
      const max = Math.max.apply(null, SOURCE_META.map(function (m) { return data[m.key]; }));
      SOURCE_META.forEach(function (meta) {
        const value = data[meta.key];
        const li = document.createElement("li");
        li.className = "ga-source";
        li.dataset.source = meta.key;
        li.tabIndex = 0;
        li.style.setProperty("--src-color", meta.color);
        li.innerHTML =
          '<span class="ga-source-dot" aria-hidden="true"></span>' +
          '<span class="ga-source-name">' + t("src." + meta.key, meta.label) +
          '<small>' + t("src." + meta.key + ".d", meta.detail) + "</small></span>" +
          '<span class="ga-source-nums" dir="ltr"><b>' + value.toLocaleString("en-US") + "</b> " + pct(value, total) + "</span>" +
          '<span class="ga-source-bar" aria-hidden="true"><span></span></span>';
        const fill = li.querySelector(".ga-source-bar span");
        fill.style.width = animate && !reduceMotion ? "0%" : (value / max) * 100 + "%";
        li.addEventListener("pointerenter", function () { highlight(meta.key); });
        li.addEventListener("focus", function () { highlight(meta.key); });
        sourceList.appendChild(li);
        rows.push(li);
        if (animate && !reduceMotion) {
          requestAnimationFrame(function () {
            requestAnimationFrame(function () {
              fill.style.width = (value / max) * 100 + "%";
            });
          });
        }
      });

      /* Text + accessible summary */
      sourcesSub.textContent = range === "7"
        ? t("src.sub7", "Sessions by channel · last 7 days")
        : t("src.sub30", "Sessions by channel · last 30 days");
      donutBox.setAttribute(
        "aria-label",
        t("src.summary", "Traffic sources:") + " " +
          SOURCE_META.map(function (m) {
            return t("src." + m.key, m.label) + " " + pct(data[m.key], total);
          }).join(", "),
      );

      highlight(focusKey);
    };

    /* Clear the highlight when the pointer or focus leaves the panel */
    const panel = donutBox.closest(".ga-sources-panel");
    panel.addEventListener("pointerleave", function () { highlight(null); });
    panel.addEventListener("focusout", function (e) {
      if (!panel.contains(e.relatedTarget)) highlight(null);
    });

    rangeButtons.forEach(function (btn) {
      btn.addEventListener("click", function () {
        drawSources(true);
      });
    });
    document.addEventListener("nc:langchange", function () {
      drawSources(false);
    });

    drawSources(false);
    if ("IntersectionObserver" in globalThis && !reduceMotion) {
      const srcIO = new IntersectionObserver(
        function (entries) {
          if (entries[0].isIntersecting) {
            drawSources(true);
            srcIO.disconnect();
          }
        },
        { threshold: 0.3 },
      );
      srcIO.observe(donutBox);
    }
  }

  /* ── Top pages + top countries tables (step 5) ────────────
     Countries sum to the Users KPI (30 days: 4,286 · 7 days: 1,047).
     time = average seconds on page. */
  const PAGES = {
    30: [
      { key: "home", path: "/", title: "Home", views: 4812, time: 102 },
      { key: "whitening", path: "/services/teeth-whitening", title: "Teeth whitening", views: 2163, time: 156 },
      { key: "book", path: "/book", title: "Book an appointment", views: 1874, time: 78 },
      { key: "aligners", path: "/services/clear-aligners", title: "Clear aligners", views: 1409, time: 184 },
      { key: "prices", path: "/prices", title: "Prices", views: 1236, time: 131 },
      { key: "about", path: "/about", title: "Meet the dentists", views: 788, time: 87 },
    ],
    7: [
      { key: "home", path: "/", title: "Home", views: 1163, time: 98 },
      { key: "whitening", path: "/services/teeth-whitening", title: "Teeth whitening", views: 538, time: 149 },
      { key: "book", path: "/book", title: "Book an appointment", views: 471, time: 81 },
      { key: "aligners", path: "/services/clear-aligners", title: "Clear aligners", views: 327, time: 191 },
      { key: "prices", path: "/prices", title: "Prices", views: 302, time: 126 },
      { key: "about", path: "/about", title: "Meet the dentists", views: 186, time: 92 },
    ],
  };
  const COUNTRIES = {
    30: { EG: 3512, SA: 287, GB: 148, DE: 96, US: 81, other: 162 },
    7: { EG: 861, SA: 70, GB: 34, DE: 23, US: 19, other: 40 },
  };
  const COUNTRY_NAMES = {
    EG: "Egypt", SA: "Saudi Arabia", GB: "United Kingdom", DE: "Germany", US: "United States", other: "Other countries",
  };

  /* Small SVG flags — flag emojis do not render on Windows */
  const FLAGS = {
    EG: '<rect width="21" height="5" fill="#ce1126"/><rect y="4.67" width="21" height="4.67" fill="#fff"/><rect y="9.33" width="21" height="4.67" fill="#000"/><rect x="9.3" y="5.6" width="2.4" height="2.8" rx="0.6" fill="#c09300"/>',
    SA: '<rect width="21" height="14" fill="#006c35"/><rect x="5" y="5" width="11" height="1.2" rx="0.6" fill="#fff"/><rect x="6" y="9" width="9" height="1" rx="0.5" fill="#fff"/>',
    GB: '<rect width="21" height="14" fill="#012169"/><path d="M0 0L21 14M21 0L0 14" stroke="#fff" stroke-width="2.8"/><path d="M0 0L21 14M21 0L0 14" stroke="#c8102e" stroke-width="1"/><path d="M10.5 0V14M0 7H21" stroke="#fff" stroke-width="4.2"/><path d="M10.5 0V14M0 7H21" stroke="#c8102e" stroke-width="2.4"/>',
    DE: '<rect width="21" height="4.67" fill="#000"/><rect y="4.67" width="21" height="4.67" fill="#dd0000"/><rect y="9.33" width="21" height="4.67" fill="#ffce00"/>',
    US: '<rect width="21" height="14" fill="#fff"/><path d="M0 1h21M0 3.15h21M0 5.3h21M0 7.45h21M0 9.6h21M0 11.75h21M0 13.9h21" stroke="#b22234" stroke-width="1.08"/><rect width="9" height="7.5" fill="#3c3b6e"/>',
    other: '<circle cx="10.5" cy="7" r="6.2" fill="none" stroke="currentColor" stroke-width="1.3"/><path d="M4.3 7h12.4M10.5 0.8c2 1.8 2.8 4 2.8 6.2s-0.8 4.4-2.8 6.2c-2-1.8-2.8-4-2.8-6.2s0.8-4.4 2.8-6.2z" fill="none" stroke="currentColor" stroke-width="1.1"/>',
  };

  const pagesBody = document.querySelector("[data-pages]");
  const countriesBody = document.querySelector("[data-countries]");

  if (pagesBody && countriesBody) {
    const pagesSub = document.querySelector("[data-pages-sub]");
    const countriesSub = document.querySelector("[data-countries-sub]");

    const fmtTime = function (secs) {
      return Math.floor(secs / 60) + ":" + String(secs % 60).padStart(2, "0");
    };

    const flag = function (code) {
      return (
        '<svg class="ga-flag' + (code === "other" ? " ga-flag-other" : "") +
        '" width="21" height="14" viewBox="0 0 21 14" aria-hidden="true" focusable="false">' +
        FLAGS[code] + "</svg>"
      );
    };

    /* Rows fade in one after another; bars fill afterwards */
    const enter = function (rows, animate) {
      rows.forEach(function (row, i) {
        row.style.setProperty("--row-i", i);
        if (animate && !reduceMotion) {
          row.classList.add("is-entering");
          row.addEventListener("animationend", function () {
            row.classList.remove("is-entering");
          }, { once: true });
        }
      });
    };

    const renderTables = function (animate) {
      const range = currentRange();

      /* Top pages */
      pagesBody.innerHTML = "";
      PAGES[range].forEach(function (p) {
        const tr = document.createElement("tr");
        tr.innerHTML =
          '<th scope="row"><span class="ga-pg-name">' + t("pg." + p.key, p.title) + "</span>" +
          '<span class="ga-page-path" dir="ltr" title="' + p.path + '">' + p.path + "</span></th>" +
          '<td class="ga-num" dir="ltr">' + p.views.toLocaleString("en-US") + "</td>" +
          '<td class="ga-num ga-col-time" dir="ltr">' + fmtTime(p.time) + "</td>";
        pagesBody.appendChild(tr);
      });
      enter(pagesBody.querySelectorAll("tr"), animate);
      pagesSub.textContent = range === "7"
        ? t("pg.sub7", "By views · last 7 days")
        : t("pg.sub30", "By views · last 30 days");

      /* Top countries */
      const data = COUNTRIES[range];
      const codes = Object.keys(data);
      const total = codes.reduce(function (a, c) { return a + data[c]; }, 0);
      const max = Math.max.apply(null, codes.map(function (c) { return data[c]; }));
      countriesBody.innerHTML = "";
      codes.forEach(function (code) {
        const share = (data[code] / total) * 100;
        const tr = document.createElement("tr");
        tr.innerHTML =
          '<th scope="row"><span class="ga-country">' + flag(code) +
          '<span class="ga-country-name" title="' + t("ct." + code, COUNTRY_NAMES[code]) + '">' + t("ct." + code, COUNTRY_NAMES[code]) + "</span></span>" +
          '<span class="ga-bar" aria-hidden="true"><span></span></span></th>' +
          '<td class="ga-num" dir="ltr"><b>' + data[code].toLocaleString("en-US") + "</b>" +
          '<small>' + share.toFixed(1) + "%</small></td>";
        const fill = tr.querySelector(".ga-bar span");
        const target = (data[code] / max) * 100 + "%";
        if (animate && !reduceMotion) {
          fill.style.width = "0%";
          requestAnimationFrame(function () {
            requestAnimationFrame(function () {
              fill.style.width = target;
            });
          });
        } else {
          fill.style.width = target;
        }
        countriesBody.appendChild(tr);
      });
      enter(countriesBody.querySelectorAll("tr"), animate);
      countriesSub.textContent = range === "7"
        ? t("ct.sub7", "Users by country · last 7 days")
        : t("ct.sub30", "Users by country · last 30 days");
    };

    rangeButtons.forEach(function (btn) {
      btn.addEventListener("click", function () {
        renderTables(true);
      });
    });
    document.addEventListener("nc:langchange", function () {
      renderTables(false);
    });

    renderTables(false);
    if ("IntersectionObserver" in globalThis && !reduceMotion) {
      const tableIO = new IntersectionObserver(
        function (entries) {
          if (entries[0].isIntersecting) {
            renderTables(true);
            tableIO.disconnect();
          }
        },
        { threshold: 0.25 },
      );
      tableIO.observe(pagesBody.closest(".ga-panel"));
    }
  }

  /* ── Device split + goal completions (step 6) ─────────────
     Devices sum to the Sessions KPI (30 days: 6,173 · 7 days: 1,486).
     Goals: delta = % change vs the previous period. */
  const DEVICES = {
    30: { mobile: 4197, desktop: 1605, tablet: 371 },
    7: { mobile: 1025, desktop: 379, tablet: 82 },
  };
  const GOALS = {
    30: [
      { key: "form", label: "Booking form submits", value: 64, delta: 18.5 },
      { key: "whatsapp", label: "WhatsApp clicks", value: 213, delta: 27.5 },
      { key: "phone", label: "Phone clicks", value: 97, delta: -4.0 },
    ],
    7: [
      { key: "form", label: "Booking form submits", value: 17, delta: 13.3 },
      { key: "whatsapp", label: "WhatsApp clicks", value: 55, delta: 10.0 },
      { key: "phone", label: "Phone clicks", value: 22, delta: -8.3 },
    ],
  };

  const deviceRows = document.querySelectorAll("[data-device]");
  const goalsBody = document.querySelector("[data-goals]");

  if (deviceRows.length && goalsBody) {
    const devicesSub = document.querySelector("[data-devices-sub]");
    const goalsSub = document.querySelector("[data-goals-sub]");
    const goalsTotal = document.querySelector("[data-goals-total]");

    const growBar = function (fill, target, animate) {
      if (animate && !reduceMotion) {
        fill.style.width = "0%";
        requestAnimationFrame(function () {
          requestAnimationFrame(function () {
            fill.style.width = target;
          });
        });
      } else {
        fill.style.width = target;
      }
    };

    const renderSmallPanels = function (animate) {
      const range = currentRange();

      /* Devices */
      const dev = DEVICES[range];
      const total = dev.mobile + dev.desktop + dev.tablet;
      deviceRows.forEach(function (row) {
        const key = row.dataset.device;
        row.querySelector("[data-device-value]").textContent = dev[key].toLocaleString("en-US");
        row.querySelector("[data-device-share]").textContent = ((dev[key] / total) * 100).toFixed(1) + "%";
        growBar(row.querySelector("[data-device-bar]"), (dev[key] / total) * 100 + "%", animate);
      });
      devicesSub.textContent = range === "7"
        ? t("dv.sub7", "Sessions by device · last 7 days")
        : t("dv.sub30", "Sessions by device · last 30 days");

      /* Goals */
      goalsBody.innerHTML = "";
      let sumGoals = 0;
      GOALS[range].forEach(function (g) {
        sumGoals += g.value;
        const up = g.delta >= 0;
        const tr = document.createElement("tr");
        tr.innerHTML =
          '<th scope="row"><span class="ga-goal ga-goal-' + g.key + '"><span class="ga-goal-dot" aria-hidden="true"></span>' +
          t("gl." + g.key, g.label) + "</span></th>" +
          '<td class="ga-num" dir="ltr"><b>' + g.value.toLocaleString("en-US") + "</b></td>" +
          '<td class="ga-num" dir="ltr"><span class="ga-kpi-delta ' + (up ? "is-good" : "is-bad") + '">' +
          (up ? ARROW_UP : ARROW_DOWN) + Math.abs(g.delta).toFixed(1) + "%</span></td>";
        goalsBody.appendChild(tr);
      });
      goalsTotal.textContent = sumGoals.toLocaleString("en-US");
      goalsSub.textContent = range === "7"
        ? t("gl.sub7", "Actions visitors took · last 7 days")
        : t("gl.sub30", "Actions visitors took · last 30 days");
    };

    rangeButtons.forEach(function (btn) {
      btn.addEventListener("click", function () {
        renderSmallPanels(true);
      });
    });
    document.addEventListener("nc:langchange", function () {
      renderSmallPanels(false);
    });

    renderSmallPanels(false);
    if ("IntersectionObserver" in globalThis && !reduceMotion) {
      const smallIO = new IntersectionObserver(
        function (entries) {
          if (entries[0].isIntersecting) {
            renderSmallPanels(true);
            smallIO.disconnect();
          }
        },
        { threshold: 0.3 },
      );
      smallIO.observe(deviceRows[0].closest(".ga-panel"));
    }
  }

  /* ── Realtime (step 6) ────────────────────────────────────
     A live-feeling simulation: the active-user count drifts every
     2–3 s and a new per-minute bar slides in about every 5 s.
     Pauses while the browser tab is hidden. */
  const rtCount = document.querySelector("[data-rt-count]");
  const rtBars = document.querySelector("[data-rt-bars]");
  const rtPages = document.querySelector("[data-rt-pages]");

  if (rtCount && rtBars && rtPages) {
    const RT_PAGES = [
      { key: "home", path: "/", title: "Home", weight: 0.38 },
      { key: "book", path: "/book", title: "Book an appointment", weight: 0.26 },
      { key: "whitening", path: "/services/teeth-whitening", title: "Teeth whitening", weight: 0.2 },
    ];
    let active = 24;
    let minutes = [17, 19, 18, 21, 23, 20, 18, 22, 25, 24, 21, 19, 22, 26, 27, 24, 22, 25, 28, 26,
      23, 21, 24, 27, 29, 26, 24, 22, 25, 24];
    let countTimer = null;
    let barTimer = null;

    /* Small seeded-looking drift so the number never jumps wildly */
    const drift = function (value, min, max, step) {
      const change = Math.round((Math.random() * 2 - 1) * step);
      return Math.min(max, Math.max(min, value + change));
    };

    const renderBars = function () {
      const max = Math.max.apply(null, minutes);
      rtBars.innerHTML = "";
      minutes.forEach(function (m, i) {
        const bar = document.createElement("span");
        bar.className = "ga-rt-bar" + (i === minutes.length - 1 ? " is-now" : "");
        bar.style.height = Math.max(8, (m / max) * 100) + "%";
        rtBars.appendChild(bar);
      });
    };

    const renderPages = function () {
      rtPages.innerHTML = "";
      let left = active;
      RT_PAGES.forEach(function (p, i) {
        const n = i === RT_PAGES.length - 1 ? Math.min(left, Math.round(active * p.weight)) : Math.round(active * p.weight);
        left -= n;
        const li = document.createElement("li");
        li.innerHTML =
          '<span class="ga-rt-page"><span>' + t("pg." + p.key, p.title) + '</span><small dir="ltr" title="' + p.path + '">' + p.path + "</small></span>" +
          '<b dir="ltr">' + n + "</b>";
        rtPages.appendChild(li);
      });
    };

    const renderCount = function (pulse) {
      rtCount.textContent = String(active);
      if (pulse && !reduceMotion) {
        rtCount.classList.remove("is-bump");
        void rtCount.offsetWidth; /* restart the CSS animation */
        rtCount.classList.add("is-bump");
      }
    };

    const tickCount = function () {
      active = drift(active, 14, 38, 3);
      renderCount(true);
      renderPages();
      countTimer = globalThis.setTimeout(tickCount, 2000 + Math.random() * 1000);
    };

    const tickBars = function () {
      minutes = minutes.slice(1).concat([drift(active, 12, 40, 2)]);
      renderBars();
      barTimer = globalThis.setTimeout(tickBars, 5000);
    };

    const start = function () {
      if (countTimer || barTimer) return;
      countTimer = globalThis.setTimeout(tickCount, 2500);
      barTimer = globalThis.setTimeout(tickBars, 5000);
    };

    const stop = function () {
      clearTimeout(countTimer);
      clearTimeout(barTimer);
      countTimer = null;
      barTimer = null;
    };

    document.addEventListener("visibilitychange", function () {
      if (document.hidden) stop();
      else start();
    });
    document.addEventListener("nc:langchange", renderPages);

    renderCount(false);
    renderBars();
    renderPages();
    start();
  }

  /* ── Export report — downloads the selected period as CSV ──
     Built in the browser from the same data the panels show. */
  const exportButtons = document.querySelectorAll(".ga-export");
  let exportTimer = null;

  const buildReport = function () {
    const range = currentRange();
    const kpi = KPI_DATA[range];
    const value = t("csv.value", "Value");
    const change = t("csv.change", "Change %");
    const daily = SESSIONS[range];
    const rows = [
      [t("csv.title", "Analytics report"), "smileclinic.example"],
      [t("top.range", "Date range"), range === "7" ? t("top.r7", "Last 7 days") : t("top.r30", "Last 30 days")],
      [t("csv.note", "All data in this demo is fictional")],
      [],
      [t("csv.metric", "Metric"), value, change],
      [t("kpi.users", "Users"), kpi.users.value, kpi.users.delta],
      [t("kpi.sessions", "Sessions"), kpi.sessions.value, kpi.sessions.delta],
      [t("kpi.bounce", "Bounce rate") + " (%)", kpi.bounce.value, kpi.bounce.delta],
      [t("kpi.duration", "Avg. session") + " (" + t("csv.seconds", "seconds") + ")", kpi.duration.value, kpi.duration.delta],
      [],
      [t("csv.daily", "Daily sessions")],
      [t("csv.date", "Date"), t("chart.current", "This period"), t("chart.previous", "Previous period")],
    ];

    daily.current.forEach(function (n, i) {
      const d = new Date(LAST_DAY);
      d.setDate(d.getDate() - (daily.current.length - 1 - i));
      const iso = [d.getFullYear(), String(d.getMonth() + 1).padStart(2, "0"), String(d.getDate()).padStart(2, "0")].join("-");
      rows.push([iso, n, daily.previous[i]]);
    });

    rows.push([], [t("src.title", "Traffic sources"), t("kpi.sessions", "Sessions")]);
    SOURCE_META.forEach(function (m) {
      rows.push([t("src." + m.key, m.label), SOURCES[range][m.key]]);
    });

    rows.push([], [t("pg.title", "Top pages"), t("pg.views", "Views"), t("pg.time", "Avg. time") + " (" + t("csv.seconds", "seconds") + ")"]);
    PAGES[range].forEach(function (p) {
      rows.push([p.path, p.views, p.time]);
    });

    rows.push([], [t("ct.title", "Top countries"), t("ct.users", "Users")]);
    Object.keys(COUNTRIES[range]).forEach(function (code) {
      rows.push([t("ct." + code, COUNTRY_NAMES[code]), COUNTRIES[range][code]]);
    });

    rows.push([], [t("dv.title", "Devices"), t("kpi.sessions", "Sessions")]);
    [["mobile", "Mobile"], ["desktop", "Desktop"], ["tablet", "Tablet"]].forEach(function (d) {
      rows.push([t("dv." + d[0], d[1]), DEVICES[range][d[0]]]);
    });

    rows.push([], [t("gl.title", "Goal completions"), value, change]);
    GOALS[range].forEach(function (g) {
      rows.push([t("gl." + g.key, g.label), g.value, g.delta]);
    });

    return rows
      .map(function (row) {
        return row
          .map(function (cell) {
            return '"' + String(cell).replace(/"/g, '""') + '"';
          })
          .join(",");
      })
      .join("\r\n");
  };

  const setExportLabel = function (key, fallback) {
    document.querySelectorAll("[data-export-label]").forEach(function (label) {
      label.textContent = t(key, fallback);
    });
  };

  exportButtons.forEach(function (btn) {
    btn.addEventListener("click", function () {
      /* The BOM makes Excel read the Arabic text as UTF-8 */
      const blob = new Blob(["\ufeff" + buildReport()], { type: "text/csv;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "smileclinic-report-" + currentRange() + "-days.csv";
      document.body.appendChild(link);
      link.click();
      link.remove();
      globalThis.setTimeout(function () {
        URL.revokeObjectURL(url);
      }, 1000);

      setExportLabel("top.exported", "Downloaded");
      clearTimeout(exportTimer);
      exportTimer = globalThis.setTimeout(function () {
        setExportLabel("top.export", "Export report");
      }, 2000);
    });
  });
})();
