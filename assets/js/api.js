/* API-клиент Signum Mini App (initData-авторизация, Bearer-токен, импорт и скачивание файлов) */
(function () {
  const C = window.SIGNUM_CONFIG;
  let token = null;

  class ApiError extends Error {
    constructor(status, code, message) {
      super(message);
      this.status = status;
      this.code = code;
    }
  }

  function setToken(t) { token = t; }
  function getToken() { return token; }

  async function request(path, { method = "GET", body, auth = true, isForm = false, onSlow, timeout = 75000 } = {}) {
    const headers = {};
    if (!isForm) headers["Content-Type"] = "application/json";
    if (auth) {
      if (!token) throw new ApiError(401, "unauthorized", "Нет активной сессии.");
      headers.Authorization = "Bearer " + token;
    }

    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeout);
    const slow = onSlow ? setTimeout(onSlow, 3500) : null;

    try {
      const resp = await fetch(C.apiUrl.replace(/\/+$/, "") + path, {
        method,
        headers,
        signal: ctrl.signal,
        body: isForm ? body : (body !== undefined ? JSON.stringify(body) : undefined),
      });
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok) {
        const errObj = data.error || {};
        throw new ApiError(
          resp.status,
          errObj.code || "http_error",
          errObj.message || ("Ошибка сервера " + resp.status)
        );
      }
      return data;
    } catch (e) {
      if (e instanceof ApiError) throw e;
      if (e.name === "AbortError") {
        throw new ApiError(0, "timeout", "Сервер просыпается дольше обычного. Попробуйте ещё раз.");
      }
      throw new ApiError(0, "network", "Нет связи с сервером. Проверьте интернет.");
    } finally {
      clearTimeout(timer);
      if (slow) clearTimeout(slow);
    }
  }

  async function download(path, filename) {
    const base = C.apiUrl.replace(/\/+$/, "");
    const tg = window.Telegram && window.Telegram.WebApp;
    if (tg) {
      const res = await request("/api/v1/admin/download-ticket", {
        method: "POST",
        body: { path },
      });
      const sep = path.includes("?") ? "&" : "?";
      const directUrl = `${base}${path}${sep}ticket=${encodeURIComponent(res.ticket)}`;
      const canNativeDownload =
        typeof tg.downloadFile === "function" &&
        (typeof tg.isVersionAtLeast !== "function" || tg.isVersionAtLeast("8.0"));
      if (canNativeDownload) {
        try {
          tg.downloadFile({ url: directUrl, file_name: filename });
          return;
        } catch (_) {
          // Фолбэк ниже через системный браузер
        }
      }
      if (typeof tg.openLink === "function") {
        tg.openLink(directUrl);
        return;
      }
    }

    const resp = await fetch(base + path, {
      headers: token ? { Authorization: "Bearer " + token } : {},
    });
    if (!resp.ok) throw new ApiError(resp.status, "download_failed", "Не удалось скачать файл.");
    const blob = await resp.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  window.SignumApi = { request, download, setToken, getToken, ApiError };
})();
