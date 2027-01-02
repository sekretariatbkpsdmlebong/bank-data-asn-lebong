/**
 * ========================================================================
 * Js_Core.html — STATE GLOBAL, TEMA, HELPER UI, ANATOMI NIP/MKG & SINKRONISASI DATA
 * ========================================================================
 */

/**
 * ========================================================================
 * LOGIKA FRONTEND SINGLE-PAGE APPLICATION (SPA) PENUH v2.3
 * ========================================================================
 */
const AppState = {
  token: null,
  user: null,
  asnList: [],
  usersList: [],
  master: { pangkat_golongan: [], eselon: [], opd: [], tipe_box: [] },
  dtInstance: null,
  webAppUrl: '',
  trashCount: 0,
  mutasiPendingCount: 0,
  mutasiList: [],
  logArchiveStatus: null,
  reportSignatory: null,
  enforcedPasswordChange: false,
  bknRules: null,
  serviceStatus: null
};

let ParsedImportRows = [];

const SafeStore = {
  set(key, val) { try { sessionStorage.setItem(key, val); } catch (e) { } },
  get(key) { try { return sessionStorage.getItem(key); } catch (e) { return null; } },
  clear() { try { sessionStorage.clear(); } catch (e) { } }
};

const ThemeStore = {
  set(val) {
    try { localStorage.setItem('ASN_THEME', val); } catch (e) { }
    SafeStore.set('ASN_THEME', val);
  },
  get() {
    try {
      const ls = localStorage.getItem('ASN_THEME');
      if (ls === 'dark' || ls === 'light') return ls;
    } catch (e) { }
    const ss = SafeStore.get('ASN_THEME');
    return (ss === 'dark' || ss === 'light') ? ss : 'light';
  }
};

function applyTheme(theme, skipChartRedraw) {
  const mode = theme === 'dark' ? 'dark' : 'light';
  document.documentElement.setAttribute('data-bs-theme', mode);
  document.documentElement.classList.toggle('dark', mode === 'dark');
  ThemeStore.set(mode);

  const btn = document.getElementById('btn-toggle-theme');
  if (btn) {
    const isDark = mode === 'dark';
    btn.setAttribute('aria-pressed', isDark ? 'true' : 'false');
    btn.setAttribute('aria-label', isDark ? 'Aktifkan mode tema terang' : 'Aktifkan mode tema gelap');
    const iconEl = btn.querySelector('i');
    const labelEl = btn.querySelector('.theme-toggle-label');
    if (iconEl) {
      iconEl.className = isDark ? 'bi bi-sun-fill' : 'bi bi-moon-stars-fill';
    }
    if (labelEl) {
      labelEl.textContent = isDark ? 'Terang' : 'Gelap';
    }
  }

  const maintBtn = document.getElementById('btn-maint-toggle-theme');
  if (maintBtn) {
    const isDark = mode === 'dark';
    maintBtn.setAttribute('aria-pressed', isDark ? 'true' : 'false');
    const mIcon = maintBtn.querySelector('i');
    const mLbl = maintBtn.querySelector('.maint-theme-label');
    if (mIcon) mIcon.className = (isDark ? 'bi bi-sun-fill' : 'bi bi-moon-stars-fill') + ' me-1';
    if (mLbl) mLbl.textContent = isDark ? 'Terang' : 'Gelap';
  }

  if (!skipChartRedraw && AppState.asnList && AppState.asnList.length > 0 && typeof renderDashboard === 'function') {
    try { renderDashboard(); } catch (e) { console.error('Error redraw charts on theme change:', e); }
  }
}

// Terapkan preferensi tema sedini mungkin
applyTheme(ThemeStore.get(), true);

function getSwalTone(kind) {
  try {
    const cs = getComputedStyle(document.documentElement);
    if (kind === 'danger') {
      return (cs.getPropertyValue('--destructive') || '').trim() || '#b91c1c';
    }
    if (kind === 'cancel') {
      return (cs.getPropertyValue('--muted-foreground') || '').trim() || '#4d5e58';
    }
    return (cs.getPropertyValue('--primary') || '').trim() || '#0f766e';
  } catch (e) {
    return kind === 'danger' ? '#b91c1c' : '#0f766e';
  }
}

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const NineBoxUiHelper = {
  canRoleAccessNineBox: function (explicitRole) {
    if (explicitRole !== undefined && explicitRole !== null) {
      return String(explicitRole).trim().toLowerCase() !== 'operator_opd';
    }
    if (!AppState.user) return true;
    return String(AppState.user.role || '').trim().toLowerCase() !== 'operator_opd';
  },

  canRoleEditNineBox: function (explicitRole) {
    const r = explicitRole !== undefined && explicitRole !== null
      ? String(explicitRole).trim().toLowerCase()
      : String((AppState.user && AppState.user.role) || '').trim().toLowerCase();
    return r === 'admin';
  },

  matchesBoxFilter: function (item, filterVal) {
    const fv = String(filterVal || '').trim();
    if (!fv) return true;
    const raw = String((item && item.tipe_box) || '').trim();
    if (fv === '__UNMAPPED__') return raw === '' || raw === '-';
    return raw.indexOf(fv) !== -1;
  },

  formatBoxBadgeHtml: function (rawVal) {
    const s = String(rawVal || '').trim();
    if (!s || s === '-') {
      return '<span class="badge badge-box-unmapped rounded-pill">Belum Dipetakan</span>';
    }
    return '<span class="badge badge-box rounded-pill">' + esc(s) + '</span>';
  }
};

if (typeof window !== 'undefined') {
  window.NineBoxUiHelper = NineBoxUiHelper;
}

const ServiceStatusUiHelper = {
  DEFAULT_OPERATOR_MSG:
    'Akses layanan Operator OPD dan Viewer sedang dinonaktifkan sementara untuk pemeliharaan atau penyesuaian data kepegawaian oleh BKPSDM Kabupaten Lebong. Silakan masuk kembali setelah pemeliharaan selesai.',
  DEFAULT_PUBLIC_MSG:
    'Layanan mandiri Cek Data dan Proyeksi Layanan ASN sedang dinonaktifkan sementara untuk pemeliharaan basis data oleh BKPSDM Kabupaten Lebong. Silakan kunjungi halaman ini kembali beberapa saat lagi.',

  normalizeServiceStatus: function (raw) {
    const src = raw && typeof raw === 'object' ? raw : {};
    const customMsg = String(src.customMessage || '').trim();
    return {
      operatorServiceEnabled: src.operatorServiceEnabled !== false,
      publicLookupEnabled: src.publicLookupEnabled !== false,
      customMessage: customMsg,
      operatorMessage: String(src.operatorMessage || customMsg || this.DEFAULT_OPERATOR_MSG).trim(),
      publicMessage: String(src.publicMessage || customMsg || this.DEFAULT_PUBLIC_MSG).trim(),
      estimatedRecovery: String(src.estimatedRecovery || '').trim(),
      updatedAt: String(src.updatedAt || '').trim(),
      updatedBy: String(src.updatedBy || '').trim()
    };
  },

  isAnyMaintenanceActive: function (raw) {
    const s = this.normalizeServiceStatus(raw);
    return !s.operatorServiceEnabled || !s.publicLookupEnabled;
  },

  buildAdminBannerSummary: function (raw) {
    const s = this.normalizeServiceStatus(raw);
    const disabledLabels = [];
    if (!s.operatorServiceEnabled) disabledLabels.push('Operator/Viewer: NONAKTIF');
    if (!s.publicLookupEnabled) disabledLabels.push('Cek NIP Publik: NONAKTIF');
    let text = 'Akun Administrator tetap memiliki akses penuh.';
    if (s.estimatedRecovery) {
      text += ' Estimasi aktif kembali: ' + s.estimatedRecovery + '.';
    }
    return {
      isMaintenance: disabledLabels.length > 0,
      disabledLabels: disabledLabels,
      text: text
    };
  }
};

function applyLoginScreenServiceNotice(rawStatus) {
  const s = ServiceStatusUiHelper.normalizeServiceStatus(rawStatus);
  $('#badge-login-public-maint').toggleClass('d-none', s.publicLookupEnabled);

  if (!s.operatorServiceEnabled) {
    $('#login-maintenance-notice-text').text(
      s.operatorMessage + ' Formulir masuk di bawah ini tetap aktif khusus bagi Administrator BKPSDM.'
    );
    if (s.estimatedRecovery) {
      $('#login-maintenance-recovery-text')
        .text('Estimasi aktif kembali: ' + s.estimatedRecovery)
        .removeClass('d-none');
    } else {
      $('#login-maintenance-recovery-text').text('').addClass('d-none');
    }
    $('#login-maintenance-notice').removeClass('d-none');
  } else {
    $('#login-maintenance-notice').addClass('d-none');
    $('#login-maintenance-recovery-text').text('').addClass('d-none');
  }
}

function refreshPublicServiceStatusForLogin() {
  if (typeof google === 'undefined' || !google.script || !google.script.run) return;
  google.script.run
    .withSuccessHandler(function (res) {
      if (res && typeof res === 'object') {
        applyLoginScreenServiceNotice(res);
      }
    })
    .withFailureHandler(function () {})
    .getServiceStatus();
}

function updateServiceSwitchBadge(selector, isEnabled) {
  const el = $(selector);
  if (!el.length) return;
  el.text(isEnabled ? 'AKTIF' : 'NONAKTIF')
    .removeClass('bg-success-subtle text-success border-success-subtle bg-danger-subtle text-danger border-danger-subtle')
    .addClass(
      isEnabled
        ? 'bg-success-subtle text-success border-success-subtle'
        : 'bg-danger-subtle text-danger border-danger-subtle'
    );
}

