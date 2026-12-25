/* Состояние приложения, экранирование HTML, Toast и Bottom-Sheet */
(function () {
  const S = {
    user: null,
    progress: null,
    topics: [],
    selectedTopicIds: new Set(),
    allTopicsSelected: true,
    activeTab: "home",
    adminTab: "overview",
    quiz: null, // { mode, questions, index, results: [], answeredCurrent: null }
  };

  let toastTimer = null;

  function esc(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function toast(msg, ms = 2600) {
    const el = document.getElementById("toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("is-show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("is-show"), ms);
  }

  function openSheet(title, bodyHtml) {
    const back = document.getElementById("sheet-back");
    const sheet = document.getElementById("sheet");
    sheet.innerHTML =
      `<div class="sheet__head">` +
      `<h2 class="sheet__title">${esc(title)}</h2>` +
      `<button class="btn btn--sm btn--ghost jelly" type="button" data-close-sheet>Закрыть</button>` +
      `</div>` +
      `<div class="sheet__body">${bodyHtml}</div>`;
    back.hidden = false;
    sheet.hidden = false;
  }

  function closeSheet() {
    document.getElementById("sheet-back").hidden = true;
    const sheet = document.getElementById("sheet");
    sheet.hidden = true;
    sheet.innerHTML = "";
  }

  document.addEventListener("click", (e) => {
    if (e.target.id === "sheet-back" || e.target.closest("[data-close-sheet]")) {
      closeSheet();
    }
  });

  window.SignumState = { S, esc, toast, openSheet, closeSheet };
})();
