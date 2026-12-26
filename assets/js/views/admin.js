/* Встроенная админ-панель Mini App: Обзор, Темы, Вопросы + Импорт, Ученики, Жалобы, Доступ, Логи */
(function () {
  const { S, esc, toast, openSheet, closeSheet } = window.SignumState;
  const { icon } = window.SignumIcons;
  const api = window.SignumApi;

  const cache = {
    overview: null,
    topics: [],
    questions: [],
    qTopicFilter: "",
    students: [],
    reports: [],
    invites: null,
    logs: [],
  };

  const TABS = [
    ["overview", "Обзор"],
    ["topics", "Темы"],
    ["questions", "Вопросы"],
    ["import", "Импорт"],
    ["students", "Ученики"],
    ["reports", "Жалобы"],
    ["access", "Инвайты"],
    ["logs", "Логи"],
  ];

  async function loadCurrentTab() {
    const tab = S.adminTab || "overview";
    if (tab === "overview") {
      cache.overview = await api.request("/api/v1/admin/overview");
    } else if (tab === "topics") {
      const r = await api.request("/api/v1/admin/topics");
      cache.topics = r.topics || [];
    } else if (tab === "questions") {
      if (!cache.topics.length) {
        const tr = await api.request("/api/v1/admin/topics");
        cache.topics = tr.topics || [];
      }
      const qs = cache.qTopicFilter ? `?topic_id=${cache.qTopicFilter}` : "";
      const r = await api.request("/api/v1/admin/questions" + qs);
      cache.questions = r.questions || [];
    } else if (tab === "students") {
      const r = await api.request("/api/v1/admin/students");
      cache.students = r.students || [];
    } else if (tab === "reports") {
      const r = await api.request("/api/v1/admin/reports?status=open");
      cache.reports = r.reports || [];
    } else if (tab === "access") {
      cache.invites = await api.request("/api/v1/admin/invites");
    } else if (tab === "logs") {
      const r = await api.request("/api/v1/admin/logs?limit=80");
      cache.logs = r.logs || [];
    }
  }

  function renderTabs() {
    return `<div class="admin-tabs">${TABS.map(
      ([id, label]) =>
        `<button class="admin-tab jelly ${S.adminTab === id ? "is-active" : ""}" type="button" data-admin-tab="${id}">${label}</button>`
    ).join("")}</div>`;
  }

  function renderBody() {
    const tab = S.adminTab || "overview";

    if (tab === "overview") {
      const o = cache.overview || {};
      return `
        <div class="stat-grid">
          <button class="stat-tile stat-tile--btn jelly" type="button" data-admin-tab="students"><div class="stat-tile__val">${o.users_total || 0}</div><div class="stat-tile__lbl">Учеников</div></button>
          <button class="stat-tile stat-tile--btn jelly" type="button" data-admin-tab="topics"><div class="stat-tile__val">${o.topics_total || 0}</div><div class="stat-tile__lbl">Тем</div></button>
          <button class="stat-tile stat-tile--btn jelly" type="button" data-admin-tab="questions"><div class="stat-tile__val">${o.questions_total || 0}</div><div class="stat-tile__lbl">Заданий</div></button>
        </div>
        <div class="stat-grid">
          <button class="stat-tile stat-tile--btn jelly" type="button" data-admin-tab="access"><div class="stat-tile__val">${o.students_full || 0}</div><div class="stat-tile__lbl">Полный доступ</div></button>
          <button class="stat-tile stat-tile--btn jelly" type="button" data-admin-tab="logs"><div class="stat-tile__val">${o.answers_total || 0}</div><div class="stat-tile__lbl">Ответов</div></button>
          <button class="stat-tile stat-tile--btn jelly" type="button" data-admin-tab="reports"><div class="stat-tile__val">${o.open_reports || 0}</div><div class="stat-tile__lbl">Жалоб</div></button>
        </div>
        <div class="glass-card" style="margin-top:12px">
          <div class="admin-actions" style="margin-top:0">
            <button class="btn btn--sm btn--primary jelly" type="button" data-admin-tab="import">Импорт файла</button>
            <button class="btn btn--sm jelly" type="button" data-admin-tab="access">Инвайт-ссылки</button>
            <button class="btn btn--sm jelly" type="button" data-admin-tab="logs">Логи и выгрузка</button>
          </div>
        </div>
      `;
    }

    if (tab === "topics") {
      const list = cache.topics
        .map(
          (t) => `
          <div class="admin-item">
            <div class="admin-item__top">
              <div>
                <div class="admin-item__title">${esc(t.title)}</div>
                <div class="admin-item__sub">Заданий: ${t.questions_count} · Порядок: ${t.sort_order}</div>
              </div>
              ${t.is_trial ? `<span class="pill pill--ok">Пробник</span>` : ""}
            </div>
            <div class="admin-actions">
              <button class="btn btn--sm jelly" type="button" data-adm-toggle-trial="${t.id}" data-val="${t.is_trial ? "0" : "1"}">
                ${t.is_trial ? "Убрать из пробника" : "Сделать пробником"}
              </button>
              <button class="btn btn--sm btn--danger jelly" type="button" data-adm-del-topic="${t.id}">Удалить</button>
            </div>
          </div>`
        )
        .join("");

      return `
        <button class="btn btn--primary btn--full jelly" type="button" data-adm-new-topic style="margin-bottom:12px">
          + Новая тема
        </button>
        <div class="admin-list">${list || '<div class="admin-item__sub">Тем пока нет.</div>'}</div>
      `;
    }

    if (tab === "questions") {
      const opts = `<option value="">Все темы</option>` +
        cache.topics.map((t) => `<option value="${t.id}" ${String(t.id) === String(cache.qTopicFilter) ? "selected" : ""}>${esc(t.title)}</option>`).join("");

      const list = cache.questions
        .map(
          (q) => `
          <div class="admin-item">
            <div class="admin-item__top">
              <div class="admin-item__title">#${q.id} · ${esc(q.prompt.slice(0, 120))}</div>
              <span class="pill">${esc(q.qtype)}</span>
            </div>
            <div class="admin-item__sub">${q.explanation ? "Пояснение: " + esc(q.explanation.slice(0, 90)) : "Без пояснения"}</div>
            <div class="admin-actions">
              <button class="btn btn--sm jelly" type="button" data-adm-edit-q="${q.id}">Изменить</button>
              <button class="btn btn--sm btn--danger jelly" type="button" data-adm-del-q="${q.id}">Удалить</button>
            </div>
          </div>`
        )
        .join("");

      return `
        <div class="row-inline" style="margin-bottom:12px">
          <select class="select" id="adm-q-filter">${opts}</select>
          <button class="btn btn--primary btn--sm jelly" type="button" data-adm-new-q style="flex-shrink:0">+ Вопрос</button>
        </div>
        <div class="admin-list">${list || '<div class="admin-item__sub">Вопросов пока нет.</div>'}</div>
      `;
    }

    if (tab === "import") {
      return `
        <div class="glass-card">
          <div class="admin-item__title">Массовый импорт заданий</div>
          <div class="admin-item__sub" style="margin-bottom:12px">
            Поддерживаются форматы <b>.xlsx</b> (Excel), <b>.csv</b> и <b>.json</b>. Недостающие темы создаются автоматически.
          </div>
          <div class="dropzone">
            <div>Выберите файл с заданиями</div>
            <input type="file" id="adm-import-file" accept=".xlsx,.csv,.json">
          </div>
          <div class="row-inline">
            <button class="btn btn--sm jelly" type="button" data-adm-run-import="1" style="flex:1">Проверить</button>
            <button class="btn btn--primary btn--sm jelly" type="button" data-adm-run-import="0" style="flex:1">Импортировать</button>
          </div>
          <div id="adm-import-result" style="margin-top:12px"></div>
        </div>

        <div class="section-title">Скачать шаблон</div>
        <div class="glass-card">
          <div class="admin-actions" style="margin-top:0">
            <button class="btn btn--sm jelly" type="button" data-adm-tpl="xlsx">Excel (.xlsx)</button>
            <button class="btn btn--sm jelly" type="button" data-adm-tpl="csv">CSV (.csv)</button>
            <button class="btn btn--sm jelly" type="button" data-adm-tpl="json">JSON (.json)</button>
          </div>
        </div>
      `;
    }

    if (tab === "students") {
      const list = cache.students
        .map(
          (st) => `
          <div class="admin-item">
            <div class="admin-item__top">
              <div>
                <div class="admin-item__title">${esc(st.first_name)} ${st.username ? "(@" + esc(st.username) + ")" : ""}</div>
                <div class="admin-item__sub">ID ${st.telegram_id} · Ответов: ${st.attempts} · Точность: ${st.accuracy}%</div>
              </div>
              <span class="pill ${st.is_banned ? "pill--err" : ""}">${st.is_banned ? "Бан" : esc(st.role)}</span>
            </div>
            <div class="admin-actions">
              <button class="btn btn--sm jelly" type="button" data-adm-student="${st.telegram_id}">Прогресс</button>
              ${st.role === "trial" ? `<button class="btn btn--sm jelly" type="button" data-adm-role="${st.telegram_id}" data-to="student">Открыть доступ</button>` : ""}
              ${
                st.is_banned
                  ? `<button class="btn btn--sm jelly" type="button" data-adm-unban="${st.telegram_id}">Разбанить</button>`
                  : st.role !== "owner"
                    ? `<button class="btn btn--sm btn--danger jelly" type="button" data-adm-ban="${st.telegram_id}">Забанить</button>`
                    : ""
              }
            </div>
          </div>`
        )
        .join("");
      return `<div class="admin-list">${list || '<div class="admin-item__sub">Учеников пока нет.</div>'}</div>`;
    }

    if (tab === "reports") {
      const list = cache.reports
        .map(
          (r) => `
          <div class="admin-item">
            <div class="admin-item__top">
              <div class="admin-item__title">Жалоба #${r.id} · Вопрос #${r.question.id}</div>
              <span class="pill pill--warn">${esc(r.topic_title)}</span>
            </div>
            <div class="admin-item__sub" style="margin-top:6px">${esc(r.question.prompt)}</div>
            <div class="code-box">${esc(r.reason)}</div>
            <div class="admin-actions">
              <button class="btn btn--sm jelly" type="button" data-adm-edit-q-obj='${esc(JSON.stringify(r.question))}'>Редактировать вопрос</button>
              <button class="btn btn--sm btn--primary jelly" type="button" data-adm-rep="${r.id}" data-st="fixed">Исправлено</button>
              <button class="btn btn--sm btn--danger jelly" type="button" data-adm-rep="${r.id}" data-st="rejected">Отклонить</button>
            </div>
          </div>`
        )
        .join("");
      return `<div class="admin-list">${list || '<div class="glass-card"><div class="admin-item__sub">Открытых жалоб нет.</div></div>'}</div>`;
    }

    if (tab === "access") {
      const data = cache.invites || { invites: [], botinvite_url: "" };
      const botInviteBlock = data.botinvite_url
        ? `<div class="glass-card" style="margin-bottom:12px">
             <div class="admin-item__title">Нативное приглашение (Bot API 10.5)</div>
             <div class="admin-item__sub">Для владельца бота: позволяет выбрать до 10 контактов сразу в Telegram.</div>
             <div class="code-box">${esc(data.botinvite_url)}</div>
           </div>`
        : "";

      const list = (data.invites || [])
        .map(
          (inv) => `
          <div class="admin-item">
            <div class="admin-item__top">
              <div class="admin-item__title">#${inv.id} · ${inv.note ? esc(inv.note) : "Инвайт"}</div>
              <span class="pill ${inv.is_active ? "pill--ok" : "pill--err"}">${inv.used_count}/${inv.max_uses || "∞"}</span>
            </div>
            <div class="code-box">${esc(inv.url)}</div>
            <div class="admin-actions">
              <button class="btn btn--sm jelly" type="button" data-copy-text="${esc(inv.url)}">Копировать</button>
              ${inv.is_active ? `<button class="btn btn--sm btn--danger jelly" type="button" data-adm-revoke="${inv.id}">Отозвать</button>` : ""}
            </div>
          </div>`
        )
        .join("");

      return `
        ${botInviteBlock}
        <button class="btn btn--primary btn--full jelly" type="button" data-adm-new-invite style="margin-bottom:12px">
          + Создать инвайт-ссылку
        </button>
        <div class="admin-list">${list || '<div class="admin-item__sub">Ссылок пока нет.</div>'}</div>
      `;
    }

    if (tab === "logs") {
      const list = cache.logs
        .map(
          (l) => `
          <div class="log-row">
            <div><span class="log-row__act">${esc(l.action)}</span> · actor ${l.actor_id || "—"}</div>
            <div class="admin-item__sub">${esc(l.created_at || "")} · ${esc(JSON.stringify(l.details || {}))}</div>
          </div>`
        )
        .join("");
      return `
        <div class="admin-actions" style="margin:0 0 12px">
          <button class="btn btn--sm btn--primary jelly" type="button" data-adm-log-dl="csv">Скачать CSV</button>
          <button class="btn btn--sm jelly" type="button" data-adm-log-dl="json">JSON</button>
          <button class="btn btn--sm jelly" type="button" data-adm-log-dl="sys">bot.log</button>
        </div>
        <div class="admin-list">${list || '<div class="admin-item__sub">Логов пока нет.</div>'}</div>
      `;
    }
    return "";
  }

  function render() {
    return `<h1 class="display-h1">Админ-панель</h1>${renderTabs()}${renderBody()}`;
  }

  function openQuestionForm(existing, rerender) {
    const q = existing || {
      topic_id: cache.topics[0] ? cache.topics[0].id : "",
      qtype: "single",
      prompt: "",
      options: ["", "", "", ""],
      correct_indices: [0],
      correct_texts: [],
      explanation: "",
    };
    const topicOpts = cache.topics
      .map((t) => `<option value="${t.id}" ${t.id === q.topic_id ? "selected" : ""}>${esc(t.title)}</option>`)
      .join("");
    const corr1Based = (q.correct_indices || []).map((i) => i + 1).join(",");

    openSheet(
      existing ? `Редактировать #${q.id}` : "Новое задание",
      `
      <form id="adm-q-form">
        <div class="field"><label>Тема</label><select class="select" name="topic_id">${topicOpts}</select></div>
        <div class="field">
          <label>Тип задания</label>
          <select class="select" name="qtype">
            <option value="single" ${q.qtype === "single" ? "selected" : ""}>Один вариант (single)</option>
            <option value="multi" ${q.qtype === "multi" ? "selected" : ""}>Несколько вариантов (multi)</option>
            <option value="text" ${q.qtype === "text" ? "selected" : ""}>Ручной ввод (text)</option>
          </select>
        </div>
        <div class="field"><label>Текст вопроса</label><textarea class="textarea" name="prompt">${esc(q.prompt)}</textarea></div>
        <div class="field">
          <label>Варианты (каждый с новой строки; для text оставьте пустым)</label>
          <textarea class="textarea" name="options">${esc((q.options || []).join("\n"))}</textarea>
        </div>
        <div class="field">
          <label>Правильный ответ (для single/multi: номера 1,3; для text: слово | синоним)</label>
          <input class="input" name="correct" value="${esc(q.qtype === "text" ? (q.correct_texts || []).join(" | ") : corr1Based)}">
        </div>
        <div class="field"><label>Пояснение</label><textarea class="textarea" name="explanation">${esc(q.explanation || "")}</textarea></div>
        <button class="btn btn--primary btn--full jelly" type="submit">Сохранить</button>
      </form>
      `
    );

    document.getElementById("adm-q-form").addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const fd = new FormData(ev.target);
      const qtype = fd.get("qtype");
      const options = String(fd.get("options") || "").split("\n").map((s) => s.trim()).filter(Boolean);
      const rawCorr = String(fd.get("correct") || "").trim();
      const payload = {
        topic_id: Number(fd.get("topic_id")),
        qtype,
        prompt: String(fd.get("prompt") || "").trim(),
        explanation: String(fd.get("explanation") || "").trim(),
      };
      if (qtype === "text") {
        payload.correct_texts = rawCorr.split("|").map((s) => s.trim()).filter(Boolean);
      } else {
        payload.options = options;
        payload.correct_indices = rawCorr
          .split(/[,\s;]+/)
          .map((x) => Number(x) - 1)
          .filter((n) => Number.isInteger(n) && n >= 0);
      }

      try {
        if (existing) {
          await api.request(`/api/v1/admin/questions/${q.id}`, { method: "PATCH", body: payload });
        } else {
          await api.request("/api/v1/admin/questions", { method: "POST", body: payload });
        }
        closeSheet();
        toast("Задание сохранено");
        await loadCurrentTab();
        rerender();
      } catch (err) {
        toast(err.message || "Ошибка сохранения");
      }
    });
  }

  async function handleClick(e, rerender) {
    const tabBtn = e.target.closest("[data-admin-tab]");
    if (tabBtn) {
      S.adminTab = tabBtn.dataset.adminTab;
      await loadCurrentTab();
      rerender();
      return true;
    }

    if (e.target.closest("[data-adm-new-topic]")) {
      openSheet(
        "Новая тема",
        `<form id="adm-t-form">
           <div class="field"><label>Название темы</label><input class="input" name="title" required></div>
           <div class="field"><label>Порядок (число)</label><input class="input" type="number" name="sort_order" value="100"></div>
           <div class="field"><label><input type="checkbox" name="is_trial"> Сделать пробным блоком</label></div>
           <button class="btn btn--primary btn--full jelly" type="submit">Создать</button>
         </form>`
      );
      document.getElementById("adm-t-form").addEventListener("submit", async (ev) => {
        ev.preventDefault();
        const fd = new FormData(ev.target);
        try {
          await api.request("/api/v1/admin/topics", {
            method: "POST",
            body: { title: fd.get("title"), sort_order: Number(fd.get("sort_order") || 100), is_trial: !!fd.get("is_trial") },
          });
          closeSheet();
          toast("Тема создана");
          await loadCurrentTab();
          rerender();
        } catch (err) { toast(err.message); }
      });
      return true;
    }

    const trialBtn = e.target.closest("[data-adm-toggle-trial]");
    if (trialBtn) {
      await api.request(`/api/v1/admin/topics/${trialBtn.dataset.admToggleTrial}`, {
        method: "PATCH",
        body: { is_trial: trialBtn.dataset.val === "1" },
      });
      await loadCurrentTab();
      rerender();
      return true;
    }

    const delTopic = e.target.closest("[data-adm-del-topic]");
    if (delTopic) {
      if (!confirm("Удалить тему вместе со всеми её заданиями?")) return true;
      await api.request(`/api/v1/admin/topics/${delTopic.dataset.admDelTopic}`, { method: "DELETE" });
      toast("Тема удалена");
      await loadCurrentTab();
      rerender();
      return true;
    }

    if (e.target.closest("[data-adm-new-q]")) {
      if (!cache.topics.length) { toast("Сначала создайте хотя бы одну тему"); return true; }
      openQuestionForm(null, rerender);
      return true;
    }

    const editQ = e.target.closest("[data-adm-edit-q]");
    if (editQ) {
      const q = cache.questions.find((x) => x.id === Number(editQ.dataset.admEditQ));
      if (q) openQuestionForm(q, rerender);
      return true;
    }

    const editQObj = e.target.closest("[data-adm-edit-q-obj]");
    if (editQObj) {
      if (!cache.topics.length) {
        const tr = await api.request("/api/v1/admin/topics");
        cache.topics = tr.topics || [];
      }
      openQuestionForm(JSON.parse(editQObj.dataset.admEditQObj), rerender);
      return true;
    }

    const delQ = e.target.closest("[data-adm-del-q]");
    if (delQ) {
      await api.request(`/api/v1/admin/questions/${delQ.dataset.admDelQ}`, { method: "DELETE" });
      toast("Вопрос удалён");
      await loadCurrentTab();
      rerender();
      return true;
    }

    const impBtn = e.target.closest("[data-adm-run-import]");
    if (impBtn) {
      const inp = document.getElementById("adm-import-file");
      if (!inp || !inp.files || !inp.files[0]) { toast("Выберите файл .xlsx, .csv или .json"); return true; }
      const fd = new FormData();
      fd.append("file", inp.files[0]);
      fd.append("dry_run", impBtn.dataset.admRunImport);
      try {
        const res = await api.request("/api/v1/admin/import", { method: "POST", body: fd, isForm: true });
        const box = document.getElementById("adm-import-result");
        if (box) {
          box.innerHTML = `<div class="code-box">` +
            `Распознано: ${res.parsed_count}\n` +
            `Импортировано: ${res.imported_count}\n` +
            `Новых тем: ${(res.created_topics || []).length}\n` +
            `Ошибок: ${res.total_errors}` +
            (res.errors && res.errors.length ? "\n\n" + res.errors.slice(0, 6).join("\n") : "") +
            `</div>`;
        }
        toast(res.dry_run ? "Проверка завершена" : `Импортировано: ${res.imported_count}`);
      } catch (err) { toast(err.message); }
      return true;
    }

    const tplBtn = e.target.closest("[data-adm-tpl]");
    if (tplBtn) {
      const fmt = tplBtn.dataset.admTpl;
      await api.download(`/api/v1/admin/import/template/${fmt}`, `signum_template.${fmt}`);
      return true;
    }

    const stuBtn = e.target.closest("[data-adm-student]");
    if (stuBtn) {
      const d = await api.request(`/api/v1/admin/students/${stuBtn.dataset.admStudent}`);
      const p = d.progress;
      const hist = (d.recent_answers || [])
        .slice(0, 15)
        .map((a) => `<div class="log-row">${a.is_correct ? icon("check", "ico--sm ico--ok") : icon("x", "ico--sm ico--err")} <b>${esc(a.topic_title)}</b>: ${esc(a.prompt)}</div>`)
        .join("");
      openSheet(
        `${d.user.first_name}`,
        `<div class="admin-item__sub" style="margin-bottom:10px">
           ID ${d.user.telegram_id} · Роль: <b>${esc(d.user.role)}</b> · Точность: <b>${p.accuracy}%</b> · Ошибок: <b>${p.open_mistakes}</b>
         </div>
         <div class="section-title">Последние ответы</div>
         <div class="admin-list">${hist || '<div class="admin-item__sub">Ответов пока нет.</div>'}</div>`
      );
      return true;
    }

    const roleBtn = e.target.closest("[data-adm-role]");
    if (roleBtn) {
      await api.request(`/api/v1/admin/users/${roleBtn.dataset.admRole}/role`, {
        method: "PATCH",
        body: { role: roleBtn.dataset.to },
      });
      toast("Доступ открыт");
      await loadCurrentTab();
      rerender();
      return true;
    }

    const banBtn = e.target.closest("[data-adm-ban]");
    if (banBtn) {
      await api.request(`/api/v1/admin/users/${banBtn.dataset.admBan}/ban`, { method: "POST", body: {} });
      toast("Пользователь заблокирован");
      await loadCurrentTab();
      rerender();
      return true;
    }

    const unbanBtn = e.target.closest("[data-adm-unban]");
    if (unbanBtn) {
      await api.request(`/api/v1/admin/users/${unbanBtn.dataset.admUnban}/unban`, { method: "POST" });
      toast("Блокировка снята");
      await loadCurrentTab();
      rerender();
      return true;
    }

    const repBtn = e.target.closest("[data-adm-rep]");
    if (repBtn) {
      await api.request(`/api/v1/admin/reports/${repBtn.dataset.admRep}`, {
        method: "PATCH",
        body: { status: repBtn.dataset.st },
      });
      toast("Статус жалобы обновлён");
      await loadCurrentTab();
      rerender();
      return true;
    }

    if (e.target.closest("[data-adm-new-invite]")) {
      openSheet(
        "Новая инвайт-ссылка",
        `<form id="adm-inv-form">
           <div class="field"><label>Лимит активаций (0 = без лимита)</label><input class="input" type="number" name="max_uses" value="1" min="0"></div>
           <div class="field"><label>Срок действия (часов, пусто = бессрочно)</label><input class="input" type="number" name="expires_hours" min="1"></div>
           <div class="field"><label>Заметка (например: «11А группа»)</label><input class="input" name="note"></div>
           <button class="btn btn--primary btn--full jelly" type="submit">Создать ссылку</button>
         </form>`
      );
      document.getElementById("adm-inv-form").addEventListener("submit", async (ev) => {
        ev.preventDefault();
        const fd = new FormData(ev.target);
        try {
          await api.request("/api/v1/admin/invites", {
            method: "POST",
            body: {
              max_uses: Number(fd.get("max_uses") || 0),
              expires_hours: fd.get("expires_hours") ? Number(fd.get("expires_hours")) : null,
              note: String(fd.get("note") || "").trim(),
            },
          });
          closeSheet();
          toast("Инвайт-ссылка создана");
          await loadCurrentTab();
          rerender();
        } catch (err) { toast(err.message); }
      });
      return true;
    }

    const revBtn = e.target.closest("[data-adm-revoke]");
    if (revBtn) {
      await api.request(`/api/v1/admin/invites/${revBtn.dataset.admRevoke}`, { method: "DELETE" });
      toast("Ссылка отозвана");
      await loadCurrentTab();
      rerender();
      return true;
    }

    const copyBtn = e.target.closest("[data-copy-text]");
    if (copyBtn) {
      try {
        await navigator.clipboard.writeText(copyBtn.dataset.copyText);
        toast("Ссылка скопирована");
      } catch (_) {
        toast("Скопируйте ссылку из поля выше");
      }
      return true;
    }

    const logDl = e.target.closest("[data-adm-log-dl]");
    if (logDl) {
      const fmt = logDl.dataset.admLogDl;
      const ext = fmt === "sys" ? "log" : fmt;
      await api.download(`/api/v1/admin/logs/export?format=${fmt}`, `signum_logs.${ext}`);
      return true;
    }

    return false;
  }

  function bindControls(rerender) {
    const sel = document.getElementById("adm-q-filter");
    if (sel) {
      sel.addEventListener("change", async () => {
        cache.qTopicFilter = sel.value;
        await loadCurrentTab();
        rerender();
      });
    }
  }

  window.SignumAdminView = { loadCurrentTab, render, handleClick, bindControls };
})();