function renderAdminServiceStatusUI(rawStatus) {
  const s = ServiceStatusUiHelper.normalizeServiceStatus(rawStatus);
  AppState.serviceStatus = s;

  const isAdmin = Boolean(AppState.user && AppState.user.role === 'admin');
  const summary = ServiceStatusUiHelper.buildAdminBannerSummary(s);

  if (isAdmin && summary.isMaintenance) {
    const chipsHtml = summary.disabledLabels
      .map(lbl => '<span class="maint-chip-off"><i class="bi bi-pause-circle-fill" aria-hidden="true"></i>' + esc(lbl) + '</span>')
      .join('');
    $('#admin-maint-banner-chips').html(chipsHtml);
    $('#admin-maint-banner-desc').text(summary.text);
    $('#admin-maintenance-banner').removeClass('d-none');
  } else {
    $('#admin-maintenance-banner').addClass('d-none');
  }

  const dashBadge = $('#badge-dash-service-state');
  if (dashBadge.length) {
    dashBadge
      .text(summary.isMaintenance ? 'Pemeliharaan' : 'Normal')
      .removeClass('bg-success-subtle text-success border-success-subtle bg-warning-subtle text-warning-emphasis border-warning-subtle')
      .addClass(
        summary.isMaintenance
          ? 'bg-warning-subtle text-warning-emphasis border-warning-subtle'
          : 'bg-success-subtle text-success border-success-subtle'
      );
  }

  $('#switch-service-operator').prop('checked', s.operatorServiceEnabled);
  $('#switch-service-public').prop('checked', s.publicLookupEnabled);
  updateServiceSwitchBadge('#badge-state-operator', s.operatorServiceEnabled);
  updateServiceSwitchBadge('#badge-state-public', s.publicLookupEnabled);

  if (rawStatus && Object.prototype.hasOwnProperty.call(rawStatus, 'customMessage')) {
    $('#input-service-custom-msg').val(s.customMessage);
    $('#service-msg-counter').text(s.customMessage.length + '/400');
  }
  $('#input-service-recovery').val(s.estimatedRecovery);
  $('#btn-restore-all-services').toggleClass('d-none', !summary.isMaintenance);

  if (s.updatedAt) {
    const actor = s.updatedBy ? (' oleh @' + s.updatedBy) : '';
    $('#service-status-last-updated').text('Pembaruan terakhir: ' + s.updatedAt + actor);
  } else {
    $('#service-status-last-updated').text('Status bawaan: seluruh layanan aktif.');
  }
}

function showOperatorMaintenanceScreen(rawStatus, fallbackMsg) {
  hideLoading();
  try {
    if (typeof Swal !== 'undefined' && Swal.isVisible && Swal.isVisible()) {
      Swal.close();
    }
  } catch (e) {}

  try {
    if (typeof document !== 'undefined' && document.querySelectorAll) {
      document.querySelectorAll('.modal.show').forEach(function (modalEl) {
        if (typeof bootstrap !== 'undefined' && bootstrap.Modal) {
          const inst = bootstrap.Modal.getInstance(modalEl);
          if (inst) inst.hide();
        }
        modalEl.classList.remove('show');
      });
      document.querySelectorAll('.modal-backdrop').forEach(function (bd) {
        if (bd.parentNode) bd.parentNode.removeChild(bd);
      });
    }
  } catch (e) {}

  $('body').removeClass('sidebar-mobile-open modal-open').css('overflow', '');
  SafeStore.set('ASN_TOKEN', '');
  if (typeof AsnPhotoManager !== 'undefined') AsnPhotoManager.clearAll();
  AppState.token = null;
  AppState.user = null;

  const s = ServiceStatusUiHelper.normalizeServiceStatus(rawStatus);
  const msg = String((rawStatus && rawStatus.operatorMessage) || fallbackMsg || s.operatorMessage).trim();
  $('#operator-maint-message').text(msg || ServiceStatusUiHelper.DEFAULT_OPERATOR_MSG);

  if (s.estimatedRecovery) {
    $('#operator-maint-recovery').text(s.estimatedRecovery);
    $('#operator-maint-recovery-wrap').removeClass('d-none');
  } else {
    $('#operator-maint-recovery').text('-');
    $('#operator-maint-recovery-wrap').addClass('d-none');
  }

  applyLoginScreenServiceNotice(s);
  $('#app-section').addClass('d-none');
  $('#login-section').addClass('d-none');
  $('#operator-maintenance-section').removeClass('d-none');
}

if (typeof window !== 'undefined') {
  window.ServiceStatusUiHelper = ServiceStatusUiHelper;
  window.onGasServiceDisabled = function (err, _action) {
    showOperatorMaintenanceScreen(err && err.serviceStatus, err && err.message);
    return true;
  };
}

function showLoading(text = 'Memuat data...') {
  $('#loading-text').text(text);
  $('#loading-overlay').css('display', 'flex');
}

function hideLoading() {
  $('#loading-overlay').hide();
  $('#loading-slow-hint').addClass('d-none');
  $('#login-slow-hint').addClass('d-none');
  $('#login-mfa-slow-hint').addClass('d-none');
}

let spaBannerHideTimer = null;
function renderSpaNetworkBanner(isOnline) {
  if (typeof document === 'undefined') return;
  const banner = document.getElementById('network-status-banner');
  const txt = document.getElementById('network-status-text');
  if (!banner || !txt) return;
  if (spaBannerHideTimer) {
    clearTimeout(spaBannerHideTimer);
    spaBannerHideTimer = null;
  }
  const icon = banner.querySelector('i');
  if (!isOnline) {
    banner.classList.remove('d-none', 'is-online');
    banner.classList.add('is-offline');
    banner.setAttribute('role', 'alert');
    if (icon) icon.className = 'bi bi-wifi-off flex-shrink-0';
    txt.textContent = 'Koneksi internet perangkat terputus. Isian formulir Anda tetap aman di layar.';
  } else {
    banner.classList.remove('d-none', 'is-offline');
    banner.classList.add('is-online');
    banner.setAttribute('role', 'status');
    if (icon) icon.className = 'bi bi-wifi flex-shrink-0';
    txt.textContent = 'Koneksi internet tersambung kembali.';
    spaBannerHideTimer = setTimeout(function () {
      if (banner) banner.classList.add('d-none');
    }, 3200);
  }
}

if (typeof window !== 'undefined') {
  window.onGasNetworkChange = function (isOnline) {
    renderSpaNetworkBanner(Boolean(isOnline));
  };
  window.onGasSlowRequest = function (isSlow, action) {
    if (typeof document === 'undefined') return;
    const hint = document.getElementById('loading-slow-hint');
    if (hint) {
      hint.classList.toggle('d-none', !isSlow);
    }
    const isLoginAction = action === 'loginUser' || action === 'verifyAdminTotpLogin';
    const loginHint = document.getElementById('login-slow-hint');
    if (loginHint) {
      loginHint.classList.toggle('d-none', !(isSlow && isLoginAction));
    }
    const mfaHint = document.getElementById('login-mfa-slow-hint');
    if (mfaHint) {
      mfaHint.classList.toggle('d-none', !(isSlow && action === 'verifyAdminTotpLogin'));
    }
  };
  window.renderSpaNetworkBanner = renderSpaNetworkBanner;
}

/**
 * Memuat Logo Base64 dari Backend secara Asinkron (Bebas Blokir Iframe/CORS)
 */
function loadBrandLogo() {
  const cachedLogo = SafeStore.get('ASN_LOGO_B64');
  if (cachedLogo && cachedLogo.startsWith('data:image')) {
    applyBrandLogo(cachedLogo);
    return;
  }

  google.script.run
    .withSuccessHandler(function (base64Uri) {
      if (base64Uri && base64Uri.startsWith('data:image')) {
        SafeStore.set('ASN_LOGO_B64', base64Uri);
        applyBrandLogo(base64Uri);
      }
    })
    .withFailureHandler(function() { /* logo load gagal - abaikan */ })
    .getLogoBase64();
}

function applyBrandLogo(base64Uri) {
  $('#server-logo-data').val(base64Uri);
  $('.app-dynamic-logo').attr('src', base64Uri).removeClass('d-none');
  $('.app-fallback-icon').addClass('d-none');
}

function parseDateSmart(val) {
  if (!val) return null;
  if (val instanceof Date && !isNaN(val)) return val;
  const s = String(val).trim();
  if (!s || s === '-' || s.toLowerCase() === 'null') return null;

  if (/^\d{4}[-/]\d{1,2}[-/]\d{1,2}$/.test(s)) {
    const parts = s.split(/[-/]/);
    const d = new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10));
    return isNaN(d) ? null : d;
  }
  if (/^\d{1,2}[-/]\d{1,2}[-/]\d{4}$/.test(s)) {
    const parts = s.split(/[-/]/);
    const d = new Date(parseInt(parts[2], 10), parseInt(parts[1], 10) - 1, parseInt(parts[0], 10));
    return isNaN(d) ? null : d;
  }
  const d = new Date(s);
  return isNaN(d) ? null : d;
}

function saveBlobCompat(blob, fileName) {
  if (window.AndroidBridge && typeof window.AndroidBridge.saveFile === 'function') {
    const reader = new FileReader();
    reader.onload = function () {
      const resultStr = String(reader.result || '');
      const base64 = resultStr.indexOf(',') !== -1 ? resultStr.split(',')[1] : '';
      if (!base64) {
        Swal.fire('Gagal', 'Data file kosong dan tidak dapat disimpan.', 'error');
        return;
      }
      const ext = String(fileName || '').split('.').pop().toLowerCase();
      const fallbackMime = ext === 'pdf'
        ? 'application/pdf'
        : (ext === 'xlsx'
          ? 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
          : (ext === 'csv'
            ? 'text/csv'
            : (ext === 'txt' ? 'text/plain' : 'application/octet-stream')));
      const cleanMime = (blob && blob.type) ? String(blob.type).split(';')[0].trim() : fallbackMime;
      try {
        window.AndroidBridge.saveFile(fileName, cleanMime || fallbackMime, base64);
      } catch (e) {
        Swal.fire('Gagal', 'Tidak dapat menyimpan file: ' + e.message, 'error');
      }
    };
    reader.onerror = function () {
      Swal.fire('Gagal', 'Gagal membaca data file.', 'error');
    };
    reader.readAsDataURL(blob);
  } else {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
  }
}

