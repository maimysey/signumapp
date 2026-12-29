/* Выбор тем для тренировки: плитки 2 в ряд, мультивыбор, «Все темы» и замки пробного режима */
(function () {
  const { S, esc, toast } = window.SignumState;
  const { icon } = window.SignumIcons;

  function render() {
    const topics = S.topics || [];
    const unlocked = topics.filter((t) => !t.locked && t.questions_count > 0);
    const hasSelection = S.allTopicsSelected || S.selectedTopicIds.size > 0;

    if (!topics.length) {
      return `
        <div class="glass-card">
          <div class="admin-item__title">Темы пока не добавлены</div>
          <div class="admin-item__sub">Преподаватель скоро загрузит задания.</div>
        </div>
      `;
    }

    const tilesHtml = topics
      .map((t) => {
        const isSel = !t.locked && !S.allTopicsSelected && S.selectedTopicIds.has(t.id);
        const lockBadge = t.locked
          ? `<span class="pill pill--warn">Доступ</span>`
          : t.is_trial
            ? `<span class="pill pill--ok">Пробник</span>`
            : t.accuracy != null
              ? `<span class="pill">${t.accuracy}%</span>`
              : "";

        return `
          <button
            class="topic-tile jelly ${isSel ? "is-selected" : ""} ${t.locked ? "is-locked" : ""}"
            type="button"
            data-toggle-topic="${t.id}"
            data-locked="${t.locked ? "1" : "0"}"
          >
            <div class="topic-tile__top">
              <span class="check-dot" aria-hidden="true">${t.locked ? icon("lock", "ico--xs") : icon("check", "ico--xs")}</span>
              ${lockBadge}
            </div>
            <div>
              <div class="topic-tile__title">${esc(t.title)}</div>
              <div class="topic-tile__meta">${t.unique_solved} из ${t.questions_count} заданий</div>
            </div>
          </button>
        `;
      })
      .join("");

    return `
      <h1 class="display-h1">Тренировка</h1>
      <p class="hero-card__desc" style="margin-bottom:14px">
        Выберите одну, несколько или все доступные темы сразу.
      </p>

      <button
        class="topics-all jelly ${S.allTopicsSelected ? "is-selected" : ""}"
        type="button"
        data-toggle-all-topics
      >
        <span class="check-dot" aria-hidden="true">${icon("check", "ico--xs")}</span>
        <div>
          <div class="topic-tile__title">Все доступные темы</div>
          <div class="topic-tile__meta">Тренировать всё подряд (${unlocked.length} тем)</div>
        </div>
      </button>

      <div class="topics-grid">${tilesHtml}</div>

      <div class="sticky-cta">
        <button
          class="btn btn--primary btn--full jelly"
          type="button"
          data-start-topics
          ${hasSelection && unlocked.length ? "" : "disabled"}
        >
          Начать тренировку
        </button>
      </div>
    `;
  }

  function handleClick(e) {
    const allBtn = e.target.closest("[data-toggle-all-topics]");
    if (allBtn) {
      S.allTopicsSelected = !S.allTopicsSelected;
      if (S.allTopicsSelected) S.selectedTopicIds.clear();
      return true;
    }

    const tile = e.target.closest("[data-toggle-topic]");
    if (tile) {
      if (tile.dataset.locked === "1") {
        toast("Эта тема откроется после активации пригласительной ссылки от преподавателя.");
        return false;
      }
      const id = Number(tile.dataset.toggleTopic);
      S.allTopicsSelected = false;
      if (S.selectedTopicIds.has(id)) S.selectedTopicIds.delete(id);
      else S.selectedTopicIds.add(id);
      return true;
    }
    return false;
  }

  window.SignumTopicsView = { render, handleClick };
})();
