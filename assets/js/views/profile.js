/* Экран профиля: личный прогресс по темам, точность и переключатель светлой/тёмной темы */
(function () {
  const { S, esc } = window.SignumState;

  function roleLabel(role) {
    const map = {
      owner: "Владелец",
      teacher: "Преподаватель",
      student: "Полный доступ",
      trial: "Пробный режим",
    };
    return map[role] || role;
  }

  function render() {
    const u = S.user;
    const p = S.progress || { total_attempts: 0, accuracy: 0, open_mistakes: 0, topics: [] };
    const isDark = window.SignumTheme.current() === "dark";

    const solvedTopics = (p.topics || []).filter((t) => t.attempts > 0);
    const topicsHtml = solvedTopics.length
      ? solvedTopics
          .map(
            (t) => `
              <div class="progress-row">
                <div>
                  <div class="admin-item__title">${esc(t.title)}</div>
                  <div class="admin-item__sub">Решено ${t.unique_solved} из ${t.questions_count} · Попыток: ${t.attempts}</div>
                </div>
                <span class="pill ${t.accuracy >= 80 ? "pill--ok" : t.accuracy < 50 ? "pill--err" : ""}">
                  ${t.accuracy}%
                </span>
              </div>
            `
          )
          .join("")
      : `<div class="admin-item__sub">Пройдите первую тренировку, чтобы здесь появился прогресс по темам.</div>`;

    return `
      <div class="glass-card">
        <h1 class="display-h1">Привет, ${esc(u.first_name)}</h1>
        <div class="row-inline" style="margin-top:6px">
          <span class="pill">${esc(roleLabel(u.role))}</span>
          ${u.username ? `<span class="admin-item__sub">@${esc(u.username)}</span>` : ""}
        </div>
      </div>

      <div class="section-title">Оформление</div>
      <div class="glass-card">
        <div class="progress-row" style="padding:2px 0">
          <div>
            <div class="admin-item__title">Ночная тема</div>
            <div class="admin-item__sub">Также можно нажать на иконку S в шапке</div>
          </div>
          <button
            class="switch"
            type="button"
            role="switch"
            aria-checked="${isDark ? "true" : "false"}"
            data-toggle-theme
          ></button>
        </div>
      </div>

      <div class="section-title">Прогресс по темам</div>
      <div class="glass-card">${topicsHtml}</div>
    `;
  }

  window.SignumProfileView = { render };
})();
