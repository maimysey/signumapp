/* Иммерсивная физика «желейных» кнопок с эффектом жидкого стекла.
   Два аккуратных профиля: мягкий для таббара/чипсов (не вылезает за границы)
   и упругий «желейный» для основных кнопок и карточек. */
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

  function isSoft(el) {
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
    const soft = isSoft(el);
    active = { el, rect, soft, startX: e.clientX, startY: e.clientY };
    setHighlight(el, rect, e.clientX, e.clientY);
    el.classList.add("is-jelly-active");
    el.style.transform = soft ? "scale(1.018)" : "scale(1.026)";
    haptic();
  }, { passive: true });

  document.addEventListener("pointermove", (e) => {
    if (!active) return;
    const { el, rect, soft, startX, startY } = active;
    const rawDx = e.clientX - startX;
    const rawDy = e.clientY - startY;

    // Если пользователь начал вертикальный скролл — мягко отпускаем «желе»
    if (Math.abs(rawDy) > 28 && Math.abs(rawDy) > Math.abs(rawDx) * 1.35) {
      release();
      return;
    }

    const maxX = soft ? 3 : 6;
    const maxY = soft ? 2 : 5;
    const damp = soft ? 0.12 : 0.18;
    const baseScale = soft ? 1.018 : 1.026;

    const tx = clamp(rawDx * damp, -maxX, maxX);
    const ty = clamp(rawDy * damp, -maxY, maxY);
    const sx = baseScale + Math.abs(tx) * (soft ? 0.0025 : 0.004) - Math.abs(ty) * 0.0015;
    const sy = baseScale + Math.abs(ty) * (soft ? 0.0025 : 0.004) - Math.abs(tx) * 0.0015;

    setHighlight(el, rect, e.clientX, e.clientY);
    el.style.transform =
      `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) scale(${sx.toFixed(4)}, ${sy.toFixed(4)})`;
  }, { passive: true });

  document.addEventListener("pointerup", release, { passive: true });
  document.addEventListener("pointercancel", release, { passive: true });
})();