function buildTimestampSlug() {
  const d = new Date();
  const pad = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}_${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
}

const TotpUiHelper = {
  formatSecretForDisplay: function (secretBase32) {
    const clean = String(secretBase32 == null ? '' : secretBase32)
      .replace(/[\s=-]+/g, '')
      .toUpperCase();
    if (!clean) return '';
    const groups = [];
    for (let i = 0; i < clean.length; i += 4) {
      groups.push(clean.slice(i, i + 4));
    }
    return groups.join(' ');
  },

  normalizeOtpInput: function (raw, isRecovery) {
    const s = String(raw == null ? '' : raw);
    if (isRecovery) {
      return s.replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, 8);
    }
    return s.replace(/\D/g, '').slice(0, 6);
  },

  formatRecoveryInputDisplay: function (raw) {
    const clean = this.normalizeOtpInput(raw, true);
    return clean.length > 4 ? clean.slice(0, 4) + '-' + clean.slice(4) : clean;
  },

  isValidOtpAuthUri: function (uri) {
    const s = String(uri == null ? '' : uri).trim();
    return /^otpauth:\/\/totp\/[^\s]+$/i.test(s) && /[?&]secret=[A-Z2-7]{16,}/i.test(s);
  },

  // Render QR Code locally on Canvas without any external network call.
  renderOtpAuthQrToCanvas: function (canvasEl, otpauthUri) {
    if (!canvasEl || typeof canvasEl.getContext !== 'function' || !this.isValidOtpAuthUri(otpauthUri)) {
      return false;
    }
    const qrcodeFn =
      (typeof window !== 'undefined' && typeof window.qrcode === 'function' && window.qrcode) ||
      (typeof qrcode === 'function' ? qrcode : null);
    if (typeof qrcodeFn !== 'function') {
      return false;
    }
    try {
      const qr = qrcodeFn(0, 'M');
      qr.addData(String(otpauthUri).trim(), 'Byte');
      qr.make();

      const moduleCount = qr.getModuleCount();
      const quietModules = 3;
      const totalModules = moduleCount + quietModules * 2;
      const cellSize = Math.max(4, Math.floor(220 / totalModules));
      const canvasSize = totalModules * cellSize;

      canvasEl.width = canvasSize;
      canvasEl.height = canvasSize;
      const ctx = canvasEl.getContext('2d');
      ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvasSize, canvasSize);

      ctx.fillStyle = '#0c1f1a';
      for (let r = 0; r < moduleCount; r++) {
        for (let c = 0; c < moduleCount; c++) {
          if (qr.isDark(r, c)) {
            ctx.fillRect(
              (c + quietModules) * cellSize,
              (r + quietModules) * cellSize,
              cellSize,
              cellSize
            );
          }
        }
      }
      return true;
    } catch (e) {
      return false;
    }
  },

  buildRecoveryCodesTxtContent: function (username, codes, generatedAtText) {
    const list = Array.isArray(codes) ? codes : [];
    const ts = String(generatedAtText || new Date().toLocaleString('id-ID')).trim();
    const lines = [
      'KODE CADANGAN 2FA ADMINISTRATOR - BANK DATA ASN',
      'BKPSDM KABUPATEN LEBONG',
      '====================================================',
      'Akun Administrator : @' + String(username || 'admin').trim(),
      'Waktu Penerbitan   : ' + ts,
      '',
      'PENTING:',
      '1. Setiap kode cadangan di bawah ini hanya berlaku SATU KALI pakai.',
      '2. Gunakan kode ini apabila ponsel atau aplikasi autentikator Anda hilang atau rusak.',
      '3. Simpan berkas ini di tempat aman dan rahasia, jangan bagikan kepada siapa pun.',
      '',
      'DAFTAR ' + list.length + ' KODE CADANGAN:',
    ];
    for (let i = 0; i < list.length; i++) {
      lines.push((i + 1) + '. ' + String(list[i] || '').trim());
    }
    lines.push('====================================================');
    return lines.join('\r\n');
  },

  copyTextCompat: function (text) {
    const str = String(text == null ? '' : text);
    if (!str) return Promise.resolve(false);
    if (
      typeof navigator !== 'undefined' &&
      navigator.clipboard &&
      typeof navigator.clipboard.writeText === 'function'
    ) {
      return navigator.clipboard
        .writeText(str)
        .then(function () { return true; })
        .catch(function () { return TotpUiHelper._fallbackExecCopy(str); });
    }
    return Promise.resolve(this._fallbackExecCopy(str));
  },

  _fallbackExecCopy: function (str) {
    try {
      if (typeof document === 'undefined' || !document.createElement || !document.body) {
        return false;
      }
      const ta = document.createElement('textarea');
      ta.value = str;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      ta.style.left = '-9999px';
      document.body.appendChild(ta);
      ta.select();
      const ok = Boolean(document.execCommand && document.execCommand('copy'));
      document.body.removeChild(ta);
      return ok;
    } catch (e) {
      return false;
    }
  },

  clearSensitiveDom: function () {
    $('#totp-manual-secret').text('-');
    $('#totp-setup-confirm-code').val('');
    $('#totp-regen-password, #totp-regen-code').val('');
    $('#totp-disable-password, #totp-disable-code').val('');
    $('#totp-recovery-codes-grid').empty();
    $('#totp-panel-regenerate, #totp-panel-disable').addClass('d-none');
    $('#btn-show-regen-panel, #btn-show-disable-panel').attr('aria-expanded', 'false');
    if (typeof document !== 'undefined' && document.getElementById) {
      const canvas = document.getElementById('totp-qr-canvas');
      if (canvas && typeof canvas.getContext === 'function') {
        const ctx = canvas.getContext('2d');
        if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    }
  }
};

if (typeof window !== 'undefined') {
  window.TotpUiHelper = TotpUiHelper;
}

/**
 * ========================================================================
 * SINKRONISASI DATA & RENDER ANTARMUKA
 * ========================================================================
 */
const SYSTEM_TECHNICAL_ASN_KEYS = [
  'tmt_pangkat_terakhir',
  'tmt_jabatan_terakhir',
  'tmt_kgb_terakhir',
  'mkg_tahun',
  'mkg_bulan',
  'tahun_tunda_kgb',
  'jenjang_jf',
  'angka_kredit_kumulatif',
  'predikat_kinerja',
  'kinerja_2thn_status',
  'tingkat_potensial',
  'status_disiplin',
  'gaji_pokok_terakhir',
  'foto_file_id',
  'verifikasi_status',
  'verifikasi_oleh',
  'verifikasi_pada',
  'verifikasi_catatan'
];

function extractAsnInitials(rawName) {
  let clean = String(rawName || '').trim();
  if (!clean) return 'ASN';

  const commaIdx = clean.indexOf(',');
  if (commaIdx !== -1) {
    clean = clean.substring(0, commaIdx).trim();
  }

  const frontTitlePattern = /^(?:prof\.?|drg\.?|drs\.?|dra\.?|dr\.?|ir\.?|k\.?h\.?|hj\.?|h\.?|ns\.?|apt\.?)\s+/i;
  let stripped = clean;
  let guard = 0;
  while (guard < 6 && frontTitlePattern.test(stripped)) {
    stripped = stripped.replace(frontTitlePattern, '').trim();
    guard++;
  }

  const target = stripped || clean;
  const letters = target
    .split(/\s+/)
    .map(function (w) {
      return w.replace(/[^A-Za-z0-9]/g, '').charAt(0);
    })
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase();

  return letters || 'ASN';
}

function filterBiodataCustomEntries(customFields) {
  if (!customFields || typeof customFields !== 'object') return [];
  const hiddenSet = new Set(SYSTEM_TECHNICAL_ASN_KEYS);
  hiddenSet.add('foto_file_id');
  hiddenSet.add('verifikasi_status');
  hiddenSet.add('verifikasi_oleh');
  hiddenSet.add('verifikasi_pada');
  hiddenSet.add('verifikasi_catatan');
  return Object.entries(customFields).filter(function (entry) {
    const key = String(entry[0] || '').trim();
    const val = String(entry[1] == null ? '' : entry[1]).trim();
    if (!key || hiddenSet.has(key)) return false;
    return Boolean(val && val !== '-');
  });
}

