/* NileCore Demos — Mobile side drawer (shared)
   Markup:
     <button data-drawer-open aria-controls="ID" aria-expanded="false">…</button>
     <div class="nc-backdrop" data-drawer-close></div>
     <aside class="nc-drawer" id="ID"> … <button data-drawer-close>…</button></aside>
   The drawer is only "active" while its hamburger is visible (CSS decides
   the breakpoint). On larger screens the same element may be shown inline
   (e.g. the dashboard sidebar), so it is never made inert there.
   Handles: open/close, Esc, focus trap, return focus, close on link click
   and on resize past the breakpoint. */

(function () {
  "use strict";

  const root = document.documentElement;
  const FOCUSABLE =
    'a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])';

  const pairs = [];
  let active = null;

  function isMobile(pair) {
    return pair.trigger.offsetParent !== null;
  }

  function sync(pair) {
    const open = active === pair;
    pair.drawer.classList.toggle("is-open", open);
    pair.trigger.setAttribute("aria-expanded", String(open));
    /* Off-canvas and closed → keep it out of the tab order */
    pair.drawer.inert = isMobile(pair) && !open;
    root.classList.toggle("nc-drawer-open", active !== null);
  }

  function open(pair) {
    active = pair;
    sync(pair);
    const first = pair.drawer.querySelector(FOCUSABLE);
    if (first) first.focus();
  }

  function close() {
    if (!active) return;
    const pair = active;
    active = null;
    sync(pair);
    pair.trigger.focus();
  }

  document.querySelectorAll("[data-drawer-open]").forEach(function (trigger) {
    const drawer = document.getElementById(trigger.getAttribute("aria-controls"));
    if (!drawer) return;
    const pair = { trigger: trigger, drawer: drawer };
    pairs.push(pair);

    trigger.addEventListener("click", function () {
      if (active === pair) close();
      else open(pair);
    });

    /* Following a link inside the drawer closes it */
    drawer.addEventListener("click", function (e) {
      if (e.target.closest("a[href]")) close();
    });

    sync(pair);
  });

  document.querySelectorAll("[data-drawer-close]").forEach(function (el) {
    el.addEventListener("click", close);
  });

  document.addEventListener("keydown", function (e) {
    if (!active) return;
    if (e.key === "Escape") {
      close();
      return;
    }
    if (e.key !== "Tab") return;
    /* Keep focus inside the open drawer */
    const items = Array.prototype.filter.call(
      active.drawer.querySelectorAll(FOCUSABLE),
      function (el) {
        return el.offsetParent !== null;
      },
    );
    if (!items.length) return;
    const first = items[0];
    const last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  });

  globalThis.addEventListener(
    "resize",
    function () {
      if (active && !isMobile(active)) {
        active = null;
        root.classList.remove("nc-drawer-open");
      }
      pairs.forEach(sync);
    },
    { passive: true },
  );
})();
