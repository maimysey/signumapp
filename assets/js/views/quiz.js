/* Экран решения заданий: single, multi, text + мгновенная проверка + пояснение + жалоба на вопрос */
(function () {
  const { S, esc, toast, openSheet, closeSheet } = window.SignumState;
  const { icon } = window.SignumIcons;
  const api = window.SignumApi;

  function render() {
    const qz = S.quiz;
    if (!qz || !qz.questions.length) {
      return `
        <div class="glass-card">
          <div class="admin-item__title">Нет доступных заданий</div>
          <div class="admin-item__sub">Попробуйте выбрать другие темы.</div>
          <div style="margin-top:12px">
            <button class="btn btn--full jelly" type="button" data-exit-quiz>Назад</button>
          </div>
        </div>
      `;
    }

    // Итоги сессии
    if (qz.index >= qz.questions.length) {
      const total = qz.results.length;
      const okCount = qz.results.filter(Boolean).length;
      const pct = total ? Math.round((okCount / total) * 100) : 0;
      return `
        <div class="glass-card hero-card" style="text-align:center">
          <h1 class="display-h1">Серия завершена</h1>
          <div class="hero-card__stat" style="margin:12px 0">${okCount} <span>из ${total}</span></div>
          <p class="hero-card__desc">Точность в этой серии: <b>${pct}%</b>. Все ошибки сохранены для повторения.</p>
          <div style="display:flex;flex-direction:column;gap:10px;margin-top:16px">
            <button class="btn btn--primary btn--full jelly" type="button" data-start-mode="${esc(qz.mode)}">
              Ещё серию
            </button>
            <button class="btn btn--full jelly" type="button" data-exit-quiz>
              На главную
            </button>
          </div>
        </div>
      `;
    }

    const q = qz.questions[qz.index];
    const total = qz.questions.length;
    const checked = qz.answeredCurrent;

    // Сегментированный прогресс-бар (до 20 сегментов)
    const segCount = Math.min(total, 20);
    let segs = "";
    for (let i = 0; i < segCount; i++) {
      const mappedIdx = Math.floor((i / segCount) * total);
      let cls = "";
      if (mappedIdx < qz.results.length) {
        cls = qz.results[mappedIdx] ? "is-ok" : "is-err";
      } else if (mappedIdx === qz.index) {
        cls = "is-done";
      }
      segs += `<span class="quiz-progress__seg ${cls}"></span>`;
    }

    let answerUi = "";
    if (q.qtype === "single" || q.qtype === "multi") {
      const picked = qz.pickedIndices || new Set();
      answerUi = `<div class="quiz-options">` +
        q.options
          .map((opt, idx) => {
            let cls = "";
            if (checked) {
              const isRight = (checked.correct_indices || []).includes(idx);
              const wasPicked = picked.has(idx);
              if (isRight) cls = "is-correct";
              else if (wasPicked) cls = "is-wrong";
            } else if (picked.has(idx)) {
              cls = "is-picked";
            }
            const badge = checked
              ? (checked.correct_indices || []).includes(idx)
                ? icon("check", "ico--xs")
                : picked.has(idx)
                  ? icon("x", "ico--xs")
                  : String(idx + 1)
              : String(idx + 1);
            return `
              <button
                class="opt-btn jelly ${cls}"
                type="button"
                data-pick-opt="${idx}"
                ${checked ? "disabled" : ""}
              >
                <span class="opt-btn__num">${badge}</span>
                <span>${esc(opt)}</span>
              </button>
            `;
          })
          .join("") +
        `</div>`;

      if (q.qtype === "multi" && !checked) {
        answerUi += `
          <div style="margin-top:12px">
            <button
              class="btn btn--primary btn--full jelly"
              type="button"
              data-submit-multi
              ${picked.size ? "" : "disabled"}
            >
              Проверить ответ
            </button>
          </div>`;
      }
    } else {
      // Ручной ввод (буква, цифра, слово или словосочетание)
      answerUi = `
        <form id="quiz-text-form" autocomplete="off">
          <div class="field">
            <label for="quiz-text-input">Введите ответ (буква, цифра или слово)</label>
            <input
              id="quiz-text-input"
              class="input"
              type="text"
              placeholder="Ваш ответ…"
              value="${esc(qz.textValue || "")}"
              ${checked ? "disabled" : ""}
            >
          </div>
          ${!checked ? `<button class="btn btn--primary btn--full jelly" type="submit">Проверить</button>` : ""}
        </form>
      `;
    }

    let feedbackHtml = "";
    if (checked) {
      let rightLabel = "";
      if (!checked.is_correct) {
        if (q.qtype === "text") {
          rightLabel = `<div style="margin-top:6px"><b>Правильный ответ:</b> ${esc((checked.correct_texts || []).join(" / "))}</div>`;
        } else {
          const rightTexts = (checked.correct_indices || []).map((i) => `${i + 1}) ${q.options[i] || ""}`);
          rightLabel = `<div style="margin-top:6px"><b>Правильный ответ:</b> ${esc(rightTexts.join("; "))}</div>`;
        }
      }
      const expl = checked.explanation
        ? `<div style="margin-top:6px;white-space:pre-wrap">${esc(checked.explanation)}</div>`
        : "";
      feedbackHtml = `
        <div class="feedback-box ${checked.is_correct ? "feedback-box--ok" : "feedback-box--err"}">
          <div class="feedback-box__title">${checked.is_correct ? "Ответ верный" : "Ответ неверный"}</div>
          ${expl}
          ${rightLabel}
        </div>
        <div style="margin-top:14px">
          <button class="btn btn--primary btn--full jelly" type="button" data-next-question>
            ${qz.index + 1 < total ? "Следующее задание" : "Завершить серию"}
          </button>
        </div>
      `;
    }

    const typeHint =
      q.qtype === "multi"
        ? "Несколько вариантов"
        : q.qtype === "text"
          ? "Ввод ответа"
          : "Один вариант";

    return `
      <div class="quiz-top">
        <button class="btn btn--sm btn--ghost jelly" type="button" data-exit-quiz>← Выйти</button>
        <span class="pill">${qz.index + 1} / ${total} · ${typeHint}</span>
        <button class="btn btn--sm btn--ghost jelly" type="button" data-report-question="${q.id}" title="Сообщить об ошибке">
          ${icon("flag", "ico--sm")}
        </button>
      </div>

      <div class="quiz-progress">${segs}</div>

      <div class="glass-card quiz-prompt-card">
        <div class="quiz-prompt__topic">${esc(q.topic_title)}</div>
        <div class="quiz-prompt__text">${esc(q.prompt)}</div>
      </div>

      ${answerUi}
      ${feedbackHtml}
    `;
  }

  async function submitCurrent(payload, rerender) {
    const qz = S.quiz;
    const q = qz.questions[qz.index];
    try {
      const res = await api.request("/api/v1/session/answer", {
        method: "POST",
        body: { question_id: q.id, mode: qz.mode, ...payload },
      });
      qz.answeredCurrent = res;
      qz.results.push(Boolean(res.is_correct));
      rerender();
    } catch (e) {
      toast(e.message || "Не удалось проверить ответ");
    }
  }

  function openReportSheet(qid) {
    openSheet(
      "Сообщить об ошибке",
      `
        <form id="report-form">
          <div class="field">
            <label for="report-reason">Что не так с заданием #${qid}?</label>
            <textarea id="report-reason" class="textarea" placeholder="Опечатка, спорный ответ или неточность в пояснении…"></textarea>
          </div>
          <button class="btn btn--primary btn--full jelly" type="submit">Отправить преподавателю</button>
        </form>
      `
    );
    const form = document.getElementById("report-form");
    if (form) {
      form.addEventListener("submit", async (ev) => {
        ev.preventDefault();
        const reason = document.getElementById("report-reason").value.trim();
        if (reason.length < 3) {
          toast("Напишите хотя бы пару слов.");
          return;
        }
        try {
          await api.request("/api/v1/reports", {
            method: "POST",
            body: { question_id: qid, reason },
          });
          closeSheet();
          toast("Спасибо! Жалоба отправлена преподавателю.");
        } catch (err) {
          toast(err.message || "Ошибка отправки");
        }
      });
    }
  }

  async function handleEvent(e, rerender) {
    const qz = S.quiz;
    if (!qz) return false;
    const q = qz.questions[qz.index];

    const pick = e.target.closest("[data-pick-opt]");
    if (pick && q && !qz.answeredCurrent) {
      const idx = Number(pick.dataset.pickOpt);
      if (!qz.pickedIndices) qz.pickedIndices = new Set();
      if (q.qtype === "single") {
        qz.pickedIndices = new Set([idx]);
        await submitCurrent({ indices: [idx] }, rerender);
      } else {
        if (qz.pickedIndices.has(idx)) qz.pickedIndices.delete(idx);
        else qz.pickedIndices.add(idx);
        rerender();
      }
      return true;
    }

    if (e.target.closest("[data-submit-multi]") && q && !qz.answeredCurrent) {
      const arr = Array.from(qz.pickedIndices || []);
      if (!arr.length) return true;
      await submitCurrent({ indices: arr }, rerender);
      return true;
    }

    if (e.target.closest("[data-next-question]")) {
      qz.index += 1;
      qz.answeredCurrent = null;
      qz.pickedIndices = new Set();
      qz.textValue = "";
      rerender();
      return true;
    }

    const repBtn = e.target.closest("[data-report-question]");
    if (repBtn) {
      openReportSheet(Number(repBtn.dataset.reportQuestion));
      return true;
    }

    return false;
  }

  function bindForm(rerender) {
    const form = document.getElementById("quiz-text-form");
    if (!form) return;
    form.addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const inp = document.getElementById("quiz-text-input");
      const val = (inp ? inp.value : "").trim();
      if (!val) {
        toast("Введите ответ.");
        return;
      }
      S.quiz.textValue = val;
      await submitCurrent({ text: val }, rerender);
    });
  }

  window.SignumQuizView = { render, handleEvent, bindForm };
})();