const GovernanceUiHelper = {
  normalizeVerificationStatus: function (raw) {
    const clean = String(raw == null ? '' : raw).trim().toLowerCase();
    if (clean === 'perlu verifikasi') return 'Perlu Verifikasi';
    return 'Terverifikasi';
  },

  formatVerificationBadgeHtml: function (item) {
    const cf = (item && item.custom_fields && typeof item.custom_fields === 'object') ? item.custom_fields : {};
    const rawStatus = (item && item.verifikasi_status !== undefined && item.verifikasi_status !== '')
      ? item.verifikasi_status
      : cf.verifikasi_status;
    const status = this.normalizeVerificationStatus(rawStatus);
    const oleh = String((item && item.verifikasi_oleh) || cf.verifikasi_oleh || '').trim();
    const pada = String((item && item.verifikasi_pada) || cf.verifikasi_pada || '').trim();
    const catatan = String((item && item.verifikasi_catatan) || cf.verifikasi_catatan || '').trim();

    const safeEsc = typeof esc === 'function'
      ? esc
      : function (v) { return String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); };

    if (status === 'Perlu Verifikasi') {
      const tipParts = ['Menunggu verifikasi Admin BKPSDM'];
      if (catatan) tipParts.push('Catatan: ' + catatan);
      return '<span class="badge badge-verif badge-verif-pending" title="' + safeEsc(tipParts.join(' | ')) + '">' +
        '<i class="bi bi-hourglass-split me-1" aria-hidden="true"></i>Perlu Verifikasi</span>';
    }

    const tipParts = ['Data terverifikasi BKPSDM'];
    if (oleh) tipParts.push('Oleh: ' + oleh);
    if (pada) tipParts.push('Pada: ' + pada);
    if (catatan) tipParts.push('Catatan: ' + catatan);
    return '<span class="badge badge-verif badge-verif-verified" title="' + safeEsc(tipParts.join(' | ')) + '">' +
      '<i class="bi bi-patch-check-fill me-1" aria-hidden="true"></i>Terverifikasi</span>';
  },

  formatMutasiStatusBadgeHtml: function (rawStatus) {
    const clean = String(rawStatus || '').trim();
    const safeEsc = typeof esc === 'function'
      ? esc
      : function (v) { return String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); };
    if (clean === 'Disetujui') {
      return '<span class="badge badge-mutasi badge-mutasi-approved"><i class="bi bi-check-circle-fill me-1" aria-hidden="true"></i>Disetujui</span>';
    }
    if (clean === 'Ditolak') {
      return '<span class="badge badge-mutasi badge-mutasi-rejected"><i class="bi bi-x-circle-fill me-1" aria-hidden="true"></i>Ditolak</span>';
    }
    if (clean === 'Dibatalkan') {
      return '<span class="badge badge-mutasi badge-mutasi-cancelled"><i class="bi bi-slash-circle me-1" aria-hidden="true"></i>Dibatalkan</span>';
    }
    if (clean === 'Menunggu' || !clean) {
      return '<span class="badge badge-mutasi badge-mutasi-pending"><i class="bi bi-clock-history me-1" aria-hidden="true"></i>Menunggu</span>';
    }
    return '<span class="badge badge-mutasi badge-mutasi-cancelled">' + safeEsc(clean) + '</span>';
  },

  countVerificationStats: function (rows) {
    const list = Array.isArray(rows) ? rows : [];
    let verified = 0;
    let pending = 0;
    for (let i = 0; i < list.length; i++) {
      const item = list[i];
      if (!item || typeof item !== 'object') continue;
      const cf = (item.custom_fields && typeof item.custom_fields === 'object') ? item.custom_fields : {};
      const raw = (item.verifikasi_status !== undefined && item.verifikasi_status !== '') ? item.verifikasi_status : cf.verifikasi_status;
      if (this.normalizeVerificationStatus(raw) === 'Perlu Verifikasi') {
        pending++;
      } else {
        verified++;
      }
    }
    return { total: verified + pending, verified: verified, pending: pending };
  },

  computeMutasiQueueSummary: function (items) {
    const list = Array.isArray(items) ? items : [];
    const summary = { total: 0, menunggu: 0, disetujui: 0, ditolak: 0, dibatalkan: 0 };
    for (let i = 0; i < list.length; i++) {
      const it = list[i];
      if (!it || typeof it !== 'object') continue;
      summary.total++;
      const st = String(it.status || '').trim();
      if (st === 'Disetujui') summary.disetujui++;
      else if (st === 'Ditolak') summary.ditolak++;
      else if (st === 'Dibatalkan') summary.dibatalkan++;
      else summary.menunggu++;
    }
    return summary;
  }
};

const ASN_PHOTO_SESSION_KEY = 'ASN_PHOTO_CACHE_V1';
const ASN_PHOTO_SESSION_MAX_ITEMS = 36;

