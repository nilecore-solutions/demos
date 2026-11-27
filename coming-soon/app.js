/* Coming-soon page — fills in the requested demo (?demo=slug) and the status
   chips from DEMOS (../scripts/demos.js), in the active language.
   Re-renders when the language changes. */

(function () {
  "use strict";

  const params = new URLSearchParams(globalThis.location.search);
  const current = params.get("demo") || "";
  const demo = DEMOS.find(function (d) {
    return d.slug === current;
  });

  const nameEl = document.getElementById("js-demo-name");
  const descEl = document.getElementById("js-demo-desc");
  const hoursEl = document.getElementById("js-hours");
  const grid = document.getElementById("js-demos-grid");

  const defaults = {
    name: nameEl.innerHTML,
    desc: descEl.innerHTML,
    hours: hoursEl.textContent,
  };

  function i18n() {
    return globalThis.ncI18n;
  }

  function isAr() {
    return i18n() && i18n().lang() === "ar";
  }

  function t(key, fallback) {
    return i18n() ? i18n().t(key, fallback) : fallback;
  }

  function field(d, name) {
    return isAr() && d.ar && d.ar[name] ? d.ar[name] : d[name];
  }

  /* "Business Website" → "Business<br><em>Website</em>" */
  function splitTitle(text) {
    const words = text.split(" ");
    if (words.length < 2) return "<em>" + text + "</em>";
    return words[0] + "<br /><em>" + words.slice(1).join(" ") + "</em>";
  }

  function renderHero() {
    if (demo) {
      const name = field(demo, "name");
      document.title = name + " — " + t("js.titleSuffix", "Coming Soon · NileCore Solutions");
      nameEl.innerHTML = splitTitle(name);
      descEl.textContent = field(demo, "desc");
      hoursEl.textContent = t("js.hours", "Build time:") + " " + field(demo, "hours");
    } else {
      nameEl.innerHTML = i18n() ? i18n().html("cs.title", defaults.name) : defaults.name;
      descEl.innerHTML = i18n() ? i18n().html("cs.desc", defaults.desc) : defaults.desc;
      hoursEl.textContent = t("cs.planned", defaults.hours);
    }
  }

  function renderChips() {
    grid.innerHTML = "";
    DEMOS.forEach(function (d) {
      const isCurrent = d.slug === current;
      const chip = document.createElement(d.live ? "a" : "span");
      if (d.live) chip.href = "../" + d.slug + "/index.html";
      chip.className =
        "demo-chip" + (d.live ? " is-live" : "") + (isCurrent ? " is-current" : "");
      chip.setAttribute("data-reveal", "");
      if (isCurrent) chip.setAttribute("aria-current", "page");
      const dot = d.live ? "dot-live" : isCurrent ? "dot-current" : "dot-soon";
      chip.innerHTML = '<span class="status-dot ' + dot + '" aria-hidden="true"></span>';
      chip.appendChild(document.createTextNode(field(d, "name")));
      grid.appendChild(chip);
    });
    if (globalThis.ncSite) globalThis.ncSite.reveal(grid);
  }

  function render() {
    renderHero();
    renderChips();
  }

  render();
  document.addEventListener("nc:langchange", render);
})();
