/* NileCore Demos — Theme Toggle
   Include before </body>: <script src="../scripts/theme.js" defer></script>
   Add data-theme-toggle to the toggle button in each demo's HTML.
   Saved choice wins; otherwise the OS prefers-color-scheme setting is used. */

(function () {
  const KEY = "nilecore-theme";
  const root = document.documentElement;

  function readSaved() {
    try {
      return localStorage.getItem(KEY);
    } catch (e) {
      return null;
    }
  }

  function save(theme) {
    try {
      localStorage.setItem(KEY, theme);
    } catch (e) {
      /* storage unavailable (private mode, file:// restrictions) — keep in-memory only */
    }
  }

  function preferred() {
    const mq = globalThis.matchMedia
      ? globalThis.matchMedia("(prefers-color-scheme: dark)")
      : null;
    return mq && mq.matches ? "dark" : "light";
  }

  function setTheme(theme) {
    root.setAttribute("data-theme", theme);
  }

  setTheme(readSaved() || preferred());

  const LABELS = {
    en: { toLight: "Switch to light mode", toDark: "Switch to dark mode" },
    ar: { toLight: "التبديل إلى الوضع الفاتح", toDark: "التبديل إلى الوضع الداكن" },
  };

  function renderIcon(btn) {
    const isDark = root.getAttribute("data-theme") === "dark";
    const labels = LABELS[root.lang] || LABELS.en;
    btn.setAttribute("aria-label", isDark ? labels.toLight : labels.toDark);
    btn.innerHTML = isDark ? iconSun() : iconMoon();
  }

  /* A page may have several toggles (top bar + mobile drawer) */
  function init() {
    const buttons = document.querySelectorAll("[data-theme-toggle]");
    if (!buttons.length) return;

    const renderAll = function () {
      buttons.forEach(renderIcon);
    };

    renderAll();

    buttons.forEach(function (btn) {
      btn.addEventListener("click", function () {
        const next =
          root.getAttribute("data-theme") === "dark" ? "light" : "dark";
        setTheme(next);
        save(next);
        renderAll();
      });
    });

    /* Bilingual demos announce language switches; keep the labels in sync */
    document.addEventListener("nc:langchange", renderAll);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }

  function iconSun() {
    return '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>';
  }

  function iconMoon() {
    return '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';
  }
})();
