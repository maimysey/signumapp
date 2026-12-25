/* Переключение светлой и тёмной темы с круговым переходом View Transitions API */
(function () {
  const KEY = "signum.theme";
  const root = document.documentElement;

  function current() {
    return root.dataset.theme === "light" ? "light" : "dark";
  }

  function syncTelegram(theme) {
    const tg = window.Telegram && window.Telegram.WebApp;
    if (!tg) return;
    const bg = theme === "dark" ? "#060d1c" : "#f3f7fe";
    try {
      if (tg.setHeaderColor) tg.setHeaderColor(bg);
      if (tg.setBackgroundColor) tg.setBackgroundColor(bg);
    } catch (_) {}
  }

  function apply(theme) {
    root.dataset.theme = theme;
    try { localStorage.setItem(KEY, theme); } catch (_) {}
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = theme === "dark" ? "#060d1c" : "#f3f7fe";
    syncTelegram(theme);
    document.dispatchEvent(new CustomEvent("signum:theme", { detail: theme }));
  }

  function toggle(fromEl) {
    const next = current() === "dark" ? "light" : "dark";
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!document.startViewTransition || reduce || !fromEl) {
      apply(next);
      return;
    }
    const r = fromEl.getBoundingClientRect();
    const x = r.left + r.width / 2;
    const y = r.top + r.height / 2;
    const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    root.style.setProperty("--vt-x", x + "px");
    root.style.setProperty("--vt-y", y + "px");
    root.style.setProperty("--vt-r", radius + "px");

    try {
      document.startViewTransition(() => apply(next));
    } catch (_) {
      apply(next);
    }
  }

  apply(current());
  window.SignumTheme = { current, apply, toggle };
})();