const AsnPhotoManager = {
  _memCache: new Map(),
  _sessionLoaded: false,
  _pendingNipToFileId: new Map(),
  _inFlightNips: new Set(),
  _debounceTimer: null,

  _ensureSessionLoaded: function () {
    if (this._sessionLoaded) return;
    this._sessionLoaded = true;
    try {
      const raw = SafeStore.get(ASN_PHOTO_SESSION_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        for (let i = 0; i < parsed.length; i++) {
          const pair = parsed[i];
          if (Array.isArray(pair) && pair[0] && typeof pair[1] === 'string' && pair[1].indexOf('data:image/') === 0) {
            this._memCache.set(String(pair[0]), pair[1]);
          }
        }
      }
    } catch (e) {}
  },

  _persistSessionSafe: function () {
    try {
      const entries = Array.from(this._memCache.entries()).slice(-ASN_PHOTO_SESSION_MAX_ITEMS);
      SafeStore.set(ASN_PHOTO_SESSION_KEY, JSON.stringify(entries));
    } catch (e) {}
  },

  getItemPhotoId: function (item) {
    if (!item || typeof item !== 'object') return '';
    return String(item.foto_file_id || (item.custom_fields && item.custom_fields.foto_file_id) || '').trim();
  },

  getCached: function (fotoFileId) {
    const fid = String(fotoFileId || '').trim();
    if (!fid) return '';
    this._ensureSessionLoaded();
    return this._memCache.get(fid) || '';
  },

  putCached: function (fotoFileId, dataUrl) {
    const fid = String(fotoFileId || '').trim();
    const uri = String(dataUrl || '').trim();
    if (!fid || uri.indexOf('data:image/') !== 0) return;
    this._ensureSessionLoaded();
    if (this._memCache.has(fid)) {
      this._memCache.delete(fid);
    }
    this._memCache.set(fid, uri);
    if (this._memCache.size > 120) {
      const oldestKey = this._memCache.keys().next().value;
      if (oldestKey) this._memCache.delete(oldestKey);
    }
    this._persistSessionSafe();
  },

  removeCached: function (fotoFileId) {
    const fid = String(fotoFileId || '').trim();
    if (!fid) return;
    this._ensureSessionLoaded();
    if (this._memCache.delete(fid)) {
      this._persistSessionSafe();
    }
  },

  clearAll: function () {
    this._memCache.clear();
    this._pendingNipToFileId.clear();
    this._inFlightNips.clear();
    if (this._debounceTimer) {
      clearTimeout(this._debounceTimer);
      this._debounceTimer = null;
    }
    SafeStore.set(ASN_PHOTO_SESSION_KEY, '');
  },

  renderAvatarHtml: function (item, sizeVariant) {
    const size = sizeVariant === 'lg' ? 'lg' : (sizeVariant === 'md' ? 'md' : 'sm');
    const px = size === 'lg' ? 64 : (size === 'md' ? 36 : 32);
    const initials = extractAsnInitials(item && item.nama);
    const nip = String((item && item.nip) || '').replace(/\D/g, '');
    const fotoId = this.getItemPhotoId(item);
    const altText = 'Foto ' + String((item && item.nama) || 'ASN').trim();

    if (!fotoId) {
      return '<span class="asn-avatar asn-avatar-' + size + '">'
        + '<span class="asn-avatar-initials">' + esc(initials) + '</span>'
        + '</span>';
    }

    const cachedUri = this.getCached(fotoId);
    if (cachedUri) {
      return '<span class="asn-avatar asn-avatar-' + size + ' has-photo" data-photo-nip="' + esc(nip) + '" data-photo-id="' + esc(fotoId) + '" data-photo-px="' + px + '" data-photo-alt="' + esc(altText) + '">'
        + '<span class="asn-avatar-initials">' + esc(initials) + '</span>'
        + '<img src="' + esc(cachedUri) + '" alt="' + esc(altText) + '" width="' + px + '" height="' + px + '" class="asn-avatar-img" decoding="async">'
        + '</span>';
    }

    return '<span class="asn-avatar asn-avatar-' + size + '" data-photo-nip="' + esc(nip) + '" data-photo-id="' + esc(fotoId) + '" data-photo-px="' + px + '" data-photo-alt="' + esc(altText) + '" data-photo-pending="1">'
      + '<span class="asn-avatar-initials">' + esc(initials) + '</span>'
      + '</span>';
  },

  applyPhotoToElement: function (el, dataUrl) {
    if (!el || !dataUrl || String(dataUrl).indexOf('data:image/') !== 0) return;
    el.removeAttribute('data-photo-pending');
    const existingImg = el.querySelector ? el.querySelector('img.asn-avatar-img') : null;
    if (existingImg) {
      if (existingImg.getAttribute('src') !== dataUrl) {
        existingImg.setAttribute('src', dataUrl);
      }
      el.classList.add('has-photo');
      return;
    }
    if (typeof document === 'undefined' || !document.createElement) return;
    const px = parseInt(el.getAttribute('data-photo-px') || '32', 10) || 32;
    const img = document.createElement('img');
    img.className = 'asn-avatar-img';
    img.width = px;
    img.height = px;
    img.alt = el.getAttribute('data-photo-alt') || 'Foto ASN';
    img.decoding = 'async';
    img.onerror = function () {
      if (img.parentNode) img.parentNode.removeChild(img);
      el.classList.remove('has-photo');
    };
    img.src = dataUrl;
    el.appendChild(img);
    el.classList.add('has-photo');
  },

  hydrateVisibleAvatars: function (rootEl) {
    if (typeof document === 'undefined' || !document.querySelectorAll) return;
    const scope = rootEl && rootEl.querySelectorAll ? rootEl : document;
    const nodes = scope.querySelectorAll('[data-photo-id]');
    if (!nodes || nodes.length === 0) return;

    let hasMiss = false;
    for (let i = 0; i < nodes.length; i++) {
      const el = nodes[i];
      const fid = String(el.getAttribute('data-photo-id') || '').trim();
      const nip = String(el.getAttribute('data-photo-nip') || '').replace(/\D/g, '');
      if (!fid) continue;
      const hit = this.getCached(fid);
      if (hit) {
        this.applyPhotoToElement(el, hit);
      } else if (nip.length === 18 && !this._inFlightNips.has(nip)) {
        this._pendingNipToFileId.set(nip, fid);
        hasMiss = true;
      }
    }

    if (hasMiss && AppState.token && typeof google !== 'undefined' && google.script && google.script.run) {
      this._scheduleBatchFlush();
    }
  },

  _scheduleBatchFlush: function () {
    if (this._debounceTimer) return;
    const self = this;
    this._debounceTimer = setTimeout(function () {
      self._debounceTimer = null;
      self._flushPendingBatches();
    }, 60);
  },

  _flushPendingBatches: function () {
    if (!AppState.token || this._pendingNipToFileId.size === 0) return;
    const entries = Array.from(this._pendingNipToFileId.entries());
    this._pendingNipToFileId.clear();

    const chunkSize = 25;
    for (let i = 0; i < entries.length; i += chunkSize) {
      const slice = entries.slice(i, i + chunkSize);
      const nipBatch = [];
      const localMap = {};
      for (let j = 0; j < slice.length; j++) {
        const nip = slice[j][0];
        const fid = slice[j][1];
        if (this._inFlightNips.has(nip)) continue;
        this._inFlightNips.add(nip);
        nipBatch.push(nip);
        localMap[nip] = fid;
      }
      if (nipBatch.length === 0) continue;

      const self = this;
      google.script.run
        .withSuccessHandler(function (res) {
          for (let k = 0; k < nipBatch.length; k++) {
            self._inFlightNips.delete(nipBatch[k]);
          }
          const photos = (res && res.photos) || {};
          Object.keys(photos).forEach(function (nipKey) {
            const uri = photos[nipKey];
            const fid = localMap[nipKey];
            if (!fid || !uri || String(uri).indexOf('data:image/') !== 0) return;
            self.putCached(fid, uri);
            if (typeof document !== 'undefined' && document.querySelectorAll) {
              const targets = document.querySelectorAll('[data-photo-id="' + fid.replace(/"/g, '') + '"]');
              for (let t = 0; t < targets.length; t++) {
                self.applyPhotoToElement(targets[t], uri);
              }
            }
          });
        })
        .withFailureHandler(function () {
          for (let k = 0; k < nipBatch.length; k++) {
            self._inFlightNips.delete(nipBatch[k]);
          }
        })
        .getAsnPhotosBatch(AppState.token, nipBatch);
    }
  },

  ensurePhotoByItem: function (item) {
    const self = this;
    return new Promise(function (resolve) {
      if (!item || item._skipPhoto) {
        resolve('');
        return;
      }
      if (item._stagedPhotoDataUrl && String(item._stagedPhotoDataUrl).indexOf('data:image/') === 0) {
        resolve(item._stagedPhotoDataUrl);
        return;
      }
      const fid = self.getItemPhotoId(item);
      const cleanNip = String(item.nip || '').replace(/\D/g, '');
      if (!fid || cleanNip.length !== 18) {
        resolve('');
        return;
      }
      const cached = self.getCached(fid);
      if (cached) {
        resolve(cached);
        return;
      }
      if (!AppState.token || typeof google === 'undefined' || !google.script || !google.script.run) {
        resolve('');
        return;
      }
      let settled = false;
      const done = function (uri) {
        if (settled) return;
        settled = true;
        resolve(uri || '');
      };
      const timer = setTimeout(function () { done(''); }, 12000);
      google.script.run
        .withSuccessHandler(function (res) {
          clearTimeout(timer);
          const uri = (res && res.dataUrl) || '';
          if (uri && uri.indexOf('data:image/') === 0) {
            self.putCached(fid, uri);
            done(uri);
          } else {
            done('');
          }
        })
        .withFailureHandler(function () {
          clearTimeout(timer);
          done('');
        })
        .getAsnPhotoDataUrl(AppState.token, cleanNip);
    });
  },

  compressImageFile: function (file) {
    return new Promise(function (resolve, reject) {
      if (!file) {
        reject(new Error('Berkas foto belum dipilih.'));
        return;
      }
      const mime = String(file.type || '').toLowerCase();
      const name = String(file.name || '').toLowerCase();
      const isAllowedMime = !mime || /^image\/(jpeg|jpg|png|webp)$/i.test(mime);
      const isAllowedExt = !name || /\.(jpg|jpeg|png|webp)$/i.test(name);
      if ((mime && !isAllowedMime) || (!mime && !isAllowedExt)) {
        reject(new Error('Format gambar tidak didukung. Pilih foto berformat JPG, PNG, atau WebP.'));
        return;
      }
      if (file.size > 15 * 1024 * 1024) {
        reject(new Error('Ukuran foto mentah melebihi 15 MB. Pilih foto dengan resolusi lebih kecil.'));
        return;
      }

      const reader = new FileReader();
      reader.onerror = function () {
        reject(new Error('Gagal membaca berkas foto dari perangkat.'));
      };
      reader.onload = function (evt) {
        const srcDataUrl = String((evt && evt.target && evt.target.result) || '');
        if (!srcDataUrl) {
          reject(new Error('Data gambar kosong atau tidak dapat dibaca.'));
          return;
        }
        const img = new Image();
        img.onerror = function () {
          reject(new Error('Berkas yang dipilih bukan gambar valid atau rusak.'));
        };
        img.onload = function () {
          try {
            const natW = img.naturalWidth || img.width || 0;
            const natH = img.naturalHeight || img.height || 0;
            if (natW < 16 || natH < 16) {
              reject(new Error('Dimensi foto terlalu kecil (minimal 16x16 piksel).'));
              return;
            }
            const maxDim = 400;
            const scale = Math.min(1, maxDim / Math.max(natW, natH));
            const targetW = Math.max(1, Math.round(natW * scale));
            const targetH = Math.max(1, Math.round(natH * scale));

            const canvas = document.createElement('canvas');
            canvas.width = targetW;
            canvas.height = targetH;
            const ctx = canvas.getContext('2d');
            // Isi latar putih agar PNG/WebP transparan tidak berubah menjadi hitam pada JPEG
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, targetW, targetH);
            ctx.imageSmoothingEnabled = true;
            if ('imageSmoothingQuality' in ctx) {
              ctx.imageSmoothingQuality = 'high';
            }
            ctx.drawImage(img, 0, 0, targetW, targetH);

            const qualitySteps = [0.84, 0.74, 0.64, 0.52, 0.42];
            let chosenDataUrl = '';
            let chosenBase64 = '';
            let chosenBytes = 0;

            for (let q = 0; q < qualitySteps.length; q++) {
              const candidate = canvas.toDataURL('image/jpeg', qualitySteps[q]);
              const b64 = candidate.indexOf(',') !== -1 ? candidate.split(',')[1] : '';
              const approxBytes = Math.floor((b64.length * 3) / 4);
              chosenDataUrl = candidate;
              chosenBase64 = b64;
              chosenBytes = approxBytes;
              if (approxBytes <= 92000 && candidate.length < 94000) {
                break;
              }
            }

            if (!chosenBase64 || chosenBytes > 153600) {
              reject(new Error('Hasil kompresi foto masih melebihi batas 150 KB. Gunakan foto lain yang lebih sederhana.'));
              return;
            }

            resolve({
              dataUrl: chosenDataUrl,
              base64: chosenBase64,
              mime: 'image/jpeg',
              fileName: 'foto_profil.jpg',
              width: targetW,
              height: targetH,
              sizeBytes: chosenBytes,
              sizeKb: Math.max(1, Math.round(chosenBytes / 1024))
            });
          } catch (err) {
            reject(new Error('Gagal memproses kompresi foto: ' + (err && err.message ? err.message : String(err))));
          }
        };
        img.src = srcDataUrl;
      };
      reader.readAsDataURL(file);
    });
  },

  cropDataUrlForPdfPasfoto: function (dataUrl, targetW, targetH) {
    const outW = targetW || 300;
    const outH = targetH || 400;
    return new Promise(function (resolve) {
      if (!dataUrl || String(dataUrl).indexOf('data:image/') !== 0 || typeof Image === 'undefined' || typeof document === 'undefined') {
        resolve('');
        return;
      }
      const img = new Image();
      let settled = false;
      const finish = function (res) {
        if (settled) return;
        settled = true;
        resolve(res || '');
      };
      const timer = setTimeout(function () { finish(dataUrl); }, 2500);
      img.onerror = function () {
        clearTimeout(timer);
        finish('');
      };
      img.onload = function () {
        clearTimeout(timer);
        try {
          const srcW = img.naturalWidth || img.width || outW;
          const srcH = img.naturalHeight || img.height || outH;
          const targetAspect = outW / outH;
          const srcAspect = srcW / srcH;
          let sx = 0;
          let sy = 0;
          let sw = srcW;
          let sh = srcH;
          if (srcAspect > targetAspect) {
            sh = srcH;
            sw = srcH * targetAspect;
            sx = (srcW - sw) / 2;
          } else if (srcAspect < targetAspect) {
            sw = srcW;
            sh = srcW / targetAspect;
            sy = (srcH - sh) * 0.20;
          }
          const canvas = document.createElement('canvas');
          canvas.width = outW;
          canvas.height = outH;
          const ctx = canvas.getContext('2d');
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, outW, outH);
          ctx.imageSmoothingEnabled = true;
          if ('imageSmoothingQuality' in ctx) {
            ctx.imageSmoothingQuality = 'high';
          }
          ctx.drawImage(img, sx, sy, sw, sh, 0, 0, outW, outH);
          finish(canvas.toDataURL('image/jpeg', 0.88));
        } catch (e) {
          finish(dataUrl);
        }
      };
      img.src = dataUrl;
    });
  }
};

if (typeof window !== 'undefined') {
  window.extractAsnInitials = extractAsnInitials;
  window.filterBiodataCustomEntries = filterBiodataCustomEntries;
  window.AsnPhotoManager = AsnPhotoManager;
  window.GovernanceUiHelper = GovernanceUiHelper;
}

