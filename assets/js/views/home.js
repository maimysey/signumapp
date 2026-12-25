/* Главный экран: Быстрый старт, Повторить ошибки, сводка прогресса, плашка пробного режима */
(function () {
  const { S, esc } = window.SignumState;

  function render() {
    const u = S.user;
    const p = S.progress || {
      total_attempts: 0,
      accuracy: 0,
      open_mistakes: 0,
      today_answered: 0,
      daily_goal: 25,
    };

    const trialBanner = !u.has_full_access
      ? `<div class="trial-banner">
           <div>
             <strong>Пробный режим</strong>
             Открыты пробные блоки, чтобы познакомиться с форматом. Полный доступ открывается по пригласительной ссылке от преподавателя.
           </div>
         </div>`
      : "";

    const mistakesBtn =
      p.open_mistakes > 0
        ? `<div class="glass-card">
             <div class="admin-item__top">
               <div>
                 <div class="admin-item__title">Работа над ошибками</div>
                 <div class="admin-item__sub">Сохранено вопросов с ошибками: <b>${p.open_mistakes}</b></div>
               </div>
               <span class="pill pill--err">${p.open_mistakes}</span>
             </div>
             <div style="margin-top:12px">
               <button class="btn btn--full jelly" type="button" data-start-mode="mistakes">
                 Повторить ошибки
               </button>
             </div>
           </div>`
        : `<div class="glass-card">
             <div class="admin-item__title">Ошибок нет</div>
             <div class="admin-item__sub">Все сложные вопросы закрыты — так держать.</div>
           </div>`;

    return `
      ${trialBanner}
      <div class="glass-card hero-card">
        <div class="hero-card__meta">
          <div class="admin-item__sub" style="text-transform:uppercase;letter-spacing:.06em;font-weight:600">
            Сегодня решено
          </div>
          <span class="pill">${p.accuracy}% точность</span>
        </div>
        <div class="hero-card__stat">${p.today_answered} <span>/ ${p.daily_goal}</span></div>
        <p class="hero-card__desc">
          «Быстрый старт» собирает умную подборку: сначала ваши ошибки, затем нетронутые темы.
        </p>
        <button class="btn btn--primary btn--full jelly" type="button" data-start-mode="quick">
          Быстрый старт
        </button>
      </div>

      ${mistakesBtn}

      <div class="stat-grid">
        <div class="stat-tile">
          <div class="stat-tile__val">${p.total_attempts}</div>
          <div class="stat-tile__lbl">Ответов</div>
        </div>
        <div class="stat-tile">
          <div class="stat-tile__val">${p.accuracy}%</div>
          <div class="stat-tile__lbl">Точность</div>
        </div>
        <div class="stat-tile">
          <div class="stat-tile__val">${p.open_mistakes}</div>
          <div class="stat-tile__lbl">К повтору</div>
        </div>
      </div>

      <div style="margin-top:14px">
        <button class="btn btn--full jelly" type="button" data-go-tab="topics">
          Выбрать темы для тренировки
        </button>
      </div>
    `;
  }

  window.SignumHomeView = { render };
})();
