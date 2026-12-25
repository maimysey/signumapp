/* Главный контроллер Signum Mini App: initData-авторизация, роутинг вкладок и обработка событий */
(function () {
  const C = window.SIGNUM_CONFIG;
  const { S, esc, toast } = window.SignumState;
  const api = window.SignumApi;

  const headEl = document.getElementById("app-head");
  const viewEl = document.getElementById("app-view");
  const tabbarEl = document.getElementById("tabbar");
  const tabAdminEl = document.getElementById("tab-admin");

  function renderHeader() {
    const titles = {
      home: [C.appName, "Тренажёр по русскому языку"],
      topics: ["Темы", "Выберите блоки для тренировки"],
      profile: ["Профиль", "Личный прогресс и настройки"],
      admin: ["Админ-панель", "Управление Signum"],
    };
    const [t, sub] = S.quiz ? ["Тренировка", S.quiz.mode === "quick" ? "Быстрый старт" : S.quiz.mode === "mistakes" ? "Работа над ошибками" : "По темам"] : (titles[S.activeTab] || titles.home);

    headEl.innerHTML = `
      <div class="head-brand">
        <button class="head-logo jelly" type="button" data-toggle-theme title="Сменить тему">
          <img src="./assets/img/icon-192.png" alt="${esc(C.appName)}">
        </button>
        <div>
          <div class="head-title">${esc(t)}</div>
          <div class="head-sub">${esc(sub)}</div>
        </div>
      </div>
    `;
    headEl.hidden = false;
  }

  function renderTabbar() {
    tabbarEl.hidden = Boolean(S.quiz);
    tabAdminEl.hidden = !(S.user && S.user.is_admin);
    tabbarEl.querySelectorAll(".tab").forEach((b) => {
      b.classList.toggle("is-active", b.dataset.tab === S.activeTab);
    });
  }

  function render() {
    renderHeader();
    renderTabbar();

    if (S.quiz) {
      viewEl.innerHTML = window.SignumQuizView.render();
      window.SignumQuizView.bindForm(render);
      return;
    }

    if (S.activeTab === "home") viewEl.innerHTML = window.SignumHomeView.render();
    else if (S.activeTab === "topics") viewEl.innerHTML = window.SignumTopicsView.render();
    else if (S.activeTab === "profile") viewEl.innerHTML = window.SignumProfileView.render();
    else if (S.activeTab === "admin") {
      viewEl.innerHTML = window.SignumAdminView.render();
      window.SignumAdminView.bindControls(render);
    }
  }

  async function refreshUserData() {
    const [me, tp] = await Promise.all([
      api.request("/api/v1/me"),
      api.request("/api/v1/topics"),
    ]);
    S.user = me.user;
    S.progress = me.progress;
    S.topics = tp.topics || [];
  }

  async function startSession(mode, topicIds = []) {
    try {
      const res = await api.request("/api/v1/session/start", {
        method: "POST",
        body: { mode, topic_ids: topicIds, limit: 25 },
      });
      if (!res.questions || !res.questions.length) {
        toast(mode === "mistakes" ? "Открытых ошибок нет!" : "В выбранных темах пока нет заданий.");
        return;
      }
      S.quiz = {
        mode,
        questions: res.questions,
        index: 0,
        results: [],
        answeredCurrent: null,
        pickedIndices: new Set(),
        textValue: "",
      };
      render();
    } catch (err) {
      toast(err.message || "Не удалось запустить тренировку");
    }
  }

  function renderFatal(title, subtitle) {
    headEl.hidden = true;
    tabbarEl.hidden = true;
    viewEl.innerHTML = `
      <div class="splash">
        <img class="splash__icon" src="./assets/img/icon-192.png" alt="${esc(C.appName)}" width="72" height="72">
        <h1 class="display-h1">${esc(title)}</h1>
        <p class="splash__text" style="max-width:340px">${esc(subtitle)}</p>
      </div>
    `;
  }

  async function boot() {
    const tg = window.Telegram && window.Telegram.WebApp;
    if (tg) {
      tg.ready();
      tg.expand();
    }

    const initData = tg && tg.initData ? tg.initData : "";
    const startParam = tg && tg.initDataUnsafe && tg.initDataUnsafe.start_param ? tg.initDataUnsafe.start_param : "";
    const splashText = document.getElementById("splash-text");

    if (!initData) {
      renderFatal(
        "Откройте в Telegram",
        "Signum работает только внутри Telegram Mini App. Запустите приложение через кнопку в боте."
      );
      return;
    }

    try {
      const auth = await api.request("/api/v1/auth/webapp", {
        method: "POST",
        auth: false,
        body: { init_data: initData, start_param: startParam },
        onSlow: () => {
          if (splashText) splashText.textContent = "Пробуждаем сервер, пару секунд…";
        },
      });
      api.setToken(auth.token);
      if (auth.invite && auth.invite.message) toast(auth.invite.message, 3600);
      await refreshUserData();
      render();
    } catch (err) {
      if (err.code === "banned") {
        renderFatal("Доступ ограничен", err.message);
      } else {
        renderFatal("Не удалось войти", err.message || "Попробуйте переоткрыть приложение.");
      }
    }
  }

  document.addEventListener("click", async (e) => {
    const themeBtn = e.target.closest("[data-toggle-theme]");
    if (themeBtn) {
      window.SignumTheme.toggle(themeBtn);
      if (S.activeTab === "profile") render();
      return;
    }

    const tabBtn = e.target.closest(".tab[data-tab]");
    if (tabBtn) {
      S.activeTab = tabBtn.dataset.tab;
      if (S.activeTab === "admin") {
        try { await window.SignumAdminView.loadCurrentTab(); } catch (err) { toast(err.message); }
      }
      render();
      return;
    }

    const goTab = e.target.closest("[data-go-tab]");
    if (goTab) {
      S.activeTab = goTab.dataset.goTab;
      render();
      return;
    }

    const startMode = e.target.closest("[data-start-mode]");
    if (startMode) {
      await startSession(startMode.dataset.startMode);
      return;
    }

    if (e.target.closest("[data-start-topics]")) {
      const ids = S.allTopicsSelected ? [] : Array.from(S.selectedTopicIds);
      await startSession("topics", ids);
      return;
    }

    if (e.target.closest("[data-exit-quiz]")) {
      S.quiz = null;
      await refreshUserData();
      render();
      return;
    }

    if (S.quiz) {
      const handled = await window.SignumQuizView.handleEvent(e, render);
      if (handled) return;
    }

    if (S.activeTab === "topics") {
      if (window.SignumTopicsView.handleClick(e)) render();
      return;
    }

    if (S.activeTab === "admin") {
      try {
        await window.SignumAdminView.handleClick(e, render);
      } catch (err) {
        toast(err.message || "Ошибка админ-действия");
      }
    }
  });

  boot();
})();