function unpackCompactAsnData(compact) {
  if (!compact || !Array.isArray(compact.rows)) return [];
  const baseKeys = compact.baseKeys || [];
  const customKeys = compact.customKeys || [];
  const baseLen = baseKeys.length;
  const customLen = customKeys.length;
  const rows = compact.rows;
  const out = new Array(rows.length);
  const canMigrateBox = typeof BknRulesEngine !== 'undefined' && typeof BknRulesEngine.migrateLegacyTipeBoxLabel === 'function';

  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    const obj = { custom_fields: {} };
    for (let b = 0; b < baseLen; b++) {
      obj[baseKeys[b]] = r[b] !== undefined && r[b] !== null ? r[b] : '';
    }
    for (let c = 0; c < customLen; c++) {
      obj.custom_fields[customKeys[c]] = r[baseLen + c] !== undefined && r[baseLen + c] !== null ? r[baseLen + c] : '';
    }
    obj.foto_file_id = String((obj.custom_fields && obj.custom_fields.foto_file_id) || '').trim();
    obj.verifikasi_status = GovernanceUiHelper.normalizeVerificationStatus(obj.custom_fields && obj.custom_fields.verifikasi_status);
    obj.verifikasi_oleh = String((obj.custom_fields && obj.custom_fields.verifikasi_oleh) || '').trim();
    obj.verifikasi_pada = String((obj.custom_fields && obj.custom_fields.verifikasi_pada) || '').trim();
    obj.verifikasi_catatan = String((obj.custom_fields && obj.custom_fields.verifikasi_catatan) || '').trim();
    if (canMigrateBox && obj.tipe_box) {
      obj.tipe_box = BknRulesEngine.migrateLegacyTipeBoxLabel(obj.tipe_box);
    }
    out[i] = obj;
  }
  return out;
}

function loadAllApplicationData(isSilentRestore) {
  const appVisible = !$('#app-section').hasClass('d-none');
  if (appVisible) {
    $('#view-dashboard').addClass('is-loading-dashboard');
  }
  showLoading('Menyinkronkan basis data ASN...');
  google.script.run
    .withSuccessHandler(function (res) {
      hideLoading();
      $('#view-dashboard').removeClass('is-loading-dashboard');
      AppState.user = res.user;
      AppState.asnList = res.asnCompact
        ? unpackCompactAsnData(res.asnCompact)
        : (res.asnList || []);
      AppState.usersList = res.usersList || [];
      AppState.master = res.master || { pangkat_golongan: [], eselon: [], opd: [], tipe_box: [] };
      AppState.webAppUrl = res.webAppUrl || '';
      AppState.trashCount = Number(res.trashCount || 0);
      AppState.mutasiPendingCount = Number(res.mutasiPendingCount || 0);
      AppState.reportSignatory = res.reportSignatory || null;
      AppState.bknRules = res.bknRules || null;
      if (
        AppState.bknRules &&
        AppState.bknRules.meta &&
        typeof BknRulesEngine !== 'undefined' &&
        BknRulesEngine.RULES &&
        BknRulesEngine.RULES.meta &&
        AppState.bknRules.meta.rulesHash !== BknRulesEngine.RULES.meta.rulesHash
      ) {
        console.warn(
          '[BKN Rules Parity] Versi aturan backend GAS (' +
            AppState.bknRules.meta.rulesHash.slice(0, 8) +
            ') berbeda dengan frontend (' +
            BknRulesEngine.RULES.meta.rulesHash.slice(0, 8) +
            '). Perbarui deployment GAS agar sinkron.'
        );
      }
      AppState.eArsipCounts = res.eArsipCounts || {};
      AppState.serviceStatus = res.serviceStatus || null;
      $('#badge-trash-count').text(AppState.trashCount);

      applyRoleUI();
      renderAdminServiceStatusUI(AppState.serviceStatus);
      $('#operator-maintenance-section').addClass('d-none');
      $('#login-section').addClass('d-none');
      $('#app-section').removeClass('d-none');

      try { renderDashboard(); } catch (e) { console.error('Error renderDashboard:', e); }
      try { populateFilterDropdowns(); } catch (e) { console.error('Error populateFilterDropdowns:', e); }
      try { renderAsnTable(); } catch (e) { console.error('Error renderAsnTable:', e); }

      if (AppState.user.role === 'admin') {
        try { renderMasterRefSection(); } catch (e) { console.error('Error renderMasterRefSection:', e); }
        try { renderUsersManagementTable(); } catch (e) { console.error('Error renderUsersManagementTable:', e); }
      }
    })
    .withFailureHandler(function (err) {
      hideLoading();
      $('#view-dashboard').removeClass('is-loading-dashboard');
      if (err && err.code === 'SERVICE_DISABLED') {
        showOperatorMaintenanceScreen(err.serviceStatus, err.message);
        return;
      }
      if (err && err.code === 'PASSWORD_CHANGE_REQUIRED') {
        if (typeof window.openEnforcedPasswordModal === 'function') {
          window.openEnforcedPasswordModal('');
        }
        return;
      }
      if (err && err.isNetworkError) {
        if (typeof Swal !== 'undefined') {
          Swal.fire({
            icon: 'warning',
            title: err.code === 'NETWORK_OFFLINE' ? 'Perangkat Sedang Offline' : 'Gangguan Koneksi ke Server',
            text: err.message || 'Gagal memuat data dari server BKPSDM. Sesi Anda tetap dipertahankan.',
            showCancelButton: true,
            confirmButtonColor: getSwalTone('primary'),
            confirmButtonText: '<i class="bi bi-arrow-clockwise me-1"></i> Coba Lagi',
            cancelButtonText: 'Ke Halaman Login',
            allowOutsideClick: false
          }).then(function (r) {
            if (r.isConfirmed) {
              loadAllApplicationData(isSilentRestore);
            } else if (r.dismiss === Swal.DismissReason.cancel) {
              SafeStore.set('ASN_TOKEN', '');
              switchToLoginScreen();
            }
          });
        }
        return;
      }
      SafeStore.set('ASN_TOKEN', '');
      if (!isSilentRestore) {
        Swal.fire('Sesi Berakhir', err.message, 'info');
      }
      switchToLoginScreen();
    })
    .getAppData(AppState.token);
}

function switchToLoginScreen() {
  hideLoading();
  if (typeof AsnPhotoManager !== 'undefined') AsnPhotoManager.clearAll();
  if (typeof TotpUiHelper !== 'undefined' && typeof TotpUiHelper.clearSensitiveDom === 'function') {
    try { TotpUiHelper.clearSensitiveDom(); } catch (e) {}
  }
  if (typeof window !== 'undefined' && typeof window.resetLoginMfaState === 'function') {
    try { window.resetLoginMfaState(); } catch (e) {}
  }
  if (typeof window !== 'undefined' && typeof window.clearAdminTotpSensitiveDom === 'function') {
    try { window.clearAdminTotpSensitiveDom(); } catch (e) {}
  }
  try {
    if (typeof document !== 'undefined' && document.querySelectorAll) {
      document.querySelectorAll('.modal.show').forEach(function (modalEl) {
        if (typeof bootstrap !== 'undefined' && bootstrap.Modal) {
          const inst = bootstrap.Modal.getInstance(modalEl);
          if (inst) inst.hide();
        }
        modalEl.classList.remove('show');
      });
      document.querySelectorAll('.modal-backdrop').forEach(function (bd) {
        if (bd.parentNode) bd.parentNode.removeChild(bd);
      });
    }
  } catch (e) {}
  $('body').removeClass('sidebar-mobile-open modal-open').css('overflow', '');
  $('#app-section').addClass('d-none');
  $('#operator-maintenance-section').addClass('d-none');
  $('#login-section').removeClass('d-none');
  refreshPublicServiceStatusForLogin();
}

function handleServerError(err) {
  hideLoading();
  if (err && err.code === 'SERVICE_DISABLED') {
    showOperatorMaintenanceScreen(err.serviceStatus, err.message);
    return;
  }
  if (err && err.code === 'PASSWORD_CHANGE_REQUIRED') {
    if (typeof window.openEnforcedPasswordModal === 'function') {
      window.openEnforcedPasswordModal('');
    }
    return;
  }
  if (err && err.isNetworkError) {
    Swal.fire({
      icon: 'warning',
      title: err.code === 'NETWORK_OFFLINE' ? 'Koneksi Internet Terputus' : 'Gangguan Jaringan ke Server',
      html: '<p class="small mb-1">' + esc(err.message || 'Gagal menghubungi server BKPSDM.') + '</p>' +
        '<p class="small text-muted mb-0">Data yang sedang Anda ketik pada formulir tetap aman dan tidak dihapus.</p>',
      showCancelButton: typeof err.retryAction === 'function',
      confirmButtonColor: getSwalTone('primary'),
      confirmButtonText: typeof err.retryAction === 'function' ? '<i class="bi bi-arrow-clockwise me-1"></i> Coba Lagi' : 'Tutup',
      cancelButtonText: 'Tutup'
    }).then(function (r) {
      if (r.isConfirmed && typeof err.retryAction === 'function') {
        showLoading('Mencoba menghubungkan ulang ke server BKPSDM...');
        err.retryAction();
      }
    });
    return;
  }
  Swal.fire('Peringatan Sistem', err.message || 'Terjadi gangguan komunikasi ke server.', 'error');
  if (String(err.message).toLowerCase().includes('sesi')) {
    SafeStore.set('ASN_TOKEN', '');
    switchToLoginScreen();
  }
}

