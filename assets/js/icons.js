/* Единая система линейных SVG-иконок Signum (24x24, stroke-width 1.75, стиль таббара) */
(function () {
  const PATHS = {
    flame:
      '<path d="M12 2.8c.4 3.4-2.5 5.2-2.5 8.1a3.2 3.2 0 0 0 6.4 0c0-1.6-.7-2.8-1.5-3.9 2.6 1.5 4.4 4.3 4.4 7.3a6.8 6.8 0 0 1-13.6 0c0-4.2 3.1-7.4 6.8-11.5Z"/>',
    wheel:
      '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2.2"/><path d="M12 3v6.8M12 14.2V21M4.2 7.5l5.9 3.4M13.9 13.1l5.9 3.4M19.8 7.5l-5.9 3.4M10.1 13.1l-5.9 3.4"/>',
    bolt:
      '<path d="M13.2 2.5 4.8 13.2h6.4L10.3 21.5l8.9-11h-6.4l.4-8Z"/>',
    flag:
      '<path d="M5 21V4.5"/><path d="M5 5h11.5l-2.3 4.2 2.3 4.3H5"/>',
    lock:
      '<rect x="4.5" y="10.5" width="15" height="10" rx="2.5"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/>',
    check:
      '<path d="M5 12.5 9.8 17.3 19.2 7.5"/>',
    x:
      '<path d="M6.5 6.5 17.5 17.5M17.5 6.5 6.5 17.5"/>',
    target:
      '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1.2" fill="currentColor" stroke="none"/>',
    rocket:
      '<path d="M14.5 9.5 9.5 14.5"/><path d="M15.8 3.5c2.2-.2 4.3.3 4.7.7.4.4.9 2.5.7 4.7-.3 3-2.2 5.9-5.4 8.5l-3.7-3.7c2.6-3.2 5.5-5.1 8.5-5.4"/><path d="M12.1 13.7 8.4 10l-3.2.8L4 14l4.2 1.8L10 20l3.2-1.2.8-3.2"/>',
    sparkle:
      '<path d="M12 3.2 13.9 9l5.9 1.9-5.9 1.9L12 18.8l-1.9-6-5.9-1.9L10.1 9 12 3.2Z"/>',
    crown:
      '<path d="M3.5 17.5 5 8l4.5 3.8L12 6.2l2.5 5.6L19 8l1.5 9.5H3.5Z"/><path d="M4.5 20.5h15"/>',
    snowflake:
      '<path d="M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9"/><path d="m9.5 5.2 2.5 2 2.5-2M9.5 18.8l2.5-2 2.5 2"/>',
    ticket:
      '<path d="M3.5 8.5a2 2 0 0 1 2-2h13a2 2 0 0 1 2 2v2a1.8 1.8 0 0 0 0 3.6v1.4a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2v-1.4a1.8 1.8 0 0 0 0-3.6v-2Z"/><path d="M9.5 6.8v10.4" stroke-dasharray="2 2"/>',
    chevronLeft:
      '<path d="m14.8 6-6 6 6 6"/>',
    chevronRight:
      '<path d="m9.2 6 6 6-6 6"/>',
    dot:
      '<circle cx="12" cy="12" r="3" fill="currentColor" stroke="none"/>',
    ring:
      '<circle cx="12" cy="12" r="4"/>',
  };

  const EMOJI_MAP = {
    "🎯": "target",
    "🔥": "flame",
    "🚀": "rocket",
    "✨": "sparkle",
    "⚡": "bolt",
    "👑": "crown",
    "🎅": "snowflake",
    "🎟": "ticket",
    "🚩": "flag",
    "🔒": "lock",
  };

  function icon(name, cls = "") {
    const key = PATHS[name] ? name : (EMOJI_MAP[name] || "sparkle");
    const body = PATHS[key];
    return `<svg class="ico ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
  }

  window.SignumIcons = { icon };
})();
