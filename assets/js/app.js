/* Главный контроллер Signum Mini App: initData-авторизация, роутинг, календарь, рулетка, кооператив */
(function () {
  const C = window.SIGNUM_CONFIG;
  const { S, esc, toast, openSheet, closeSheet } = window.SignumState;
  const api = window.SignumApi;

  const headEl = document.getElementById("app-head");
  const viewEl = document.getElementById("app-view");
  const tabbarEl = document.getElementById("tabbar");
  const tabAdminEl = document.getElementById("tab-admin");

  let calYear = new Date().getFullYear();
  let calMonth = new Date().getMonth() + 1;

  function renderHeader() {
    const titles = {
      home: [C.appName, "Тренажёр по русскому языку"],
      topics: ["Темы", "Выберите блоки для тренировки"],
      profile: ["Профиль", "Календарь, ачивки и настройки"],
      admin: ["Админ-панель", "Управление Signum"],
    };
    let pair = titles[S.activeTab] || titles.home;
    if (S.coop) {
      pair = ["Кооператив 1 на 1", `Комната ${S.coop.match.code}`];
    } else if (S.quiz) {
      pair = [
        "Тренировка",
        S.quiz.mode === "quick" ? "Быстрый старт" : S.quiz.mode === "mistakes" ? "Работа над ошибками" : "По темам",
      ];
    }

    headEl.innerHTML = `
      <div class="head-brand">
        <button class="head-logo jelly" type="button" data-toggle-theme title="Сменить тему">
          <img src="./assets/img/icon-192.png" alt="${esc(C.appName)}">
        </button>
        <div>
          <div class="head-title">${esc(pair[0])}</div>
          <div class="head-sub">${esc(pair[1])}</div>
        </div>
      </div>
    `;
    headEl.hidden = false;
  }

  function renderTabbar() {
    tabbarEl.hidden = Boolean(S.quiz || S.coop);
    tabAdminEl.hidden = !(S.user && S.user.is_admin);
    tabbarEl.querySelectorAll(".tab").forEach((b) => {
      b.classList.toggle("is-active", b.dataset.tab === S.activeTab);
    });
  }

  function render() {
    renderHeader();
    renderTabbar();

    if (S.coop) {
      viewEl.innerHTML = window.SignumCoopView.render();
      window.SignumCoopView.bindInput();
      return;
    }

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

  async function loadCalendar(y, m) {
    calYear = y;
    calMonth = m;
    S.calendar = await api.request(`/api/v1/calendar?year=${y}&month=${m}`);
  }

  async function refreshUserData() {
    const [me, tp] = await Promise.all([
      api.request("/api/v1/me"),
      api.request("/api/v1/topics"),
    ]);
    S.user = me.user;
    S.progress = me.progress;
    S.engagement = me.engagement;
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

  async function patchSettings(patch) {
    try {
      const updated = await api.request("/api/v1/me/settings", { method: "PATCH", body: patch });
      Object.assign(S.user, updated);
      render();
    } catch (err) {
      toast(err.message || "Не удалось сохранить настройку");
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
      } else if (S.activeTab === "profile") {
        try { await loadCalendar(calYear, calMonth); } catch (_) {}
      }
      render();
      return;
    }

    const goTab = e.target.closest("[data-go-tab]");
    if (goTab) {
      S.activeTab = goTab.dataset.goTab;
      if (S.activeTab === "profile") {
        try { await loadCalendar(calYear, calMonth); } catch (_) {}
      }
      render();
      return;
    }

    const startMode = e.target.closest("[data-start-mode]");
    if (startMode) {
      await startSession(startMode.dataset.startMode);
      return;
    }

    // Колесо фортуны
    if (e.target.closest("[data-open-wheel]")) {
      window.SignumWheelView.openWheel(async () => {
        await refreshUserData();
        render();
      });
      return;
    }

    // Кооператив 1 на 1
    if (e.target.closest("[data-open-coop]")) {
      window.SignumCoopView.openLobby(render);
      return;
    }
    if (e.target.closest("[data-coop-leave]")) {
      window.SignumCoopView.leaveMatch(async () => {
        await refreshUserData();
        render();
      });
      return;
    }
    const coopOpt = e.target.closest("[data-coop-opt]");
    if (coopOpt && S.coop && !S.coop.answeredCurrent) {
      const idx = Number(coopOpt.dataset.coopOpt);
      const q = S.coop.match.questions[S.coop.index];
      if (q.qtype === "single") {
        S.coop.pickedIndices = new Set([idx]);
      } else {
        if (S.coop.pickedIndices.has(idx)) S.coop.pickedIndices.delete(idx);
        else S.coop.pickedIndices.add(idx);
      }
      render();
      return;
    }
    if (e.target.closest("[data-coop-submit]")) {
      await window.SignumCoopView.submitAnswer(render);
      return;
    }
    if (e.target.closest("[data-coop-next]")) {
      S.coop.index += 1;
      S.coop.answeredCurrent = null;
      S.coop.pickedIndices = new Set();
      S.coop.textValue = "";
      render();
      return;
    }

    // Календарь
    const calNav = e.target.closest("[data-cal-nav]");
    if (calNav) {
      const delta = Number(calNav.dataset.calNav);
      let m = calMonth + delta;
      let y = calYear;
      if (m < 1) { m = 12; y -= 1; }
      if (m > 12) { m = 1; y += 1; }
      await loadCalendar(y, m);
      render();
      return;
    }
    const calDay = e.target.closest("[data-cal-day]");
    if (calDay) {
      const ans = Number(calDay.dataset.calAns || 0);
      const cor = Number(calDay.dataset.calCor || 0);
      toast(`${calDay.dataset.calDay}: решено ${ans}, верно ${cor}`, 2400);
      return;
    }

    // Настройки профиля и награды
    if (e.target.closest("[data-toggle-notify]")) {
      await patchSettings({ notifications_enabled: !S.user.notifications_enabled });
      return;
    }
    const nHour = e.target.closest("[data-notify-hour]");
    if (nHour) {
      await patchSettings({ notify_hour: Number(nHour.dataset.notifyHour) });
      return;
    }
    if (e.target.closest("[data-toggle-coop-vis]")) {
      await patchSettings({ coop_visible: !S.user.coop_visible });
      return;
    }
    const eqFrame = e.target.closest("[data-equip-frame]");
    if (eqFrame) {
      await patchSettings({ equipped_frame: eqFrame.dataset.equipFrame || null });
      return;
    }
    const eqHat = e.target.closest("[data-equip-hat]");
    if (eqHat) {
      await patchSettings({ equipped_hat: eqHat.dataset.equipHat || null });
      return;
    }
    const useTicket = e.target.closest("[data-use-ticket]");
    if (useTicket) {
      const rid = Number(useTicket.dataset.useTicket);
      openSheet(
        "Личный вопрос преподавателю",
        `
          <div class="field">
            <label for="ticket-q-text">Ваш вопрос по русскому языку</label>
            <textarea class="textarea" id="ticket-q-text" placeholder="Спросите о любом правиле, задании или исключении…"></textarea>
          </div>
          <button class="btn btn--primary btn--full jelly" type="button" id="ticket-send-btn">Отправить преподавателю</button>
        `
      );
      document.getElementById("ticket-send-btn")?.addEventListener("click", async () => {
        const text = (document.getElementById("ticket-q-text")?.value || "").trim();
        if (text.length < 5) return toast("Напишите вопрос подробнее");
        try {
          await api.request("/api/v1/rewards/use-ticket", { method: "POST", body: { reward_id: rid, text } });
          closeSheet();
          toast("Вопрос отправлен преподавателю!");
          await refreshUserData();
          render();
        } catch (err) { toast(err.message); }
      });
      return;
    }

    // Темы
    if (e.target.closest("[data-toggle-all-topics]")) {
      const unlocked = S.topics.filter((t) => !t.locked && t.questions_count > 0);
      if (S.selectedTopicIds.size === unlocked.length) S.selectedTopicIds.clear();
      else unlocked.forEach((t) => S.selectedTopicIds.add(t.id));
      render();
      return;
    }

    const topicCard = e.target.closest("[data-topic-id]");
    if (topicCard) {
      const tid = Number(topicCard.dataset.topicId);
      const t = S.topics.find((x) => x.id === tid);
      if (t && t.locked) {
        toast("Эта тема доступна после активации пригласительной ссылки.");
        return;
      }
      if (S.selectedTopicIds.has(tid)) S.selectedTopicIds.delete(tid);
      else S.selectedTopicIds.add(tid);
      render();
      return;
    }

    if (e.target.closest("[data-start-selected-topics]")) {
      const ids = Array.from(S.selectedTopicIds);
      await startSession("topics", ids);
      return;
    }

    // Выход из тренировки
    if (e.target.closest("[data-exit-quiz]")) {
      S.quiz = null;
      try { await refreshUserData(); } catch (_) {}
      render();
      return;
    }

    // Квиз
    if (S.quiz && (await window.SignumQuizView.handleEvent(e, render))) return;

    // Админка
    if (S.activeTab === "admin") {
      try {
        if (await window.SignumAdminView.handleClick(e, render)) return;
      } catch (err) {
        toast(err.message || "Ошибка админ-панели");
        return;
      }
    }

    // Копирование текста (код кооператива и т.д.)
    const copyEl = e.target.closest("[data-copy-text]");
    if (copyEl) {
      try {
        await navigator.clipboard.writeText(copyEl.dataset.copyText);
        toast("Скопировано");
      } catch (_) {
        toast(copyEl.dataset.copyText);
      }
    }
  });

  boot();
})();
