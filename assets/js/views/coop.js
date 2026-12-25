/* Кооператив 1 на 1: онлайн-лобби, комнаты по коду и дуэль из 10 заданий на скорость */
(function () {
  const { S, esc, toast, openSheet, closeSheet } = window.SignumState;
  const api = window.SignumApi;

  let pollTimer = null;

  function stopPolling() {
    if (pollTimer) {
      clearInterval(pollTimer);
      pollTimer = null;
    }
  }

  function startPolling(onUpdate) {
    stopPolling();
    pollTimer = setInterval(async () => {
      if (!S.coop || !S.coop.match) {
        stopPolling();
        return;
      }
      try {
        const m = await api.request(`/api/v1/coop/${S.coop.match.id}`);
        const prevStatus = S.coop.match.status;
        S.coop.match = m;
        if (m.status === "finished") stopPolling();
        if (m.status !== prevStatus || m.status === "waiting" || m.status === "active" || m.status === "finished") {
          onUpdate();
        }
      } catch (_) {}
    }, 2000);
  }

  async function openLobby(onEnterMatch) {
    openSheet("Кооператив 1 на 1", `<div class="admin-item__sub">Загружаем онлайн-игроков…</div>`);
    try {
      const lobby = await api.request("/api/v1/coop/lobby");
      const invitesHtml = (lobby.invites || []).length
        ? `<div class="section-title" style="margin-top:4px">Вас приглашают</div>
           ${lobby.invites
             .map(
               (inv) => `
               <div class="admin-item" style="margin-bottom:8px">
                 <div class="admin-item__top">
                   <div class="admin-item__title">${esc(inv.host.first_name)} зовёт на 10 заданий</div>
                   <button class="btn btn--sm btn--primary jelly" type="button" data-coop-accept="${inv.match_id}">Принять</button>
                 </div>
               </div>`
             )
             .join("")}`
        : "";

      const onlineHtml = (lobby.online || []).length
        ? lobby.online
            .map(
              (u) => `
              <div class="progress-row">
                <div><span class="online-dot"></span><b>${esc(u.first_name)}</b> ${u.username ? `<span class="admin-item__sub">@${esc(u.username)}</span>` : ""}</div>
                <button class="btn btn--sm jelly" type="button" data-coop-invite="${u.telegram_id}">Позвать</button>
              </div>`
            )
            .join("")
        : `<div class="admin-item__sub">Сейчас рядом никого нет — создайте комнату и отправьте код другу.</div>`;

      openSheet(
        "Кооператив 1 на 1",
        `
          ${invitesHtml}
          <div class="glass-card" style="padding:14px">
            <div class="admin-item__title">Игра с другом по коду</div>
            <div class="admin-item__sub">Одинаковые 10 заданий на скорость и точность.</div>
            <div class="admin-actions" style="margin-top:12px">
              <button class="btn btn--primary btn--full jelly" type="button" id="coop-create-btn">Создать комнату</button>
            </div>
            <div class="row-inline" style="margin-top:10px">
              <input class="input" id="coop-code-input" placeholder="Код (например, A7K2)" maxlength="6" style="text-transform:uppercase">
              <button class="btn jelly" type="button" id="coop-join-btn">Войти</button>
            </div>
          </div>

          <div class="section-title">Онлайн сейчас</div>
          <div class="glass-card" style="padding:12px 14px">${onlineHtml}</div>
        `
      );

      document.getElementById("coop-create-btn")?.addEventListener("click", async () => {
        try {
          const m = await api.request("/api/v1/coop/create", { method: "POST", body: {} });
          closeSheet();
          enterMatch(m, onEnterMatch);
        } catch (err) { toast(err.message); }
      });

      document.getElementById("coop-join-btn")?.addEventListener("click", async () => {
        const code = (document.getElementById("coop-code-input")?.value || "").trim().toUpperCase();
        if (!code) return toast("Введите код комнаты");
        try {
          const m = await api.request("/api/v1/coop/join", { method: "POST", body: { code } });
          closeSheet();
          enterMatch(m, onEnterMatch);
        } catch (err) { toast(err.message); }
      });

      document.querySelectorAll("[data-coop-invite]").forEach((b) => {
        b.addEventListener("click", async () => {
          try {
            const m = await api.request("/api/v1/coop/create", {
              method: "POST",
              body: { invited_user_id: Number(b.dataset.coopInvite) },
            });
            closeSheet();
            enterMatch(m, onEnterMatch);
          } catch (err) { toast(err.message); }
        });
      });

      document.querySelectorAll("[data-coop-accept]").forEach((b) => {
        b.addEventListener("click", async () => {
          try {
            const m = await api.request("/api/v1/coop/join", {
              method: "POST",
              body: { match_id: Number(b.dataset.coopAccept) },
            });
            closeSheet();
            enterMatch(m, onEnterMatch);
          } catch (err) { toast(err.message); }
        });
      });
    } catch (err) {
      toast(err.message || "Не удалось открыть лобби");
      closeSheet();
    }
  }

  function enterMatch(match, onRender) {
    S.coop = {
      match,
      index: 0,
      pickedIndices: new Set(),
      textValue: "",
      answeredCurrent: null,
    };
    startPolling(onRender);
    onRender();
  }

  function leaveMatch(onRender) {
    stopPolling();
    S.coop = null;
    onRender();
  }

  function render() {
    const c = S.coop;
    const m = c.match;

    if (m.status === "waiting") {
      return `
        <div class="glass-card" style="text-align:center;padding:24px 18px">
          <div class="admin-item__sub">Комната создана · ждём второго участника</div>
          <div class="coop-code">${esc(m.code)}</div>
          <p class="admin-item__sub" style="margin-bottom:16px">
            Отправьте этот код другу — как только он войдёт, одновременно откроется серия из ${m.total} заданий.
          </p>
          <div class="row-inline">
            <button class="btn btn--primary btn--full jelly" type="button" data-copy-text="${esc(m.code)}">Скопировать код</button>
            <button class="btn jelly" type="button" data-coop-leave>Выйти</button>
          </div>
        </div>
      `;
    }

    const me = m.viewer_role === "host" ? m.host : m.guest;
    const opp = m.viewer_role === "host" ? m.guest : m.host;

    const versusBar = `
      <div class="coop-versus">
        <div class="coop-player">
          <div class="coop-player__name">Вы (${esc(me.first_name)})</div>
          <div class="coop-player__score">${me.progress}/${m.total} · верно: ${me.correct}${me.seconds ? ` · ${me.seconds}с` : ""}</div>
        </div>
        <div class="coop-player">
          <div class="coop-player__name">${esc(opp ? opp.first_name : "Соперник")}</div>
          <div class="coop-player__score">${opp ? `${opp.progress}/${m.total} · верно: ${opp.correct}${opp.seconds ? ` · ${opp.seconds}с` : ""}` : "—"}</div>
        </div>
      </div>
    `;

    // Экран завершения (свой или общий)
    if (c.index >= m.questions.length || me.finished) {
      const waitNote = !opp || !opp.finished
        ? `<p class="admin-item__sub" style="margin-bottom:16px">Ждём, пока ${esc(opp ? opp.first_name : "соперник")} завершит серию…</p>`
        : `<p class="admin-item__sub" style="margin-bottom:16px">Оба участника финишировали!</p>`;
      return `
        ${versusBar}
        <div class="glass-card" style="text-align:center;padding:24px 18px">
          <h1 class="display-h1">Серия завершена</h1>
          ${waitNote}
          <button class="btn btn--primary btn--full jelly" type="button" data-coop-leave>На главную</button>
        </div>
      `;
    }

    const q = m.questions[c.index];
    const ans = c.answeredCurrent;

    let bodyHtml = "";
    if (q.qtype === "text") {
      bodyHtml = `
        <div class="field" style="margin-top:12px">
          <label for="coop-text-input">Ваш ответ</label>
          <input class="input" id="coop-text-input" type="text" autocomplete="off"
                 placeholder="Введите букву, цифру или слово"
                 value="${esc(c.textValue || "")}" ${ans ? "disabled" : ""}>
        </div>
      `;
    } else {
      bodyHtml = `<div class="options">${q.options
        .map((opt, idx) => {
          const picked = c.pickedIndices.has(idx);
          let cls = "option jelly";
          if (!ans && picked) cls += " is-picked";
          if (ans) {
            const isRight = (ans.correct_indices || []).includes(idx);
            if (isRight) cls += " is-correct";
            else if (picked) cls += " is-wrong";
          }
          return `
            <button class="${cls}" type="button" data-coop-opt="${idx}" ${ans ? "disabled" : ""}>
              <span class="option__num">${idx + 1}</span>
              <span class="option__text">${esc(opt)}</span>
            </button>
          `;
        })
        .join("")}</div>`;
    }

    const feedbackHtml = ans
      ? `<div class="feedback ${ans.is_correct ? "feedback--ok" : "feedback--err"}">
           <div class="feedback__title">${ans.is_correct ? "Верно" : "Неверно"}</div>
           ${ans.explanation ? `<div>${esc(ans.explanation)}</div>` : ""}
         </div>`
      : "";

    const actionBtn = ans
      ? `<button class="btn btn--primary btn--full jelly" type="button" data-coop-next style="margin-top:12px">
           ${c.index + 1 < m.questions.length ? "Следующее" : "Финиш"}
         </button>`
      : `<button class="btn btn--primary btn--full jelly" type="button" data-coop-submit style="margin-top:12px">
           Ответить
         </button>`;

    return `
      ${versusBar}
      <div class="glass-card quiz-card">
        <div class="quiz-head">
          <div class="quiz-head__meta"><span>${esc(q.topic_title)}</span><span>${c.index + 1} / ${m.questions.length}</span></div>
          <button class="btn btn--sm btn--ghost jelly" type="button" data-coop-leave>Выйти</button>
        </div>
        <div class="quiz-prompt">${esc(q.prompt)}</div>
        ${bodyHtml}
        ${feedbackHtml}
        ${actionBtn}
      </div>
    `;
  }

  function bindInput() {
    const inp = document.getElementById("coop-text-input");
    if (inp && S.coop) {
      inp.addEventListener("input", () => { S.coop.textValue = inp.value; });
    }
  }

  async function submitAnswer(onRender) {
    const c = S.coop;
    if (!c || c.answeredCurrent) return;
    const q = c.match.questions[c.index];
    const payload = { question_id: q.id };
    if (q.qtype === "text") {
      const val = (c.textValue || "").trim();
      if (!val) return toast("Введите ответ");
      payload.text = val;
    } else {
      const arr = Array.from(c.pickedIndices);
      if (!arr.length) return toast("Выберите вариант");
      payload.indices = arr;
    }
    try {
      const res = await api.request(`/api/v1/coop/${c.match.id}/answer`, { method: "POST", body: payload });
      c.answeredCurrent = res.answer;
      c.match = res.match;
      onRender();
    } catch (err) {
      toast(err.message || "Ошибка отправки ответа");
    }
  }

  window.SignumCoopView = { openLobby, render, bindInput, submitAnswer, leaveMatch, stopPolling };
})();
