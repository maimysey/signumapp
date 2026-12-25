/* Иммерсивная физика «желейных» кнопок с эффектом жидкого стекла.
   При нажатии элемент слегка увеличивается под пальцем, блик следует за точкой касания,
   а при движении пальца кнопка упруго тянется и мягко пружинит назад при отпускании. */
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
    active = { el, rect, startX: e.clientX, startY: e.clientY };
    setHighlight(el, rect, e.clientX, e.clientY);
    el.classList.add("is-jelly-active");
    el.style.transform = "scale(1.032)";
    haptic();
  }, { passive: true });

  document.addEventListener("pointermove", (e) => {
    if (!active) return;
    const { el, rect, startX, startY } = active;
    const rawDx = e.clientX - startX;
    const rawDy = e.clientY - startY;

    // Если пользователь начал активный вертикальный скролл — мягко отпускаем «желе»
    if (Math.abs(rawDy) > 34 && Math.abs(rawDy) > Math.abs(rawDx) * 1.4) {
      release();
      return;
    }

    // Демпфированное растяжение (эффект упругого желе)
    const tx = clamp(rawDx * 0.22, -10, 10);
    const ty = clamp(rawDy * 0.22, -8, 8);
    const sx = 1.032 + Math.abs(tx) * 0.0045 - Math.abs(ty) * 0.002;
    const sy = 1.032 + Math.abs(ty) * 0.0045 - Math.abs(tx) * 0.002;

    setHighlight(el, rect, e.clientX, e.clientY);
    el.style.transform =
      `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) scale(${sx.toFixed(4)}, ${sy.toFixed(4)})`;
  }, { passive: true });

  document.addEventListener("pointerup", release, { passive: true });
  document.addEventListener("pointercancel", release, { passive: true });
})();
