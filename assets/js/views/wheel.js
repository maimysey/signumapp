/* Интерактивное Колесо фортуны (недельная рулетка наград) */
(function () {
  const { S, esc, toast, openSheet, closeSheet } = window.SignumState;
  const api = window.SignumApi;

  function openWheel(onAfterSpin) {
    const eng = S.engagement || {};
    const prizes = eng.prizes_catalog || [];
    const weekly = eng.weekly || { answered: 0, goal: 400, can_spin: false, already_spun: false };

    const labelsHtml = prizes
      .map((p, idx) => {
        const deg = idx * 60 + 30 - 90;
        return `<div class="wheel-label" style="transform: rotate(${deg}deg) translate(28px, -8px)">${esc(p.short)}</div>`;
      })
      .join("");

    let statusText = "";
    if (weekly.already_spun) {
      statusText = `На этой неделе вы уже получили приз: <b>${esc(weekly.last_prize || "")}</b>.`;
    } else if (!weekly.can_spin) {
      statusText = `Решите ещё <b>${Math.max(0, weekly.goal - weekly.answered)}</b> заданий до конца недели, чтобы открыть колесо.`;
    } else {
      statusText = "Недельная цель выполнена! Нажмите, чтобы испытать удачу.";
    }

    openSheet(
      "Колесо фортуны",
      `
        <div class="wheel-stage">
          <div class="wheel-pointer"></div>
          <div class="wheel-disc" id="wheel-disc">${labelsHtml}</div>
          <div class="wheel-hub">S</div>
        </div>
        <p class="admin-item__sub" id="wheel-status" style="text-align:center;margin-bottom:14px">${statusText}</p>
        <button class="btn btn--primary btn--full jelly" type="button" id="wheel-spin-btn" ${weekly.can_spin ? "" : "disabled"}>
          ${weekly.can_spin ? "Крутить колесо" : weekly.already_spun ? "Уже прокручено на этой неделе" : "Цель недели ещё не выполнена"}
        </button>
      `
    );

    const btn = document.getElementById("wheel-spin-btn");
    const disc = document.getElementById("wheel-disc");
    const statusEl = document.getElementById("wheel-status");
    if (!btn || !disc) return;

    btn.addEventListener("click", async () => {
      btn.disabled = true;
      btn.textContent = "Крутится…";
      try {
        const res = await api.request("/api/v1/wheel/spin", { method: "POST" });
        const idx = Number(res.prize_index || 0);
        // Сектор idx занимает [idx*60, (idx+1)*60]; чтобы его центр оказался вверху под указателем (0 deg):
        const targetMod = (360 - (idx * 60 + 30)) % 360;
        const totalDeg = 360 * 5 + targetMod;
        disc.style.transform = `rotate(${totalDeg}deg)`;

        setTimeout(async () => {
          const title = res.prize && res.prize.title ? res.prize.title : "Приз получен";
          if (statusEl) {
            statusEl.innerHTML = `Вы выиграли: <b>${esc(title)}</b>! Награда сохранена в вашем профиле.`;
          }
          btn.textContent = "Отлично!";
          btn.disabled = false;
          btn.onclick = () => closeSheet();
          toast(`Приз: ${title}`, 3500);
          if (onAfterSpin) await onAfterSpin();
        }, 4300);
      } catch (err) {
        toast(err.message || "Не удалось прокрутить колесо");
        btn.disabled = false;
        btn.textContent = "Крутить колесо";
      }
    });
  }

  window.SignumWheelView = { openWheel };
})();
