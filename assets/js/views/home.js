/* Главный экран: огонёк/стрик, Быстрый старт, недельная цель + рулетка, Повторить ошибки, Кооператив 1v1 */
(function () {
  const { S, esc } = window.SignumState;
  const { icon } = window.SignumIcons;
  const WD = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];

  function render() {
    const u = S.user;
    const p = S.progress || {
      total_attempts: 0,
      accuracy: 0,
      open_mistakes: 0,
      today_answered: 0,
      daily_goal: 25,
    };
    const eng = S.engagement || {};
    const st = eng.streak || {
      current: 0,
      best: 0,
      flame_today: false,
      today_answered: p.today_answered || 0,
      daily_goal: p.daily_goal || 25,
      remaining_today: Math.max(0, (p.daily_goal || 25) - (p.today_answered || 0)),
      week_days: [],
    };
    const wk = eng.weekly || { answered: 0, goal: 400, percent: 0, can_spin: false, already_spun: false };

    const trialBanner = !u.has_full_access
      ? `<div class="trial-banner">
           <div>
             <strong>Пробный режим</strong>
             Открыты пробные блоки, чтобы познакомиться с форматом. Полный доступ открывается по пригласительной ссылке от преподавателя.
           </div>
         </div>`
      : "";

    const weekStripHtml = (st.week_days || []).length
      ? `<div class="week-strip">${st.week_days
          .map(
            (d) => `
            <div class="week-day ${d.lit ? "is-lit" : ""} ${d.is_today ? "is-today" : ""}">
              <span>${WD[d.weekday]}</span>
              <span class="week-day__dot">${d.lit ? icon("flame", "ico--sm ico--flame") : d.answered > 0 ? icon("dot", "ico--xs ico--accent") : icon("ring", "ico--xs ico--muted")}</span>
            </div>`
          )
          .join("")}</div>`
      : "";

    const flamePill = st.flame_today
      ? `<span class="pill pill--ok">${icon("flame", "ico--sm ico--flame")} Серия: ${st.current} дн.</span>`
      : `<span class="pill">${icon("flame", "ico--sm ico--muted")} Серия: ${st.current} дн.</span>`;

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

    const wheelBtnLabel = wk.can_spin
      ? `${icon("wheel")} Крутить колесо фортуны`
      : wk.already_spun
        ? `${icon("wheel")} Приз недели получен`
        : `${icon("wheel")} Колесо фортуны (${wk.answered}/${wk.goal})`;

    return `
      ${trialBanner}
      <div class="glass-card hero-card">
        <div class="hero-card__meta">
          <div class="admin-item__sub" style="font-weight:600">
            ${st.flame_today ? "Огонёк зажжён" : "Сегодня до огонька"}
          </div>
          ${flamePill}
        </div>
        <div class="hero-card__stat">${st.today_answered} <span>/ ${st.daily_goal}</span></div>
        ${weekStripHtml}
        <p class="hero-card__desc">
          ${st.flame_today ? "Отлично! Огонёк дня горит, серия продолжается." : `Решите ещё ${st.remaining_today} заданий, чтобы зажечь огонёк дня.`}
        </p>
        <button class="btn btn--primary btn--full jelly" type="button" data-start-mode="quick">
          Быстрый старт
        </button>
      </div>

      <div class="glass-card">
        <div class="admin-item__top">
          <div>
            <div class="admin-item__title">Цель недели</div>
            <div class="admin-item__sub">${wk.answered} из ${wk.goal} заданий</div>
          </div>
          <span class="pill ${wk.can_spin ? "pill--ok" : ""}">${wk.percent}%</span>
        </div>
        <div class="goal-bar"><div class="goal-bar__fill" style="width:${wk.percent}%"></div></div>
        <button class="btn ${wk.can_spin ? "btn--primary" : ""} btn--full jelly" type="button" data-open-wheel>
          ${wheelBtnLabel}
        </button>
      </div>

      ${mistakesBtn}

      <div class="glass-card">
        <div class="admin-item__top">
          <div>
            <div class="admin-item__title">Кооператив 1 на 1</div>
            <div class="admin-item__sub">10 одинаковых заданий на скорость с другом или онлайн-участником</div>
          </div>
        </div>
        <div style="margin-top:12px">
          <button class="btn btn--full jelly" type="button" data-open-coop>
            ${icon("bolt", "ico--accent")} Играть вместе
          </button>
        </div>
      </div>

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
          <div class="stat-tile__val">${st.best}</div>
          <div class="stat-tile__lbl">Лучш. серия</div>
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
