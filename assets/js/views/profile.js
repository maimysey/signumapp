/* Экран профиля: аватар с рамкой/шапкой, календарь месяца, ачивки, награды, уведомления, прогресс по темам */
(function () {
  const { S, esc } = window.SignumState;
  const { icon } = window.SignumIcons;
  const MONTHS = [
    "Январь", "Февраль", "Март", "Апрель", "Май", "Июнь",
    "Июль", "Август", "Сентябрь", "Октябрь", "Ноябрь", "Декабрь",
  ];
  const HAT_ICON = { hat_winter: "snowflake", hat_crown: "crown" };

  function roleLabel(role) {
    const map = {
      owner: "Владелец",
      teacher: "Преподаватель",
      student: "Полный доступ",
      trial: "Пробный режим",
    };
    return map[role] || role;
  }

  function renderCalendar() {
    const cal = S.calendar;
    if (!cal) {
      return `<div class="admin-item__sub">Загружаем календарь…</div>`;
    }
    const empties = Array.from({ length: cal.first_weekday }, () => `<div class="cal-cell is-empty"></div>`).join("");
    const daysHtml = (cal.days || [])
      .map((d) => {
        const cls = [
          "cal-cell",
          d.lit ? "is-lit" : d.answered > 0 ? "is-some" : "",
          d.is_today ? "is-today" : "",
        ].join(" ");
        return `
          <button class="${cls}" type="button" data-cal-day="${esc(d.date)}" data-cal-ans="${d.answered}" data-cal-cor="${d.correct}">
            <span>${d.day}</span>
            ${d.answered > 0 ? `<span class="cal-cell__sub">${d.lit ? icon("flame", "ico--xs ico--flame") : d.answered}</span>` : ""}
          </button>`;
      })
      .join("");

    return `
      <div class="cal-head">
        <button class="btn btn--sm jelly" type="button" data-cal-nav="-1" aria-label="Предыдущий месяц">${icon("chevronLeft", "ico--sm")}</button>
        <div class="cal-month">${MONTHS[cal.month - 1]} ${cal.year}</div>
        <button class="btn btn--sm jelly" type="button" data-cal-nav="1" aria-label="Следующий месяц">${icon("chevronRight", "ico--sm")}</button>
      </div>
      <div class="admin-item__sub" style="text-align:center;margin-bottom:10px">
        Дней с огоньком: <b>${cal.flames_count}</b> · Решено за месяц: <b>${cal.month_total}</b>
      </div>
      <div class="cal-grid">
        <div class="cal-wd">Пн</div><div class="cal-wd">Вт</div><div class="cal-wd">Ср</div>
        <div class="cal-wd">Чт</div><div class="cal-wd">Пт</div><div class="cal-wd">Сб</div><div class="cal-wd">Вс</div>
        ${empties}${daysHtml}
      </div>
    `;
  }

  function renderRewards(u, rewards) {
    if (!rewards || !rewards.length) {
      return `<div class="admin-item__sub">Выполните недельную цель (400 заданий), чтобы прокрутить Колесо фортуны и открыть рамки, шапки или купон на личный вопрос.</div>`;
    }
    const seen = new Set();
    const items = [];
    for (const r of rewards) {
      if (r.type !== "ticket") {
        if (seen.has(r.code)) continue;
        seen.add(r.code);
      }
      if (r.type === "frame") {
        const active = u.equipped_frame === r.code;
        items.push(`
          <div class="progress-row">
            <div><div class="admin-item__title">${esc(r.title)}</div><div class="admin-item__sub">Рамка аватара</div></div>
            <button class="btn btn--sm ${active ? "btn--primary" : ""} jelly" type="button" data-equip-frame="${active ? "" : esc(r.code)}">
              ${active ? "Снять" : "Надеть"}
            </button>
          </div>
        `);
      } else if (r.type === "hat") {
        const active = u.equipped_hat === r.code;
        items.push(`
          <div class="progress-row">
            <div><div class="admin-item__title">${esc(r.title)}</div><div class="admin-item__sub">Украшение аватара</div></div>
            <button class="btn btn--sm ${active ? "btn--primary" : ""} jelly" type="button" data-equip-hat="${active ? "" : esc(r.code)}">
              ${active ? "Снять" : "Надеть"}
            </button>
          </div>
        `);
      } else if (r.type === "ticket" && !r.is_used) {
        items.push(`
          <div class="progress-row">
            <div><div class="admin-item__title">${icon("ticket", "ico--sm ico--accent")} ${esc(r.title)}</div><div class="admin-item__sub">Можно задать любой вопрос по русскому</div></div>
            <button class="btn btn--sm btn--primary jelly" type="button" data-use-ticket="${r.id}">Задать</button>
          </div>
        `);
      }
    }
    return items.length ? items.join("") : `<div class="admin-item__sub">Все купоны использованы.</div>`;
  }

  function render() {
    const u = S.user;
    const p = S.progress || { total_attempts: 0, accuracy: 0, open_mistakes: 0, topics: [] };
    const eng = S.engagement || { achievements: [], rewards: [] };
    const isDark = window.SignumTheme.current() === "dark";
    const initial = (u.first_name || "S").trim().charAt(0).toUpperCase();
    const hat = u.equipped_hat ? `<span class="avatar-hat">${icon(HAT_ICON[u.equipped_hat] || "sparkle", "ico--sm")}</span>` : "";

    const achHtml = (eng.achievements || []).length
      ? `<div class="badge-grid">${eng.achievements
          .map(
            (a) => `
            <div class="badge-card">
              <div class="badge-card__icon">${icon(a.icon, "ico--lg")}</div>
              <div>
                <div class="badge-card__title">${esc(a.title)}</div>
                <div class="badge-card__desc">${esc(a.description)} · ${esc(a.month_key)}</div>
              </div>
            </div>`
          )
          .join("")}</div>`
      : `<div class="admin-item__sub">Решайте задания в течение месяца — здесь появятся ачивки «За точность», «Несгораемый огонёк», «Марафонец» и другие.</div>`;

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
        <div class="profile-head">
          <div class="avatar-wrap">
            <div class="avatar-circle ${esc(u.equipped_frame || "")}">${esc(initial)}</div>
            ${hat}
          </div>
          <div>
            <h1 class="display-h1" style="margin-bottom:4px">Привет, ${esc(u.first_name)}</h1>
            <div class="row-inline">
              <span class="pill">${esc(roleLabel(u.role))}</span>
              ${u.username ? `<span class="admin-item__sub">@${esc(u.username)}</span>` : ""}
            </div>
          </div>
        </div>
      </div>

      <div class="section-title">Календарь занятий</div>
      <div class="glass-card">${renderCalendar()}</div>

      <div class="section-title">Достижения месяца</div>
      <div class="glass-card">${achHtml}</div>

      <div class="section-title">Награды рулетки</div>
      <div class="glass-card">${renderRewards(u, eng.rewards)}</div>

      <div class="section-title">Настройки и уведомления</div>
      <div class="glass-card">
        <div class="progress-row" style="padding-top:2px">
          <div>
            <div class="admin-item__title">Ночная тема</div>
            <div class="admin-item__sub">Также можно нажать на иконку S в шапке</div>
          </div>
          <button class="switch" type="button" role="switch" aria-checked="${isDark ? "true" : "false"}" data-toggle-theme></button>
        </div>
        <div class="progress-row">
          <div>
            <div class="admin-item__title">Напоминать об огоньке</div>
            <div class="admin-item__sub">Пуш в Telegram, если вечером огонёк ещё не зажжён</div>
          </div>
          <button class="switch" type="button" role="switch" aria-checked="${u.notifications_enabled ? "true" : "false"}" data-toggle-notify></button>
        </div>
        ${
          u.notifications_enabled
            ? `<div class="progress-row">
                 <div class="admin-item__sub">Время напоминания (Минск)</div>
                 <div class="row-inline">
                   ${[18, 20, 21]
                     .map(
                       (h) =>
                         `<button class="btn btn--sm ${u.notify_hour === h ? "btn--primary" : ""} jelly" type="button" data-notify-hour="${h}">${h}:00</button>`
                     )
                     .join("")}
                 </div>
               </div>`
            : ""
        }
        <div class="progress-row" style="padding-bottom:2px">
          <div>
            <div class="admin-item__title">Видимость в кооперативе</div>
            <div class="admin-item__sub">Другие ученики увидят, что вы онлайн</div>
          </div>
          <button class="switch" type="button" role="switch" aria-checked="${u.coop_visible ? "true" : "false"}" data-toggle-coop-vis></button>
        </div>
      </div>

      <div class="section-title">Прогресс по темам</div>
      <div class="glass-card">${topicsHtml}</div>
    `;
  }

  window.SignumProfileView = { render };
})();
