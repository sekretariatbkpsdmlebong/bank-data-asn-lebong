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
  bknRules: null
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

function showLoading(text = 'Memuat data...') {
  $('#loading-text').text(text);
  $('#loading-overlay').css('display', 'flex');
}

function hideLoading() {
  $('#loading-overlay').hide();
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
          : (ext === 'csv' ? 'text/csv' : 'application/octet-stream'));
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

/**
 * ========================================================================
 * SINKRONISASI DATA & RENDER ANTARMUKA
 * ========================================================================
 */
function unpackCompactAsnData(compact) {
  if (!compact || !Array.isArray(compact.rows)) return [];
  const baseKeys = compact.baseKeys || [];
  const customKeys = compact.customKeys || [];
  const baseLen = baseKeys.length;
  const customLen = customKeys.length;
  const rows = compact.rows;
  const out = new Array(rows.length);

  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    const obj = { custom_fields: {} };
    for (let b = 0; b < baseLen; b++) {
      obj[baseKeys[b]] = r[b] !== undefined && r[b] !== null ? r[b] : '';
    }
    for (let c = 0; c < customLen; c++) {
      obj.custom_fields[customKeys[c]] = r[baseLen + c] !== undefined && r[baseLen + c] !== null ? r[baseLen + c] : '';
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
      AppState.bknRules = res.bknRules || null;
      AppState.eArsipCounts = res.eArsipCounts || {};
      $('#badge-trash-count').text(AppState.trashCount);

      applyRoleUI();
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
  $('body').removeClass('sidebar-mobile-open');
  $('#app-section').addClass('d-none');
  $('#login-section').removeClass('d-none');
}

function handleServerError(err) {
  hideLoading();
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
  if (isOperatorOpd) {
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

function getBupAge(eselon, jabatan) {
  var rules = (typeof AppState !== 'undefined' && AppState.bknRules) || {};
  var es = String(eselon || '').toUpperCase().trim();
  var jab = String(jabatan || '').toUpperCase().trim();

  // 1. Jabatan Pimpinan Tinggi (JPT) - Eselon I & II: 60 tahun
  if (es.startsWith('I.') || es.startsWith('II.')) return rules.bupJpt || 60;

  // 2. Jabatan Administrator - Eselon III: 58 tahun
  if (es.startsWith('III.')) return 58;

  // 3. Jabatan Pengawas/Pelaksana - Eselon IV & V: 58 tahun
  if (es.startsWith('IV.') || es.startsWith('V.')) return 58;

  // 4. Jabatan Fungsional - analisis dari nama jabatan
  // JF Ahli Utama: 65 tahun
  if (jab.includes('AHLI UTAMA') || jab.includes('UTAMA')) return 65;

  // JF Ahli Madya: 60 tahun
  if (jab.includes('AHLI MADYA') || jab.includes('MADYA')) return 60;

  // Guru & Dosen (UU Guru dan Dosen): 60 tahun
  if (jab.includes('GURU') || jab.includes('DOSEN')) return 60;

  // Dokter, Jaksa, Hakim yang diatur UU tersendiri: 60-65 tahun (pakai 60)
  if (jab.includes('DOKTER') || jab.includes('HAKIM') || jab.includes('JAKSA')) return 60;

  // JF Ahli Pertama & Ahli Muda: 58 tahun
  if (jab.includes('AHLI PERTAMA') || jab.includes('AHLI MUDA') || jab.includes('PERTAMA') || jab.includes('MUDA')) return 58;

  // JF Keterampilan (Terampil, Mahir, Penyelia): 58 tahun
  if (jab.includes('TERAMPIL') || jab.includes('MAHIR') || jab.includes('PENYELIA')) return 58;

  // Jika eselon bertuliskan JFT/Fungsional tapi jabatan tidak spesifik: 58 default
  if (es.includes('JFT') || es.includes('FUNGSIONAL')) return 58;

  // Pelaksana / Non-Eselon: 58 tahun
  if (es.includes('PELAKSANA') || es.includes('NON')) return 58;

  // Default: 58 tahun
  return 58;
}

/**
 * ========================================================================
 * FASE 2: GENERATOR LEMBAR BIODATA & PROFIL ASN 1 HALAMAN RESMI (PDF)
 * Format: A4 Portrait, Standar Pemerintah Kabupaten Lebong (BKPSDM)
 * ========================================================================
 */

/**
 * ========================================================================
 * FASE 3: KALKULATOR MASA KERJA GOLONGAN (MKG) & KELAYAKAN KP / KGB
 * Regulasi: PP 11/2017 jo. PP 17/2020 (PNS) & PermenPAN-RB 7/2023 (PPPK)
 * ========================================================================
 */
function calculateMasaKerja(item) {
  if (!item) return { years: 0, months: 0, text: '-', nextKgbDate: '-', isKgbEligibleThisYear: false, nextKpDate: '-', isKpEligibleThisYear: false };

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const nip = String(item.nip || '').trim();
  const st = String(item.status_pegawai || '').toUpperCase();
  const isPppk = st.includes('PPPK');

  let startDate = null;
  let isEstimated = false;

  if (item.tgl_sk_cpns) {
    startDate = parseDateSmart(item.tgl_sk_cpns);
  }

  if ((!startDate || isNaN(startDate)) && nip.length === 18) {
    const thn = parseInt(nip.substring(8, 12), 10);
    if (thn >= 1970 && thn <= 2035) {
      const bln = (!isPppk && nip.substring(12, 14) >= '01' && nip.substring(12, 14) <= '12')
        ? parseInt(nip.substring(12, 14), 10) - 1
        : 2; // Default Maret
      startDate = new Date(thn, bln, 1);
      isEstimated = true;
    }
  }

  if (!startDate || isNaN(startDate)) {
    return {
      years: 0,
      months: 0,
      text: '-',
      startDate: null,
      isEstimated: false,
      nextKgbDate: '-',
      nextKgbYear: null,
      isKgbEligibleThisYear: false,
      nextKpDate: '-',
      nextKpYear: null,
      isKpEligibleThisYear: false
    };
  }

  // Hitung selisih Tahun dan Bulan secara presisi
  let years = today.getFullYear() - startDate.getFullYear();
  let months = today.getMonth() - startDate.getMonth();
  if (today.getDate() < startDate.getDate()) {
    months--;
  }
  if (months < 0) {
    years--;
    months += 12;
  }
  if (years < 0) {
    years = 0;
    months = 0;
  }

  const mkgText = years + ' Thn ' + months + ' Bln';

  // 1. Proyeksi Kenaikan Gaji Berkala (KGB tiap 2 tahun)
  const curYear = today.getFullYear();
  const startYear = startDate.getFullYear();
  let nextKgbYear = startYear + 2;
  while (nextKgbYear < curYear || (nextKgbYear === curYear && today.getMonth() > startDate.getMonth())) {
    nextKgbYear += 2;
  }
  const nextKgbDateObj = new Date(nextKgbYear, startDate.getMonth(), startDate.getDate());
  const bulanNames = ['', 'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const nextKgbText = nextKgbDateObj.getDate() + ' ' + bulanNames[nextKgbDateObj.getMonth() + 1] + ' ' + nextKgbYear;
  const isKgbEligibleThisYear = (nextKgbYear === curYear);

  // 2. Proyeksi Kenaikan Pangkat Reguler (KP tiap 4 tahun khusus PNS)
  let nextKpYear = startYear + 4;
  while (nextKpYear < curYear || (nextKpYear === curYear && today.getMonth() > startDate.getMonth())) {
    nextKpYear += 4;
  }
  const nextKpDateObj = new Date(nextKpYear, startDate.getMonth(), startDate.getDate());
  const nextKpText = isPppk ? 'Tidak Berlaku (PPPK)' : (nextKpDateObj.getDate() + ' ' + bulanNames[nextKpDateObj.getMonth() + 1] + ' ' + nextKpYear);
  const isKpEligibleThisYear = (!isPppk && nextKpYear === curYear);

  return {
    years: years,
    months: months,
    text: mkgText,
    startDate: startDate,
    isEstimated: isEstimated,
    nextKgbDate: nextKgbText,
    nextKgbYear: nextKgbYear,
    isKgbEligibleThisYear: isKgbEligibleThisYear,
    nextKpDate: nextKpText,
    nextKpYear: nextKpYear,
    isKpEligibleThisYear: isKpEligibleThisYear
  };
}

function updateRealtimeMkgDisplay() {
  const nip = $('#asn-nip').val();
  const tglCpns = $('#asn-tgl-cpns').val();
  const st = $('#asn-status-pegawai').val() || '';

  const tempItem = {
    nip: nip,
    tgl_sk_cpns: tglCpns,
    status_pegawai: st
  };

  const mkg = calculateMasaKerja(tempItem);
  const estNote = mkg.isEstimated ? ' <span class="badge bg-secondary" style="font-size:0.65rem;">Estimasi TMT NIP</span>' : '';

  $('#mkg-calc-display').html(mkg.text + estNote);
  $('#mkg-next-kgb').text(mkg.nextKgbDate);
  $('#mkg-next-kp').text(mkg.nextKpDate);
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