function applyRoleUI() {
  const role = AppState.user ? AppState.user.role : 'user';
  const isAdmin = role === 'admin';
  const isOperatorOpd = role === 'operator_opd';
  const opdList = isOperatorOpd ? parseOpdAccessList(AppState.user.opd_list || AppState.user.opd_akses) : [];
  AppState.user.opd_list = opdList;
  const isEditor = isAdmin || isOperatorOpd;
  const displayName = (AppState.user && (AppState.user.nama_lengkap || AppState.user.username)) || 'Pengguna';
  const initials = displayName.split(' ').map(w => w.charAt(0)).filter(Boolean).slice(0, 2).join('').toUpperCase() || 'A';
  $('#nav-user-avatar').text(initials);
  $('#nav-user-name').text(displayName);

  const roleText = isAdmin
    ? 'ADMIN'
    : (isOperatorOpd ? (opdList.length > 1 ? ('OP. OPD: ' + opdList.length + ' Unit Kerja') : ('OP. OPD: ' + (opdList[0] || '-'))) : 'USER (VIEW ONLY)');
  const roleClass = isAdmin
    ? 'bg-warning text-dark'
    : (isOperatorOpd ? 'bg-info text-dark' : 'bg-light text-dark');
  $('#nav-user-role')
    .text(roleText)
    .attr('title', isOperatorOpd ? opdList.join(', ') : '')
    .removeClass('bg-info bg-warning bg-light text-white text-dark')
    .addClass(roleClass);

  if (isEditor) {
    $('.editor-only').removeClass('d-none');
  } else {
    $('.editor-only').addClass('d-none');
  }

  if (isAdmin) {
    $('.admin-only').removeClass('d-none');
  } else {
    $('.admin-only').addClass('d-none');
    if (!$('#view-master').hasClass('d-none') || !$('#view-users').hasClass('d-none') || !$('#view-logs').hasClass('d-none')) {
      $('[data-view="view-dashboard"]').trigger('click');
    }
  }

  // Pisahkan tampilan Dashboard Operasional (Operator OPD) vs Eksekutif (Admin/User)
  $('.hide-for-operator-opd').toggleClass('d-none', isOperatorOpd);
  $('#col-chart-eselon').toggleClass('col-lg-12', isOperatorOpd).toggleClass('col-lg-6', !isOperatorOpd);
  $('#col-kpi-pensiun')
    .toggleClass('col-12 col-xl-4', isOperatorOpd)
    .toggleClass('col-6 col-xl-2', !isOperatorOpd);
  if (isOperatorOpd) {
    $('#filter-box').val('');
    $('#dash-operator-workspace').removeClass('d-none');
    $('#dash-executive-workspace').addClass('d-none');
    $('#btn-toggle-op-analytics')
      .attr('data-shown', '0')
      .html('<i class="bi bi-bar-chart-line me-1"></i> Tampilkan Grafik Analitik');
  } else {
    $('#dash-operator-workspace').addClass('d-none');
    $('#dash-executive-workspace').removeClass('d-none');
  }
}

/**
 * Hitung Batas Usia Pensiun (BUP) berdasarkan jabatan & eselon (PP 11/2017)
 * @param {string} eselon - Eselon/jenjang jabatan (II.a, III.b, JFT, dll)
 * @param {string} jabatan - Nama jabatan pegawai
 * @returns {number} BUP dalam tahun
 */
/**
 * ========================================================================
 * VALIDATOR ANATOMI NIP STANDAR BKN (PERKA BKN NO. 22 TAHUN 2007)
 * ========================================================================
 */

/**
 * ========================================================================
 * PARSER ANATOMI NIP RESMI STANDAR BKN (PERKA BKN NO. 22 TAHUN 2007)
 * PNS  : YYYYMMDD (Lahir) + YYYY (Angkat) + MM (Bulan 01-12) + G (1=L/2=P) + NNN (Urut)
 * PPPK : YYYYMMDD (Lahir) + YYYY (Angkat) + 21 (Kode PPPK)   + G (1=L/2=P) + NNN (Urut)
 * ========================================================================
 */
