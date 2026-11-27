/* Business Website — English / Arabic switcher
   Demonstrates: a dependency-free bilingual site with full RTL mirroring.

   - English is always the default (lang="en", dir="ltr" in the HTML).
   - Arabic loads ONLY from ?lang=ar, a choice the visitor saved earlier,
     or a click on the toggle — never from the browser language.
   - English text lives in the markup; Arabic comes from BIZ_AR (i18n-ar.js).
     Originals are cached on first switch so going back is lossless.
   - Fires "biz:langchange" so direction-aware widgets (slider) can re-layout. */

(function () {
  "use strict";

  const KEY = "nilecore-biz-lang";
  const root = document.documentElement;
  const dict = typeof BIZ_AR === "object" ? BIZ_AR : {};
  const original = new WeakMap();
  let current = "en";

  function readSaved() {
    try {
      return localStorage.getItem(KEY);
    } catch (e) {
      return null;
    }
  }

  function save(lang) {
    try {
      localStorage.setItem(KEY, lang);
    } catch (e) {
      /* storage unavailable — the choice lasts for this page view only */
    }
  }

  function initialLang() {
    const fromUrl = new URLSearchParams(globalThis.location.search).get("lang");
    if (fromUrl === "ar" || fromUrl === "en") return fromUrl;
    return readSaved() === "ar" ? "ar" : "en";
  }

  /* Parse "attr:key|attr2:key2" */
  function attrPairs(el) {
    return (el.getAttribute("data-i18n-attr") || "")
      .split("|")
      .map(function (pair) {
        const i = pair.indexOf(":");
        return i > 0 ? [pair.slice(0, i).trim(), pair.slice(i + 1).trim()] : null;
      })
      .filter(Boolean);
  }

  function remember(el) {
    if (original.has(el)) return original.get(el);
    const saved = { html: el.innerHTML, attrs: {} };
    attrPairs(el).forEach(function (p) {
      saved.attrs[p[0]] = el.getAttribute(p[0]);
    });
    original.set(el, saved);
    return saved;
  }

  function apply(lang) {
    const toAr = lang === "ar";

    document.querySelectorAll("[data-i18n]").forEach(function (el) {
      const saved = remember(el);
      const key = el.getAttribute("data-i18n");
      if (toAr && dict[key] !== undefined) {
        el.innerHTML = dict[key];
      } else {
        el.innerHTML = saved.html;
      }
    });

    document.querySelectorAll("[data-i18n-attr]").forEach(function (el) {
      const saved = remember(el);
      attrPairs(el).forEach(function (p) {
        const value = toAr && dict[p[1]] !== undefined ? decode(dict[p[1]]) : saved.attrs[p[0]];
        if (value !== null && value !== undefined) el.setAttribute(p[0], value);
      });
    });

    root.lang = toAr ? "ar" : "en";
    root.dir = toAr ? "rtl" : "ltr";
    current = lang;
    renderToggles();
    document.dispatchEvent(new CustomEvent("biz:langchange", { detail: { lang: lang } }));
  }

  /* Attribute values in the dictionary may contain entities (&hellip;) */
  const decoder = document.createElement("textarea");
  function decode(html) {
    decoder.innerHTML = html;
    return decoder.value;
  }

  function renderToggles() {
    document.querySelectorAll("[data-lang-toggle]").forEach(function (btn) {
      if (current === "ar") {
        btn.textContent = "English";
        btn.lang = "en";
        btn.setAttribute("aria-label", "View the site in English");
      } else {
        btn.textContent = "عربي";
        btn.lang = "ar";
        btn.setAttribute("aria-label", "عرض الموقع بالعربية");
      }
    });
  }

  /* Small helper for app.js strings that are built in JS */
  globalThis.bizI18n = {
    lang: function () {
      return current;
    },
    t: function (key, fallback) {
      return current === "ar" && dict[key] !== undefined ? decode(dict[key]) : fallback;
    },
  };

  document.querySelectorAll("[data-lang-toggle]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      const next = current === "ar" ? "en" : "ar";
      save(next);
      apply(next);
    });
  });

  const start = initialLang();
  if (start === "ar") {
    apply("ar");
  } else {
    renderToggles();
  }
})();
