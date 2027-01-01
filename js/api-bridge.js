/**
 * ============================================================================
 * API-BRIDGE.JS — ADAPTER google.script.run -> FETCH POST GAS WEB APP
 * ============================================================================
 * Memungkinkan seluruh kode frontend memanggil backend GAS dari GitHub Pages
 * tanpa mengubah pemanggilan google.script.run yang sudah ada, sekaligus
 * menghindari CORS preflight (OPTIONS) dengan Content-Type: text/plain.
 */
(function (globalScope) {
  function invokeGasApi(action, args, successHandler, failureHandler, userObject) {
    const cfg = globalScope.APP_CONFIG || {};
    const apiUrl = String(cfg.GAS_API_URL || "").trim();
    const timeoutMs = Number(cfg.REQUEST_TIMEOUT_MS || 60000);

    if (!apiUrl || apiUrl.includes("PASTE_DEPLOYMENT_ID_ANDA")) {
      const err = new Error(
        "URL Backend GAS belum dikonfigurasi. Isi GAS_API_URL pada file js/config.js dengan URL Web App (/exec) Anda."
      );
      if (typeof failureHandler === "function") failureHandler(err, userObject);
      return;
    }

    const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
    const timer = controller
      ? setTimeout(function () {
          controller.abort();
        }, timeoutMs)
      : null;

    globalScope
      .fetch(apiUrl, {
        method: "POST",
        mode: "cors",
        redirect: "follow",
        headers: {
          "Content-Type": "text/plain;charset=utf-8"
        },
        body: JSON.stringify({ action: action, args: args }),
        signal: controller ? controller.signal : undefined
      })
      .then(function (resp) {
        if (timer) clearTimeout(timer);
        if (!resp.ok) {
          throw new Error("Server GAS mengembalikan status HTTP " + resp.status + ".");
        }
        return resp.text();
      })
      .then(function (rawText) {
        let parsed;
        try {
          parsed = JSON.parse(rawText);
        } catch (e) {
          throw new Error(
            "Respons backend GAS bukan JSON valid. Pastikan Web App GAS di-deploy dengan akses 'Anyone (Siapa saja)'."
          );
        }
        if (!parsed || parsed.ok !== true) {
          const apiErr = new Error(
            (parsed && parsed.error) || "Terjadi kesalahan pada server GAS."
          );
          if (parsed && parsed.code) {
            apiErr.code = String(parsed.code);
          }
          if (parsed && parsed.serviceStatus) {
            apiErr.serviceStatus = parsed.serviceStatus;
          }
          throw apiErr;
        }
        if (typeof successHandler === "function") {
          successHandler(parsed.data, userObject);
        }
      })
      .catch(function (err) {
        if (timer) clearTimeout(timer);
        const normalized =
          err && err.name === "AbortError"
            ? new Error("Permintaan ke server GAS melebihi batas waktu (" + Math.round(timeoutMs / 1000) + " detik).")
            : err instanceof Error
              ? err
              : new Error(String(err || "Gagal terhubung ke backend GAS."));
        if (err && err.code && !normalized.code) {
          normalized.code = err.code;
        }
        if (err && err.serviceStatus && !normalized.serviceStatus) {
          normalized.serviceStatus = err.serviceStatus;
        }
        if (
          normalized &&
          normalized.code === "SERVICE_DISABLED" &&
          action !== "loginUser" &&
          action !== "publicLookupAsnByNip" &&
          typeof globalScope.onGasServiceDisabled === "function"
        ) {
          if (globalScope.onGasServiceDisabled(normalized, action) === true) {
            return;
          }
        }
        if (typeof failureHandler === "function") {
          failureHandler(normalized, userObject);
        } else if (typeof console !== "undefined" && console.error) {
          console.error("[GAS API Bridge Error]", action, normalized);
        }
      });
  }

  function createRunner(state) {
    return new Proxy(
      {},
      {
        get: function (_target, prop) {
          if (prop === "withSuccessHandler") {
            return function (fn) {
              return createRunner({
                onSuccess: fn,
                onFailure: state.onFailure,
                userObject: state.userObject
              });
            };
          }
          if (prop === "withFailureHandler") {
            return function (fn) {
              return createRunner({
                onSuccess: state.onSuccess,
                onFailure: fn,
                userObject: state.userObject
              });
            };
          }
          if (prop === "withUserObject") {
            return function (obj) {
              return createRunner({
                onSuccess: state.onSuccess,
                onFailure: state.onFailure,
                userObject: obj
              });
            };
          }
          if (typeof prop !== "string" || prop === "then") return undefined;
          return function () {
            const args = Array.prototype.slice.call(arguments);
            invokeGasApi(prop, args, state.onSuccess, state.onFailure, state.userObject);
          };
        }
      }
    );
  }

  // Hanya aktifkan bridge saat berjalan di luar runtime native Google Apps Script HtmlService
  if (!globalScope.google || !globalScope.google.script || !globalScope.google.script.run) {
    globalScope.google = globalScope.google || {};
    globalScope.google.script = globalScope.google.script || {};
    globalScope.google.script.run = createRunner({
      onSuccess: null,
      onFailure: null,
      userObject: undefined
    });
  }
})(typeof window !== "undefined" ? window : globalThis);
