/**
 * Halaman Publik Cek Data ASN (cek-asn.html) - BKPSDM Kabupaten Lebong
 * Mengelola tema terang/gelap, sanitasi NIP & parameter ?nip=, pemanggilan RPC
 * publicLookupAsnByNip, serta perenderan ringkasan profil dan proyeksi BKN.
 */
(function (globalScope) {
  "use strict";

  var THEME_KEY = "ASN_THEME";
  var LOGO_CACHE_KEY = "ASN_LOGO_B64";
  var currentVerifiedNip = "";
  var rateLimitTimerId = null;
  var pendingRetryFn = null;
  var bannerAutoHideTimer = null;

  function renderPublicNetworkBanner(isOnline) {
    var banner = byId("network-status-banner");
    var txt = byId("network-status-text");
    if (!banner || !txt) return;
    if (bannerAutoHideTimer) {
      clearTimeout(bannerAutoHideTimer);
      bannerAutoHideTimer = null;
    }
    var icon = banner.querySelector("i");
    if (!isOnline) {
      banner.classList.remove("d-none", "is-online");
      banner.classList.add("is-offline");
      banner.setAttribute("role", "alert");
      if (icon) icon.className = "bi bi-wifi-off flex-shrink-0";
      txt.textContent = "Koneksi internet perangkat terputus. Isian NIP dan tanggal lahir Anda tetap aman di layar.";
    } else {
      banner.classList.remove("d-none", "is-offline");
      banner.classList.add("is-online");
      banner.setAttribute("role", "status");
      if (icon) icon.className = "bi bi-wifi flex-shrink-0";
      txt.textContent = "Koneksi internet tersambung kembali.";
      bannerAutoHideTimer = setTimeout(function () {
        if (banner) banner.classList.add("d-none");
      }, 3200);
    }
  }

  globalScope.onGasNetworkChange = function (isOnline) {
    renderPublicNetworkBanner(Boolean(isOnline));
  };

  globalScope.onGasSlowRequest = function (isSlow) {
    var sub = byId("public-loading-subtext");
    if (!sub) return;
    sub.textContent = isSlow
      ? "Menghubungkan ke server BKPSDM (cold start), mohon tunggu sebentar..."
      : "Mohon tunggu sebentar, sedang terhubung ke server BKPSDM Kabupaten Lebong.";
  };

  function sanitizeNipInput(raw) {
    return String(raw == null ? "" : raw)
      .replace(/\D/g, "")
      .slice(0, 18);
  }

  /**
   * Hanya membaca parameter ?nip= (18 digit bersih). Parameter tanggal lahir di URL
   * sengaja diabaikan agar verifikasi tanggal lahir tidak dapat dilewati lewat tautan.
   */
  function parseSafeNipQuery(searchStr) {
    var out = { nip: "" };
    if (!searchStr) return out;
    try {
      var params = new URLSearchParams(String(searchStr));
      var clean = sanitizeNipInput(params.get("nip") || "");
      if (clean.length === 18) {
        out.nip = clean;
      }
    } catch (e) {}
    return out;
  }

  function buildShareNipUrl(currentHref, nip18) {
    var clean = sanitizeNipInput(nip18);
    try {
      var u = new URL(String(currentHref || "cek-asn.html"), "https://sekretariatbkpsdmlebong.github.io/");
      u.search = "";
      u.hash = "";
      if (clean.length === 18) {
        u.searchParams.set("nip", clean);
      }
      return u.toString();
    } catch (e) {
      var base = String(currentHref || "cek-asn.html").split("?")[0].split("#")[0];
      return clean.length === 18 ? base + "?nip=" + clean : base;
    }
  }

  function readStoredTheme() {
    try {
      var t = globalScope.localStorage && globalScope.localStorage.getItem(THEME_KEY);
      if (t === "dark" || t === "light") return t;
    } catch (e) {}
    try {
      var s = globalScope.sessionStorage && globalScope.sessionStorage.getItem(THEME_KEY);
      if (s === "dark" || s === "light") return s;
    } catch (e) {}
    return "light";
  }

  function applyPublicTheme(theme) {
    var mode = theme === "dark" ? "dark" : "light";
    var docEl = globalScope.document && globalScope.document.documentElement;
    if (docEl) {
      docEl.setAttribute("data-bs-theme", mode);
      if (docEl.classList && typeof docEl.classList.toggle === "function") {
        docEl.classList.toggle("dark", mode === "dark");
      }
    }
    try {
      if (globalScope.localStorage) globalScope.localStorage.setItem(THEME_KEY, mode);
    } catch (e) {}
    try {
      if (globalScope.sessionStorage) globalScope.sessionStorage.setItem(THEME_KEY, mode);
    } catch (e) {}

    var btn = byId("btn-public-theme");
    var lbl = byId("public-theme-label");
    if (btn) {
      var isDark = mode === "dark";
      btn.setAttribute("aria-pressed", isDark ? "true" : "false");
      btn.setAttribute(
        "aria-label",
        isDark ? "Aktifkan mode tema terang" : "Aktifkan mode tema gelap"
      );
      var icon = btn.querySelector("i");
      if (icon) {
        icon.className = isDark ? "bi bi-sun-fill" : "bi bi-moon-stars-fill";
      }
      if (lbl) {
        lbl.textContent = isDark ? "Terang" : "Gelap";
      }
    }
  }

  function byId(id) {
    return globalScope.document ? globalScope.document.getElementById(id) : null;
  }

  function setText(id, val) {
    var el = byId(id);
    if (el) el.textContent = val != null && String(val).trim() !== "" ? String(val) : "-";
  }

  function setHidden(id, hidden) {
    var el = byId(id);
    if (!el || !el.classList) return;
    el.classList.toggle("d-none", Boolean(hidden));
  }

  function loadPublicLogo() {
    var img = byId("public-brand-logo");
    var fallback = byId("public-brand-fallback");
    if (!img) return;

    var showLogo = function (dataUri) {
      if (!dataUri || dataUri.indexOf("data:image") !== 0) return;
      img.src = dataUri;
      img.classList.remove("d-none");
      if (fallback) fallback.classList.add("d-none");
    };

    try {
      var cached = globalScope.sessionStorage && globalScope.sessionStorage.getItem(LOGO_CACHE_KEY);
      if (cached && cached.indexOf("data:image") === 0) {
        showLogo(cached);
        return;
      }
    } catch (e) {}

    if (
      globalScope.google &&
      globalScope.google.script &&
      globalScope.google.script.run
    ) {
      globalScope.google.script.run
        .withSuccessHandler(function (uri) {
          if (uri && String(uri).indexOf("data:image") === 0) {
            try {
              if (globalScope.sessionStorage) {
                globalScope.sessionStorage.setItem(LOGO_CACHE_KEY, uri);
              }
            } catch (e) {}
            showLogo(uri);
          }
        })
        .withFailureHandler(function () {})
        .getLogoBase64();
    }
  }

  function showOnlyState(activeState) {
    setHidden("public-empty-state", activeState !== "empty");
    setHidden("public-loading-state", activeState !== "loading");
    setHidden("public-error-state", activeState !== "error");
    setHidden("public-ratelimit-state", activeState !== "ratelimit");
    setHidden("public-result-section", activeState !== "result");
  }

  function applyPublicServiceStatus(statusRes) {
    var isEnabled = !statusRes || statusRes.publicLookupEnabled !== false;
    if (!isEnabled) {
      clearRateLimitCountdown();
      setSubmitting(false);
      setHidden("public-search-card", true);
      setHidden("public-empty-state", true);
      setHidden("public-loading-state", true);
      setHidden("public-error-state", true);
      setHidden("public-ratelimit-state", true);
      setHidden("public-result-section", true);

      var msg =
        String((statusRes && (statusRes.publicMessage || statusRes.message)) || "").trim() ||
        "Layanan mandiri Cek Data dan Proyeksi Layanan ASN sedang dinonaktifkan sementara untuk pemeliharaan basis data oleh BKPSDM Kabupaten Lebong. Silakan kunjungi halaman ini kembali beberapa saat lagi.";
      setText("public-maintenance-message", msg);

      var rec = String((statusRes && statusRes.estimatedRecovery) || "").trim();
      setHidden("public-maintenance-recovery-wrap", !rec);
      if (rec) {
        setText("public-maintenance-recovery", rec);
      }
      setHidden("public-maintenance-state", false);
      return true;
    }

    setHidden("public-maintenance-state", true);
    setHidden("public-search-card", false);
    showOnlyState(currentVerifiedNip ? "result" : "empty");
    return false;
  }

  function checkPublicServiceStatus(isManualRetry) {
    if (
      !globalScope.google ||
      !globalScope.google.script ||
      !globalScope.google.script.run
    ) {
      return;
    }
    var retryBtn = byId("btn-retry-public-status");
    var retryLbl = byId("btn-retry-public-label");
    if (isManualRetry && retryBtn) {
      retryBtn.disabled = true;
      if (retryLbl) retryLbl.textContent = "Memeriksa Status...";
    }

    globalScope.google.script.run
      .withSuccessHandler(function (res) {
        if (retryBtn) retryBtn.disabled = false;
        if (retryLbl) retryLbl.textContent = "Periksa Status Kembali";
        if (res && typeof res === "object") {
          applyPublicServiceStatus(res);
        }
      })
      .withFailureHandler(function () {
        if (retryBtn) retryBtn.disabled = false;
        if (retryLbl) retryLbl.textContent = "Periksa Status Kembali";
      })
      .getServiceStatus();
  }

  function setSubmitting(isSubmitting) {
    var btn = byId("btn-submit-lookup");
    var lbl = byId("btn-submit-label");
    if (!btn) return;
    btn.disabled = Boolean(isSubmitting);
    btn.setAttribute("aria-busy", isSubmitting ? "true" : "false");
    if (lbl) {
      lbl.textContent = isSubmitting ? "Memverifikasi..." : "Tampilkan Ringkasan";
    }
  }

  function clearRateLimitCountdown() {
    if (rateLimitTimerId) {
      clearInterval(rateLimitTimerId);
      rateLimitTimerId = null;
    }
  }

  function startRateLimitCountdown(seconds, message) {
    clearRateLimitCountdown();
    var remaining = Math.max(5, parseInt(seconds, 10) || 60);
    setText(
      "public-ratelimit-message",
      message || "Terlalu banyak permintaan pengecekan dalam waktu singkat."
    );
    setText("public-ratelimit-countdown", String(remaining));
    showOnlyState("ratelimit");

    var btn = byId("btn-submit-lookup");
    var lbl = byId("btn-submit-label");
    if (btn) btn.disabled = true;
    if (lbl) lbl.textContent = "Tunggu " + remaining + " dtk";

    rateLimitTimerId = setInterval(function () {
      remaining -= 1;
      if (remaining <= 0) {
        clearRateLimitCountdown();
        setSubmitting(false);
        showOnlyState(currentVerifiedNip ? "result" : "empty");
        return;
      }
      setText("public-ratelimit-countdown", String(remaining));
      if (lbl) lbl.textContent = "Tunggu " + remaining + " dtk";
    }, 1000);
  }

  function renderLookupResult(res) {
    var p = (res && res.profile) || {};
    var proj = (res && res.projections) || {};
    var kgb = proj.kgb || {};
    var kp = proj.kp || {};
    var pen = proj.pensiun || {};

    currentVerifiedNip = sanitizeNipInput(p.nip || "");

    setText("res-nama", p.nama);
    setText("res-nip", p.nip);
    setText("res-status-badge", p.status_pegawai || p.jenis_asn || "ASN");
    setText("res-gender-badge", p.jenis_kelamin || "-");
    setText("res-jabatan", p.jabatan);
    setText("res-golongan", p.pangkat_golongan);
    setText("res-opd", p.opd);
    setText("res-pendidikan", p.pendidikan);
    setText("res-mkg-profile", kgb.mkgText || "-");
    setText("res-ref-date", res.refDateIso || "-");

    setHidden("res-estimation-banner", !proj.hasAnyEstimation);

    // 1. Kartu KGB
    setHidden("badge-est-kgb", !kgb.isEstimated);
    setText("res-kgb-next", kgb.isMaxMkg ? "MKG Maksimal Tercapai" : kgb.nextKgbText);
    setText("res-kgb-mkg", kgb.mkgText);
    setText(
      "res-kgb-step",
      kgb.isMaxMkg
        ? "Maks. " + (kgb.maxMkgYears || "-") + " Tahun"
        : kgb.nextMkgYears != null
          ? kgb.nextMkgYears + " Tahun"
          : "-"
    );
    setText("res-kgb-spkgb", kgb.isMaxMkg ? "-" : kgb.spkgbDeadlineText);
    setText(
      "res-kgb-note",
      kgb.isMaxMkg
        ? "Pegawai telah mencapai tangga Masa Kerja Golongan tertinggi pada golongan ruang saat ini."
        : "Penerbitan SPKGB diproses paling lambat 2 bulan sebelum TMT KGB berlaku."
    );

    // 2. Kartu Kenaikan Pangkat
    setHidden("badge-est-kp", !(kp.applicable && kp.isEstimated));
    setText("res-kp-next", kp.nextKpText || "-");
    setText("res-kp-mode", kp.kpModeLabel || "-");
    setText(
      "res-kp-gol",
      !kp.applicable
        ? "Tidak Berlaku"
        : kp.isPeakRank
          ? "Pangkat Puncak"
          : kp.nextGolongan || "-"
    );
    setText("res-kp-window", !kp.applicable || kp.isPeakRank ? "-" : kp.siasnWindowText);
    setText("res-kp-note", kp.publicNote || "-");

    // 3. Kartu Pensiun BUP / Masa Perjanjian Kerja PPPK
    if (pen.isPppk) {
      setText("label-title-pensiun", "Masa Perjanjian Kerja");
      setText("label-sub-pensiun", "Skema Hubungan Kerja PPPK");
      setText("res-pen-tmt", pen.contractEndIso ? pen.contractEndText : "Sesuai SK Kontrak");
      setText("label-pen-row1", "Status Skema");
      setText("res-pen-row1", "Non-BUP PNS (PPPK)");
      setText("label-pen-row2", "Usia Saat Ini");
      setText("res-pen-row2", pen.currentAgeText || "-");
      setText("label-pen-row3", "Akhir Perjanjian Kerja");
      setText("res-pen-row3", pen.contractEndText || "Belum Tercatat");
    } else {
      setText("label-title-pensiun", "Pensiun BUP");
      setText("label-sub-pensiun", "Proyeksi TMT Pensiun BUP");
      setText("res-pen-tmt", pen.tmtPensiunText || "-");
      setText("label-pen-row1", "Batas Usia Pensiun");
      setText(
        "res-pen-row1",
        pen.bupAge ? pen.bupAge + " Tahun (" + (pen.sopStage || "Aktif") + ")" : "-"
      );
      setText("label-pen-row2", "Verifikasi DPCP");
      setText("res-pen-row2", pen.dpcpStartText || "-");
      setText("label-pen-row3", "Batas Usul SIASN");
      setText("res-pen-row3", pen.siasnDeadlineText || "-");
    }
    setText("res-pen-note", pen.publicNote || "-");

    setHidden("btn-reset-lookup", false);
    showOnlyState("result");
  }

  function copyShareLinkToClipboard() {
    if (!currentVerifiedNip) return;
    var shareUrl = buildShareNipUrl(
      globalScope.location ? globalScope.location.href : "cek-asn.html",
      currentVerifiedNip
    );
    var lbl = byId("btn-copy-share-label");
    var showCopiedFeedback = function () {
      if (!lbl) return;
      lbl.textContent = "Tautan Disalin";
      setTimeout(function () {
        lbl.textContent = "Salin Tautan Cek NIP";
      }, 2400);
    };

    if (
      globalScope.navigator &&
      globalScope.navigator.clipboard &&
      typeof globalScope.navigator.clipboard.writeText === "function"
    ) {
      globalScope.navigator.clipboard
        .writeText(shareUrl)
        .then(showCopiedFeedback)
        .catch(function () {
          fallbackCopyText(shareUrl, showCopiedFeedback);
        });
    } else {
      fallbackCopyText(shareUrl, showCopiedFeedback);
    }
  }

  function fallbackCopyText(text, onDone) {
    try {
      var ta = globalScope.document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      globalScope.document.body.appendChild(ta);
      ta.select();
      globalScope.document.execCommand("copy");
      globalScope.document.body.removeChild(ta);
      if (typeof onDone === "function") onDone();
    } catch (e) {}
  }

  function initDomBindings() {
    var nipInput = byId("public-nip");
    var nipCounter = byId("public-nip-counter");
    var dobInput = byId("public-tgl-lahir");
    var form = byId("public-lookup-form");
    var themeBtn = byId("btn-public-theme");
    var resetBtn = byId("btn-reset-lookup");
    var copyBtn = byId("btn-copy-share-link");
    var printBtn = byId("btn-print-summary");
    var retryMaintBtn = byId("btn-retry-public-status");
    var retryLookupBtn = byId("btn-public-retry-lookup");

    if (globalScope.GasNetworkMonitor && !globalScope.GasNetworkMonitor.isOnline()) {
      renderPublicNetworkBanner(false);
    }

    if (retryLookupBtn) {
      retryLookupBtn.addEventListener("click", function () {
        if (typeof pendingRetryFn === "function") {
          var fn = pendingRetryFn;
          pendingRetryFn = null;
          setHidden("btn-public-retry-lookup", true);
          setSubmitting(true);
          showOnlyState("loading");
          fn();
        } else if (form) {
          form.dispatchEvent(new Event("submit"));
        }
      });
    }

    if (retryMaintBtn) {
      retryMaintBtn.addEventListener("click", function () {
        checkPublicServiceStatus(true);
      });
    }

    var updateCounter = function () {
      if (!nipInput || !nipCounter) return;
      var digits = sanitizeNipInput(nipInput.value);
      nipCounter.textContent = digits.length + "/18 digit";
    };

    if (nipInput) {
      nipInput.addEventListener("input", function () {
        var cleaned = sanitizeNipInput(nipInput.value);
        if (nipInput.value !== cleaned) {
          nipInput.value = cleaned;
        }
        updateCounter();
      });
    }

    if (themeBtn) {
      themeBtn.addEventListener("click", function () {
        var next = readStoredTheme() === "dark" ? "light" : "dark";
        applyPublicTheme(next);
      });
    }

    if (resetBtn) {
      resetBtn.addEventListener("click", function () {
        clearRateLimitCountdown();
        currentVerifiedNip = "";
        if (nipInput) nipInput.value = "";
        if (dobInput) dobInput.value = "";
        setHidden("public-prefill-notice", true);
        setHidden("btn-reset-lookup", true);
        updateCounter();
        showOnlyState("empty");
        if (nipInput) nipInput.focus();
      });
    }

    if (copyBtn) {
      copyBtn.addEventListener("click", copyShareLinkToClipboard);
    }

    if (printBtn) {
      printBtn.addEventListener("click", function () {
        if (typeof globalScope.print === "function") {
          globalScope.print();
        }
      });
    }

    // Prefill aman dari query ?nip= tanpa pernah mengisi tanggal lahir otomatis
    var q = parseSafeNipQuery(globalScope.location ? globalScope.location.search : "");
    if (q.nip && nipInput) {
      nipInput.value = q.nip;
      updateCounter();
      setHidden("public-prefill-notice", false);
      if (dobInput) dobInput.focus();
    }

    if (form) {
      form.addEventListener("submit", function (ev) {
        ev.preventDefault();
        if (rateLimitTimerId) return;

        var cleanNip = sanitizeNipInput(nipInput ? nipInput.value : "");
        var dobVal = String((dobInput && dobInput.value) || "").trim();
        var hpVal = String((byId("public-hp-trap") && byId("public-hp-trap").value) || "");

        if (cleanNip.length !== 18 || !dobVal) {
          setText("public-error-title", "Input Belum Lengkap");
          setText(
            "public-error-message",
            "Masukkan tepat 18 digit NIP angka beserta Tanggal Lahir Anda."
          );
          showOnlyState("error");
          if (cleanNip.length !== 18 && nipInput) nipInput.focus();
          else if (dobInput) dobInput.focus();
          return;
        }

        setHidden("public-prefill-notice", true);
        setHidden("btn-public-retry-lookup", true);
        pendingRetryFn = null;
        setSubmitting(true);
        showOnlyState("loading");

        globalScope.google.script.run
          .withSuccessHandler(function (res) {
            setSubmitting(false);
            pendingRetryFn = null;
            setHidden("btn-public-retry-lookup", true);
            if (!res || res.success !== true) {
              var code = (res && res.code) || "";
              if (code === "SERVICE_DISABLED") {
                applyPublicServiceStatus({
                  publicLookupEnabled: false,
                  publicMessage: res && res.message,
                  estimatedRecovery: res && res.estimatedRecovery,
                });
                return;
              }
              if (code === "RATE_LIMITED") {
                startRateLimitCountdown(
                  res && res.retryAfterSeconds,
                  res && res.message
                );
                return;
              }
              setText(
                "public-error-title",
                code === "INVALID_INPUT" ? "Format Input Tidak Valid" : "Data Tidak Ditemukan"
              );
              setText(
                "public-error-message",
                (res && res.message) ||
                  "Data tidak ditemukan atau kombinasi NIP dan tanggal lahir tidak sesuai."
              );
              showOnlyState("error");
              return;
            }
            renderLookupResult(res);
          })
          .withFailureHandler(function (err) {
            setSubmitting(false);
            var isNet = Boolean(err && err.isNetworkError);
            pendingRetryFn = (isNet && typeof err.retryAction === "function") ? err.retryAction : null;
            setHidden("btn-public-retry-lookup", !isNet);
            setText("public-error-title", isNet ? "Gangguan Koneksi ke Server" : "Gagal Memproses Permintaan");
            setText(
              "public-error-message",
              (err && err.message) || "Gagal menghubungi server BKPSDM Kabupaten Lebong."
            );
            showOnlyState("error");
          })
          .publicLookupAsnByNip({
            nip: cleanNip,
            tgl_lahir: dobVal,
            hp_trap: hpVal,
          });
      });
    }
  }

  applyPublicTheme(readStoredTheme());

  if (globalScope.document && typeof globalScope.document.addEventListener === "function") {
    if (globalScope.document.readyState === "loading") {
      globalScope.document.addEventListener("DOMContentLoaded", function () {
        applyPublicTheme(readStoredTheme());
        loadPublicLogo();
        initDomBindings();
        checkPublicServiceStatus(false);
      });
    } else {
      loadPublicLogo();
      initDomBindings();
      checkPublicServiceStatus(false);
    }
  }

  globalScope.PublicCekAsn = {
    sanitizeNipInput: sanitizeNipInput,
    parseSafeNipQuery: parseSafeNipQuery,
    buildShareNipUrl: buildShareNipUrl,
    applyPublicTheme: applyPublicTheme,
    renderLookupResult: renderLookupResult,
    applyPublicServiceStatus: applyPublicServiceStatus,
    checkPublicServiceStatus: checkPublicServiceStatus,
  };
})(typeof window !== "undefined" ? window : globalThis);
