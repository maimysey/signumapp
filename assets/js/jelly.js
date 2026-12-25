/* Иммерсивная физика «желейных» кнопок с эффектом жидкого стекла.
   Мёртвая зона 6px защищает обычный тап от случайного сдвига на мобильных WebView,
   а при удержании и движении пальца кнопка упруго тянется с жидким бликом. */
(function () {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  let active = null;

  function haptic() {
    try {
      const h = window.Telegram && window.Telegram.WebApp && window.Telegram.WebApp.HapticFeedback;
      if (h && h.impactOccurred) h.impactOccurred("light");
    } catch (_) {}
  }

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function isCompact(el) {
    return el.classList.contains("tab") || el.classList.contains("admin-tab") || el.classList.contains("head-logo");
  }

  function setHighlight(el, rect, clientX, clientY) {
    const x = clamp(clientX - rect.left, 0, rect.width);
    const y = clamp(clientY - rect.top, 0, rect.height);
    el.style.setProperty("--jx", x.toFixed(1) + "px");
    el.style.setProperty("--jy", y.toFixed(1) + "px");
  }

  function release() {
    if (!active) return;
    const { el } = active;
    active = null;
    el.classList.remove("is-jelly-active");
    el.style.transform = "";
  }

  document.addEventListener("pointerdown", (e) => {
    const el = e.target.closest(".jelly");
    if (!el || el.disabled) return;
    const rect = el.getBoundingClientRect();
    const compact = isCompact(el);
    active = { el, rect, compact, startX: e.clientX, startY: e.clientY };
    setHighlight(el, rect, e.clientX, e.clientY);
    el.classList.add("is-jelly-active");
    el.style.transform = compact ? "scale(1.018)" : "scale(1.024)";
    haptic();
  }, { passive: true });

  document.addEventListener("pointermove", (e) => {
    if (!active) return;
    const { el, rect, compact, startX, startY } = active;
    const rawDx = e.clientX - startX;
    const rawDy = e.clientY - startY;

    // Вертикальный скролл — мягко отпускаем «желе»
    if (Math.abs(rawDy) > 26 && Math.abs(rawDy) > Math.abs(rawDx) * 1.35) {
      release();
      return;
    }

    setHighlight(el, rect, e.clientX, e.clientY);

    // Компактные вкладки (таббар, админ-табы) не смещаем, чтобы тап всегда был идеально точным
    if (compact) return;

    // Мёртвая зона 6px: обычный тап не сдвигает кнопку под пальцем
    if (Math.hypot(rawDx, rawDy) < 6) return;

    const tx = clamp(rawDx * 0.16, -6, 6);
    const ty = clamp(rawDy * 0.16, -5, 5);
    const sx = 1.024 + Math.abs(tx) * 0.0035 - Math.abs(ty) * 0.0015;
    const sy = 1.024 + Math.abs(ty) * 0.0035 - Math.abs(tx) * 0.0015;

    el.style.transform =
      `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) scale(${sx.toFixed(4)}, ${sy.toFixed(4)})`;
  }, { passive: true });

  document.addEventListener("pointerup", release, { passive: true });
  document.addEventListener("pointercancel", release, { passive: true });
})();
