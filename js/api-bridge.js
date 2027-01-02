/**
 * ============================================================================
 * API-BRIDGE.JS — ADAPTER google.script.run -> FETCH POST GAS WEB APP
 * ============================================================================
 * Memungkinkan seluruh kode frontend memanggil backend GAS dari GitHub Pages
 * tanpa mengubah pemanggilan google.script.run yang sudah ada, sekaligus
 * menghindari CORS preflight (OPTIONS) dengan Content-Type: text/plain.
 */
(function (globalScope) {
  var SLOW_REQUEST_THRESHOLD_MS = 3500;
  var activeSlowRequests = {};
  var reqSeq = 0;

  function isDeviceOnline() {
    if (globalScope.navigator && typeof globalScope.navigator.onLine === "boolean") {
      return globalScope.navigator.onLine;
    }
    return true;
  }

  function updateSlowHint(reqKey, isSlow, action) {
    if (isSlow) {
      activeSlowRequests[reqKey] = action || "request";
    } else {
      delete activeSlowRequests[reqKey];
    }
    var hasSlow = Object.keys(activeSlowRequests).length > 0;
    if (typeof globalScope.onGasSlowRequest === "function") {
      try {
        globalScope.onGasSlowRequest(hasSlow, action);
      } catch (e) {}
    }
  }

  function classifyNetworkError(err, httpStatus, timeoutMs) {
    var msg = err && err.message ? String(err.message) : String(err || "");
    var low = msg.toLowerCase();
    if (!isDeviceOnline()) {
      return {
        isNetworkError: true,
        code: "NETWORK_OFFLINE",
        message: "Koneksi internet perangkat sedang terputus. Periksa jaringan Wi-Fi atau data seluler Anda, lalu coba lagi."
      };
    }
    if (err && err.name === "AbortError") {
      return {
        isNetworkError: true,
        code: "NETWORK_TIMEOUT",
        message: "Permintaan ke server BKPSDM melebihi batas waktu (" + Math.round(timeoutMs / 1000) + " detik). Server mungkin sedang bersiap (cold start), silakan coba lagi."
      };
    }
    if (httpStatus && (httpStatus === 429 || httpStatus === 502 || httpStatus === 503 || httpStatus === 504)) {
      return {
        isNetworkError: true,
        code: "NETWORK_ERROR",
        message: "Server BKPSDM sedang sibuk atau tidak merespons sementara (HTTP " + httpStatus + "). Silakan coba lagi beberapa saat."
      };
    }
    if (
      (err && err.name === "TypeError") ||
      low.indexOf("failed to fetch") !== -1 ||
      low.indexOf("networkerror") !== -1 ||
      low.indexOf("load failed") !== -1 ||
      low.indexOf("network request failed") !== -1
    ) {
      return {
        isNetworkError: true,
        code: "NETWORK_ERROR",
        message: "Gagal menghubungi server BKPSDM akibat gangguan jaringan. Isian formulir Anda tetap aman, silakan ketuk Coba Lagi."
      };
    }
    return null;
  }

  function attachOnlineOfflineListeners() {
    if (typeof globalScope.addEventListener !== "function") return;
    globalScope.addEventListener("online", function () {
      if (typeof globalScope.onGasNetworkChange === "function") {
        try {
          globalScope.onGasNetworkChange(true);
        } catch (e) {}
      }
    });
    globalScope.addEventListener("offline", function () {
      if (typeof globalScope.onGasNetworkChange === "function") {
        try {
          globalScope.onGasNetworkChange(false);
        } catch (e) {}
      }
    });
  }

  function invokeGasApi(action, args, successHandler, failureHandler, userObject) {
    const cfg = globalScope.APP_CONFIG || {};
    const apiUrl = String(cfg.GAS_API_URL || "").trim();
    const timeoutMs = Number(cfg.REQUEST_TIMEOUT_MS || 60000);
    const argsCopy = Array.isArray(args) ? args.slice() : [];
    const buildRetryFn = function () {
      return function retryAction() {
        invokeGasApi(action, argsCopy, successHandler, failureHandler, userObject);
      };
    };

    if (!apiUrl || apiUrl.includes("PASTE_DEPLOYMENT_ID_ANDA")) {
      const err = new Error(
        "URL Backend GAS belum dikonfigurasi. Isi GAS_API_URL pada file js/config.js dengan URL Web App (/exec) Anda."
      );
      if (typeof failureHandler === "function") failureHandler(err, userObject);
      return;
    }

    if (!isDeviceOnline()) {
      const offlineErr = new Error(
        "Koneksi internet perangkat sedang terputus. Periksa jaringan Wi-Fi atau data seluler Anda, lalu coba lagi."
      );
      offlineErr.code = "NETWORK_OFFLINE";
      offlineErr.isNetworkError = true;
      offlineErr.retryAction = buildRetryFn();
      Promise.resolve().then(function () {
        if (typeof failureHandler === "function") {
          failureHandler(offlineErr, userObject);
        }
      });
      return;
    }

    const reqKey = "req_" + (++reqSeq);
    let lastHttpStatus = 0;
    const slowTimer = setTimeout(function () {
      updateSlowHint(reqKey, true, action);
    }, SLOW_REQUEST_THRESHOLD_MS);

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
        body: JSON.stringify({ action: action, args: argsCopy }),
        signal: controller ? controller.signal : undefined
      })
      .then(function (resp) {
        if (timer) clearTimeout(timer);
        if (!resp.ok) {
          lastHttpStatus = Number(resp.status || 0);
          const httpErr = new Error("Server GAS mengembalikan status HTTP " + resp.status + ".");
          httpErr.httpStatus = lastHttpStatus;
          throw httpErr;
        }
        return resp.text();
      })
      .then(function (rawText) {
        clearTimeout(slowTimer);
        updateSlowHint(reqKey, false, action);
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
        clearTimeout(slowTimer);
        updateSlowHint(reqKey, false, action);

        const netClass = classifyNetworkError(err, (err && err.httpStatus) || lastHttpStatus, timeoutMs);
        let normalized;
        if (netClass) {
          normalized = new Error(netClass.message);
          normalized.code = netClass.code;
          normalized.isNetworkError = true;
          normalized.retryAction = buildRetryFn();
        } else {
          normalized =
            err instanceof Error
              ? err
              : new Error(String(err || "Gagal terhubung ke backend GAS."));
          if (err && err.code && !normalized.code) {
            normalized.code = err.code;
          }
          if (err && err.serviceStatus && !normalized.serviceStatus) {
            normalized.serviceStatus = err.serviceStatus;
          }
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

  attachOnlineOfflineListeners();

  globalScope.GasNetworkMonitor = {
    SLOW_REQUEST_THRESHOLD_MS: SLOW_REQUEST_THRESHOLD_MS,
    isOnline: isDeviceOnline
  };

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