function parseNipAnatomy(nip) {
  const clean = String(nip || '').replace(/\D/g, '');
  if (clean.length !== 18) {
    return {
      valid: false,
      gender: 'Tidak Diketahui',
      genderCode: 0,
      jenisAsn: '-',
      tglLahir: '-',
      thnAngkat: '-',
      kodeAngkat: '-',
      pengangkatan: '-',
      noUrut: '-',
      badgeClass: 'bg-secondary',
      icon: 'bi-question-circle',
      summary: 'NIP tidak 18 digit'
    };
  }

  const thnLahir = clean.substring(0, 4);
  const blnLahir = parseInt(clean.substring(4, 6), 10);
  const tglLahir = clean.substring(6, 8);
  const thnAngkat = clean.substring(8, 12);
  const kodeAngkat = clean.substring(12, 14);
  const blnAngkat = parseInt(kodeAngkat, 10);
  const genderCode = parseInt(clean.substring(14, 15), 10);
  const noUrut = clean.substring(15, 18);

  const isPppk = (kodeAngkat === '21' || (blnAngkat >= 20 && blnAngkat <= 29));
  const jenisAsn = isPppk ? 'PPPK' : 'PNS';
  const gender = genderCode === 1 ? 'Pria' : (genderCode === 2 ? 'Wanita' : 'Tidak Diketahui');
  const badgeClass = genderCode === 1 ? 'bg-primary' : (genderCode === 2 ? 'bg-danger' : 'bg-secondary');
  const icon = genderCode === 1 ? 'bi-gender-male' : (genderCode === 2 ? 'bi-gender-female' : 'bi-question');

  const bulanNames = ['', 'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  const blnText = (blnLahir >= 1 && blnLahir <= 12) ? bulanNames[blnLahir] : clean.substring(4, 6);
  const tglLahirFormatted = tglLahir + ' ' + blnText + ' ' + thnLahir;

  const pengangkatanFormatted = isPppk
    ? ('Tahun ' + thnAngkat + ' (Kode PPPK: ' + kodeAngkat + ')')
    : (((blnAngkat >= 1 && blnAngkat <= 12) ? bulanNames[blnAngkat] : kodeAngkat) + ' ' + thnAngkat);

  return {
    valid: true,
    cleanNip: clean,
    jenisAsn: jenisAsn,
    gender: gender,
    genderCode: genderCode,
    badgeClass: badgeClass,
    icon: icon,
    tglLahir: tglLahirFormatted,
    tglLahirIso: thnLahir + '-' + clean.substring(4, 6) + '-' + tglLahir,
    thnAngkat: thnAngkat,
    kodeAngkat: kodeAngkat,
    pengangkatan: pengangkatanFormatted,
    noUrut: noUrut,
    summary: jenisAsn + ' | ' + gender + ' | Lahir: ' + tglLahirFormatted + ' | TMT: ' + pengangkatanFormatted
  };
}

function validateNipBkn(nip) {
  const clean = String(nip || '').replace(/\s+/g, '');
  if (!/^\d{18}$/.test(clean)) {
    return { valid: false, message: 'NIP wajib 18 digit angka.' };
  }

  const thnLahir = parseInt(clean.substring(0, 4), 10);
  const blnLahir = parseInt(clean.substring(4, 6), 10);
  const tglLahir = parseInt(clean.substring(6, 8), 10);

  const thnCpns = parseInt(clean.substring(8, 12), 10);
  const blnCpns = parseInt(clean.substring(12, 14), 10);

  const gender = parseInt(clean.substring(14, 15), 10);
  const noUrut = parseInt(clean.substring(15, 18), 10);

  const currentYear = new Date().getFullYear();

  if (thnLahir < 1940 || thnLahir > (currentYear - 17)) {
    return { valid: false, message: 'Tahun lahir (' + thnLahir + ') tidak valid untuk ASN aktif.' };
  }

  if (blnLahir < 1 || blnLahir > 12) {
    return { valid: false, message: 'Bulan lahir (' + clean.substring(4, 6) + ') harus 01-12.' };
  }

  const isKabisat = (thnLahir % 4 === 0 && thnLahir % 100 !== 0) || (thnLahir % 400 === 0);
  const daysInMonth = [0, 31, isKabisat ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  if (tglLahir < 1 || tglLahir > daysInMonth[blnLahir]) {
    return { valid: false, message: 'Tanggal lahir (' + clean.substring(6, 8) + ') tidak valid untuk bulan ' + blnLahir + '.' };
  }

  // Validasi bulan pengangkatan PNS (01-12) atau kode pengangkatan PPPK (20-29 / 21)
  const isPnsMonth = (blnCpns >= 1 && blnCpns <= 12);
  const isPppkCode = (blnCpns >= 20 && blnCpns <= 29);
  if (!isPnsMonth && !isPppkCode) {
    return { valid: false, message: 'Kode bulan/pengangkatan NIP (' + clean.substring(12, 14) + ') tidak valid (PNS: 01-12, PPPK: 21).' };
  }

  if (thnCpns < (thnLahir + 17)) {
    return { valid: false, message: 'Tahun pengangkatan (' + thnCpns + ') tidak logis (usia masuk minimal 17 thn).' };
  }
  if (thnCpns > (currentYear + 1)) {
    return { valid: false, message: 'Tahun pengangkatan (' + thnCpns + ') melebihi batas tahun berjalan.' };
  }

  if (gender !== 1 && gender !== 2) {
    return { valid: false, message: 'Digit ke-15 (' + gender + ') harus 1 (Pria) atau 2 (Wanita).' };
  }

  if (noUrut < 1) {
    return { valid: false, message: 'Nomor urut tidak boleh 000.' };
  }

  const bulanNames = ['', 'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

  return {
    valid: true,
    cleanNip: clean,
    tglLahirStr: tglLahir + ' ' + bulanNames[blnLahir] + ' ' + thnLahir,
    tmtCpnsStr: bulanNames[blnCpns] + ' ' + thnCpns,
    genderStr: gender === 1 ? 'Pria' : 'Wanita',
    noUrut: clean.substring(15, 18),
    message: 'NIP Standar BKN Valid'
  };
}

function updateNipFeedback(nipVal) {
  const fb = $('#asn-nip-feedback');
  const input = $('#asn-nip');
  const val = String(nipVal || '').trim();

  if (!val) {
    fb.html('<span class="text-muted"><i class="bi bi-info-circle me-1"></i>Ketik 18 digit angka NIP resmi BKN.</span>');
    input.removeClass('is-valid is-invalid');
    return;
  }

  if (val.length < 18) {
    fb.html('<span class="text-muted"><i class="bi bi-three-dots me-1"></i>Ketik 18 digit angka NIP resmi BKN (' + val.length + '/18).</span>');
    input.removeClass('is-valid is-invalid');
    return;
  }

  const res = validateNipBkn(val);
  if (res.valid) {
    input.removeClass('is-invalid').addClass('is-valid');
    fb.html('<span class="text-success fw-semibold"><i class="bi bi-check-circle-fill me-1"></i>NIP Valid: Lahir ' + esc(res.tglLahirStr) + ' | TMT ' + esc(res.tmtCpnsStr) + ' | ' + esc(res.genderStr) + '</span>');
  } else {
    input.removeClass('is-valid').addClass('is-invalid');
    fb.html('<span class="text-danger fw-semibold"><i class="bi bi-exclamation-triangle-fill me-1"></i>' + esc(res.message) + '</span>');
  }
}

function getBupAge(eselon, jabatan, jenjangJf) {
  if (typeof BknRulesEngine !== 'undefined' && typeof BknRulesEngine.getBupAge === 'function') {
    return BknRulesEngine.getBupAge(eselon, jabatan, jenjangJf);
  }
  var rules = (typeof AppState !== 'undefined' && AppState.bknRules) || {};
  var es = String(eselon || '').toUpperCase().trim();
  var jab = String(jabatan || '').toUpperCase().trim();
  if (es.startsWith('I.') || es.startsWith('II.')) return rules.bupJpt || 60;
  if (es.startsWith('III.') || es.startsWith('IV.') || es.startsWith('V.')) return 58;
  if (jab.includes('PROFESOR') || jab.includes('GURU BESAR')) return 70;
  if (jab.includes('AHLI UTAMA') || jab.includes('UTAMA')) return 65;
  if (jab.includes('DOSEN') || jab.includes('LEKTOR') || jab.includes('ASISTEN AHLI')) return 65;
  if (jab.includes('AHLI MADYA') || jab.includes('MADYA')) return 60;
  if (jab.includes('GURU')) return 60;
  if (jab.includes('AHLI PERTAMA') || jab.includes('AHLI MUDA') || jab.includes('TERAMPIL') || jab.includes('MAHIR') || jab.includes('PENYELIA')) return 58;
  if (jab.includes('HAKIM') || jab.includes('JAKSA')) return 60;
  return 58;
}

function formatRupiahCompact(num) {
  const n = Number(num);
  if (!n || isNaN(n)) return '-';
  return 'Rp ' + Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

function calculateMasaKerja(item, refDate) {
  if (!item) {
    return {
      years: 0,
      months: 0,
      text: '-',
      nextKgbDate: '-',
      isKgbEligibleThisYear: false,
      isKgbDue: false,
      nextKpDate: '-',
      isKpEligibleThisYear: false,
      isKpDue: false
    };
  }

  if (typeof BknRulesEngine !== 'undefined') {
    const kgb = BknRulesEngine.calculateKgbProjection(item, refDate);
    const kp = BknRulesEngine.calculateKpEligibility(item, refDate);
    return {
      years: kgb.years,
      months: kgb.months,
      text: kgb.text,
      startDate: kgb.startDate || null,
      isEstimated: Boolean(kgb.isEstimated),
      isMaxMkg: Boolean(kgb.isMaxMkg),
      golonganCode: kgb.golonganCode || '',
      mkgPattern: kgb.pattern || 'even',
      nextKgbIso: kgb.nextKgbIso || '',
      nextKgbDate: kgb.nextKgbDate || '-',
      nextKgbYear: kgb.nextKgbYear || null,
      nextMkgYears: kgb.nextMkgYears,
      spkgbDeadlineIso: kgb.spkgbDeadlineIso || '',
      spkgbDeadlineText: kgb.spkgbDeadlineText || '-',
      substantiveKgbEligible: kgb.substantiveEligible !== false,
      substantiveKgbNotes: kgb.substantiveNotes || [],
      isKgbEligibleThisYear: Boolean(kgb.isEligibleThisYear),
      isKgbDue: Boolean(kgb.isDueWithin90Days),
      kpMode: kp.kpMode || 'reguler',
      nextKpIso: kp.nextKpIso || '',
      nextKpDate: kp.nextKpText || '-',
      nextKpYear: kp.nextKpYear || null,
      isPeakRank: Boolean(kp.isPeakRank),
      isKpEligibleThisYear: Boolean(kp.isKpEligibleThisYear),
      isKpDue: Boolean(kp.isKpDue),
      mkgAdjustmentYears: kp.mkgAdjustmentYears || 0,
      siasnWindow: kp.siasnWindow || null,
      requiredAk: kp.requiredAk,
      currentAk: kp.currentAk,
      akRequirementMet: kp.akRequirementMet,
      kpNotes: kp.notes || []
    };
  }

  return {
    years: 0,
    months: 0,
    text: '-',
    nextKgbDate: '-',
    isKgbEligibleThisYear: false,
    isKgbDue: false,
    nextKpDate: '-',
    isKpEligibleThisYear: false,
    isKpDue: false
  };
}

function updateRealtimeMkgDisplay() {
  const nip = $('#asn-nip').val();
  const tglCpns = $('#asn-tgl-cpns').val();
  const tglPns = $('#asn-tgl-pns').val();
  const st = $('#asn-status-pegawai').val() || '';
  const gol = $('#asn-golongan').val() || '';
  const eselon = $('#asn-eselon').val() || '';
  const jabatan = $('#asn-jabatan').val() || '';
  const pendidikan = $('#asn-pendidikan').val() || '';

  const cf = {
    tmt_pangkat_terakhir: $('#asn-tmt-pangkat').val() || '',
    tmt_jabatan_terakhir: $('#asn-tmt-jabatan').val() || '',
    tmt_kgb_terakhir: $('#asn-tmt-kgb').val() || '',
    mkg_tahun: $('#asn-mkg-tahun').val() || '',
    mkg_bulan: $('#asn-mkg-bulan').val() || '',
    tahun_tunda_kgb: $('#asn-tahun-tunda-kgb').val() || '',
    jenjang_jf: $('#asn-jenjang-jf').val() || '',
    angka_kredit_kumulatif: $('#asn-ak-kumulatif').val() || '',
    predikat_kinerja: $('#asn-predikat-kinerja').val() || '',
    kinerja_2thn_status: $('#asn-kinerja-2thn').val() || '',
    tingkat_potensial: $('#asn-tingkat-potensial').val() || '',
    status_disiplin: $('#asn-status-disiplin').val() || '',
    gaji_pokok_terakhir: $('#asn-gaji-pokok').val() || ''
  };

  const tempItem = {
    nip: nip,
    jabatan: jabatan,
    pangkat_golongan: gol,
    eselon: eselon,
    pendidikan: pendidikan,
    tgl_sk_cpns: tglCpns,
    tgl_sk_pns: tglPns,
    status_pegawai: st,
    custom_fields: cf
  };

  const mkg = calculateMasaKerja(tempItem);
  const estNote = mkg.isEstimated
    ? ' <span class="badge bg-secondary" style="font-size:0.65rem;">Estimasi</span>'
    : '';

  $('#mkg-calc-display').html(esc(mkg.text) + estNote);

  let kgbHtml = esc(mkg.nextKgbDate);
  if (!mkg.isMaxMkg && mkg.nextMkgYears !== null && mkg.nextMkgYears !== undefined && mkg.nextKgbDate !== '-') {
    kgbHtml += ' <span class="text-muted">(MKG ' + esc(mkg.nextMkgYears) + ' Thn';
    if (mkg.spkgbDeadlineText && mkg.spkgbDeadlineText !== '-') {
      kgbHtml += ', SPKGB maks. ' + esc(mkg.spkgbDeadlineText);
    }
    kgbHtml += ')</span>';
  }
  $('#mkg-next-kgb').html(kgbHtml);

  let kpHtml = esc(mkg.nextKpDate);
  if (mkg.siasnWindow && mkg.siasnWindow.windowText && !mkg.isPeakRank) {
    kpHtml += ' <span class="text-muted">(SIASN: ' + esc(mkg.siasnWindow.windowText) + ')</span>';
  }
  $('#mkg-next-kp').html(kpHtml);

  if (typeof BknRulesEngine !== 'undefined') {
    const pen = BknRulesEngine.calculatePensiunProjection(tempItem);
    const bupEl = $('#mkg-next-bup');
    if (bupEl.length) {
      if (pen.applicable) {
        let penText = pen.tmtPensiunText + ' (BUP ' + pen.bupAge + ' Thn, Hak ' + pen.pensionBenefit.percentage + '%';
        if (pen.pensionBenefit.amount) {
          penText += ' ~ ' + formatRupiahCompact(pen.pensionBenefit.amount);
        }
        penText += ')';
        bupEl.text(penText);
      } else {
        bupEl.text(pen.isPppk ? 'Mengikuti Masa Perjanjian Kerja PPPK' : '-');
      }
    }

    const canEditBox = NineBoxUiHelper.canRoleEditNineBox();
    if (canEditBox && cf.predikat_kinerja && cf.tingkat_potensial) {
      const nb = BknRulesEngine.evaluateNineBox(cf.predikat_kinerja, cf.tingkat_potensial, $('#asn-box').val());
      if (nb.valid) {
        const boxSelect = $('#asn-box');
        if (boxSelect.find('option[value="' + nb.canonicalLabel.replace(/"/g, '\\"') + '"]').length === 0) {
          boxSelect.prepend('<option value="' + esc(nb.canonicalLabel) + '">' + esc(nb.canonicalLabel) + '</option>');
        }
        boxSelect.val(nb.canonicalLabel);
        $('#asn-ninebox-recommendation').removeClass('d-none').html(
          '<strong>Kotak ' + nb.box + ' (' + esc(nb.successionStatus) + '):</strong> ' +
          esc(nb.recommendations.join(' '))
        );
      }
    } else {
      $('#asn-ninebox-recommendation').addClass('d-none').empty();
    }
  }
}


/**
 * Mengurai daftar OPD akses (mendukung 1 OPD atau multi-OPD dipisahkan "||")
 */
function parseOpdAccessList(raw) {
  if (Array.isArray(raw)) {
    const out = [];
    const seen = {};
    raw.forEach(function (item) {
      const s = String(item || '').trim();
      if (!s) return;
      const k = s.toLowerCase();
      if (!seen[k]) { seen[k] = true; out.push(s); }
    });
    return out;
  }
  const str = String(raw || '').trim();
  if (!str) return [];
  const out = [];
  const seen = {};
  str.split('||').forEach(function (part) {
    const s = String(part || '').trim();
    if (!s) return;
    const k = s.toLowerCase();
    if (!seen[k]) { seen[k] = true; out.push(s); }
  });
  return out;
}
