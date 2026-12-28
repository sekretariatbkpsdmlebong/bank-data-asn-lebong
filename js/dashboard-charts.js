/**
 * ========================================================================
 * Js_Dashboard_Charts.html — DASHBOARD EKSEKUTIF, 6 GRAFIK SVG INTERAKTIF & PENCARIAN CEPAT NIP
 * ========================================================================
 */

// ==========================================
// CONTROLLER: PENCARIAN CEPAT NIP DI DASHBOARD & POPUP PROFIL
// ==========================================
let currentDashProfileAsn = null;

/**
 * Inisialisasi dan pengikatan event pencarian cepat NIP di Dashboard
 */
function initDashboardSearch() {
  const searchInput = $('#dash-search-nip');
  const resultsContainer = $('#dash-search-results');
  const resultsList = $('#dash-search-results-list');
  const clearBtn = $('#btn-clear-dash-search');

  // Live search on input
  searchInput.on('input', function () {
    const query = $(this).val().trim();
    if (query.length > 0) {
      clearBtn.removeClass('d-none');
    } else {
      clearBtn.addClass('d-none');
    }

    if (query.length < 2) {
      resultsContainer.addClass('d-none');
      resultsList.empty();
      return;
    }

    renderDashboardSearchResults(query);
  });

  // Clear button
  clearBtn.on('click', function () {
    searchInput.val('').trigger('input').focus();
  });

  // Submit button
  $('#btn-submit-dash-search').on('click', function () {
    const query = searchInput.val().trim();
    if (!query) {
      searchInput.focus();
      return;
    }
    const matches = findMatchingAsn(query);
    if (matches.length > 0) {
      openDashboardAsnProfileModal(matches[0]);
      resultsContainer.addClass('d-none');
    } else {
      Swal.fire({
        icon: 'info',
        title: 'Pegawai Tidak Ditemukan',
        text: 'Tidak ada data ASN dengan NIP atau Nama "' + query + '".',
        timer: 2000,
        showConfirmButton: false
      });
    }
  });

  // Click on search result item
  resultsList.on('click', '.dash-search-item', function () {
    const nip = $(this).data('nip');
    const asnItem = (AppState.asnList || []).find(x => String(x.nip) === String(nip));
    if (asnItem) {
      openDashboardAsnProfileModal(asnItem);
      resultsContainer.addClass('d-none');
    }
  });

  // Close dropdown when clicking outside
  $(document).on('click', function (e) {
    if (!$(e.target).closest('#dash-search-nip, #dash-search-results').length) {
      resultsContainer.addClass('d-none');
    }
  });

  // Modal action buttons
  $('#btn-dash-modal-print-pdf').on('click', function () {
    if (currentDashProfileAsn) {
      generateAsnResumePdf(currentDashProfileAsn);
    }
  });

  $('#btn-dash-modal-open-earsip').on('click', function () {
    if (currentDashProfileAsn) {
      $('#modalDashboardAsnProfile').modal('hide');
      openEArsipModal(currentDashProfileAsn);
    }
  });

  $('#btn-dash-modal-view-table').on('click', function () {
    if (currentDashProfileAsn) {
      $('#modalDashboardAsnProfile').modal('hide');
      // Navigate to ASN table view
      $('.nav-link[data-view="view-asn"]').trigger('click');
      if (AppState.dtInstance) {
        AppState.dtInstance.search(currentDashProfileAsn.nip).draw();
      }
    }
  });

  $('#btn-dash-modal-edit-asn').on('click', function () {
    if (currentDashProfileAsn) {
      $('#modalDashboardAsnProfile').modal('hide');
      // Trigger edit modal
      $('#modalAsnTitle').text('Perbarui Data ASN');
      $('#asn-id').val(currentDashProfileAsn.id_record);
      $('#asn-nip').val(currentDashProfileAsn.nip).prop('readonly', false);
      updateNipFeedback(currentDashProfileAsn.nip);
      $('#asn-nama').val(currentDashProfileAsn.nama);
      $('#asn-jabatan').val(currentDashProfileAsn.jabatan);
      $('#asn-tgl-cpns').val(currentDashProfileAsn.tgl_sk_cpns || '');
      $('#asn-tgl-pns').val(currentDashProfileAsn.tgl_sk_pns || '');
      populateFormDropdowns(currentDashProfileAsn);
      new bootstrap.Modal(document.getElementById('modalAsn')).show();
    }
  });
}

/**
 * Mencari data ASN yang cocok berdasarkan NIP atau Nama (PERF-01: early-stop untuk >10.000 baris)
 */
function findMatchingAsn(query, maxResults) {
  const qClean = query.toLowerCase().trim();
  const qDigits = query.replace(/\D/g, '');
  const list = AppState.asnList || [];
  const limit = maxResults || 20;
  const results = [];

  for (let i = 0; i < list.length; i++) {
    const item = list[i];
    const itemNip = String(item.nip || '');
    const itemNama = String(item.nama || '').toLowerCase();
    const itemOpd = String(item.opd || '').toLowerCase();

    if ((qDigits && itemNip.replace(/\D/g, '').includes(qDigits))
      || itemNama.includes(qClean)
      || (qClean.length >= 3 && itemOpd.includes(qClean))) {
      results.push(item);
      if (results.length >= limit) break;
    }
  }
  return results;
}

/**
 * Merender daftar hasil pencarian melayang di Dashboard
 */
function renderDashboardSearchResults(query) {
  const resultsContainer = $('#dash-search-results');
  const resultsList = $('#dash-search-results-list');
  const matches = findMatchingAsn(query, 8); // Early-stop maksimal 8 teratas

  if (matches.length === 0) {
    resultsList.html('<div class="p-3 text-center text-muted small"><i class="bi bi-search me-1"></i>Tidak ditemukan pegawai dengan NIP atau Nama "<b>' + esc(query) + '</b>"</div>');
    resultsContainer.removeClass('d-none');
    return;
  }

  let html = '';
  matches.forEach(item => {
    const anatomy = parseNipAnatomy(item.nip);
    const st = String(item.status_pegawai || 'PNS').toUpperCase();
    const isPppk = st.includes('PPPK');
    const badgeJenis = isPppk 
      ? '<span class="badge bg-success-subtle text-success border border-success-subtle font-monospace py-0">PPPK</span>'
      : '<span class="badge bg-primary-subtle text-primary border border-primary-subtle font-monospace py-0">PNS</span>';

    const genderIcon = anatomy.genderCode === '1' 
      ? '<i class="bi bi-gender-male text-primary" title="Pria"></i>' 
      : '<i class="bi bi-gender-female text-danger" title="Wanita"></i>';

    // Avatar initial
    const initials = (item.nama || 'A').split(' ').map(n => n.charAt(0)).filter(Boolean).slice(0, 2).join('').toUpperCase();

    html += `
      <a href="javascript:void(0)" class="list-group-item list-group-item-action p-2 px-3 dash-search-item" data-nip="${esc(item.nip)}">
        <div class="d-flex align-items-center justify-content-between">
          <div class="d-flex align-items-center gap-2 text-truncate">
            <div class="rounded-circle bg-primary bg-opacity-10 text-primary fw-bold d-flex align-items-center justify-content-center" style="width: 36px; height: 36px; min-width: 36px; font-size: 0.85rem;">
              ${initials}
            </div>
            <div class="text-truncate">
              <div class="fw-semibold text-dark small text-truncate">
                ${esc(item.nama)} ${genderIcon}
              </div>
              <div class="text-muted text-truncate" style="font-size: 0.75rem;">
                ${esc(item.jabatan)} &bull; ${esc(item.opd)}
              </div>
            </div>
          </div>
          <div class="text-end ms-2" style="min-width: 130px;">
            <div class="font-monospace small fw-bold text-primary">${esc(item.nip)}</div>
            <div>${badgeJenis} <span class="badge bg-light text-secondary border py-0" style="font-size: 0.7rem;">${esc(item.pangkat_golongan)}</span></div>
          </div>
        </div>
      </a>
    `;
  });

  resultsList.html(html);
  resultsContainer.removeClass('d-none');
}

/**
 * Membuka modal pop-up profil lengkap ASN dari hasil pencarian
 */
function openDashboardAsnProfileModal(item) {
  if (!item) return;
  currentDashProfileAsn = item;

  const anatomy = parseNipAnatomy(item.nip);
  const st = String(item.status_pegawai || 'PNS').toUpperCase();
  const isPppk = st.includes('PPPK');
  const mkg = calculateMasaKerja(item);

  // Inisial avatar
  const initials = (item.nama || 'A').split(' ').map(n => n.charAt(0)).filter(Boolean).slice(0, 2).join('').toUpperCase();
  $('#dash-modal-avatar').text(initials);

  // Header modal
  $('#dash-modal-nama').text(item.nama || '-');
  $('#dash-modal-nip').text(item.nip || '-');
  $('#dash-modal-jenis').text(isPppk ? 'PPPK' : 'PNS')
    .removeClass('bg-primary bg-success')
    .addClass(isPppk ? 'bg-success' : 'bg-primary');

  const isPria = (anatomy.genderCode === '1' || anatomy.gender === 'Pria');
  $('#dash-modal-gender-badge')
    .text(isPria ? 'Laki-laki (Pria)' : 'Perempuan (Wanita)')
    .removeClass('bg-info text-white bg-danger-subtle text-danger bg-primary-subtle text-primary')
    .addClass(isPria ? 'bg-primary-subtle text-primary' : 'bg-danger-subtle text-danger');

  // Isi grid tabel
  $('#dash-modal-jabatan').text(item.jabatan || '-');
  $('#dash-modal-golongan').text(item.pangkat_golongan || '-');
  $('#dash-modal-opd').text(item.opd || '-');
  $('#dash-modal-eselon').text(item.eselon || '-');
  $('#dash-modal-pendidikan').text(item.pendidikan || '-');
  $('#dash-modal-box').html('<span class="badge badge-box rounded-pill">' + esc(item.tipe_box || '-') + '</span>');

  // TTL & Usia
  let ttlStr = '-';
  if (anatomy.valid) {
    const thn = parseInt(item.nip.substring(0, 4), 10);
    const bln = parseInt(item.nip.substring(4, 6), 10);
    const now = new Date();
    const age = now.getFullYear() - thn - ((now.getMonth() + 1) < bln ? 1 : 0);
    ttlStr = (anatomy.tglLahir || '-') + ' (' + age + ' Tahun)';
  }
  $('#dash-modal-ttl').text(ttlStr);

  // MKG & Proyeksi
  $('#dash-modal-mkg').text(mkg.text || '-');
  $('#dash-modal-lbl-sk-awal').text(isPppk ? 'TMT Pengangkatan PPPK' : 'Tanggal SK CPNS');
  $('#dash-modal-tmt-awal').text(item.tgl_sk_cpns || (anatomy.pengangkatan || '-'));
  $('#dash-modal-proyeksi-kgb').text(mkg.nextKgbDate || (mkg.nextKgbYear ? 'Tahun ' + mkg.nextKgbYear : '-'));

  // Alert kelayakan jika ada
  const alertBox = $('#dash-modal-alert-box');
  const alertText = $('#dash-modal-alert-text');
  if (mkg.isKgbEligibleThisYear) {
    alertBox.removeClass('d-none alert-info').addClass('alert-warning');
    alertText.html('<b>Perhatian:</b> Pegawai ini diproyeksikan <b>Jatuh Tempo Kenaikan Gaji Berkala (KGB)</b> pada tahun ini (' + new Date().getFullYear() + ').');
  } else if (mkg.isKpEligibleThisYear) {
    alertBox.removeClass('d-none alert-info').addClass('alert-success');
    alertText.html('<b>Informasi:</b> Pegawai PNS ini telah memenuhi syarat masa kerja 4 tahun untuk usulan <b>Kenaikan Pangkat (KP)</b> reguler.');
  } else {
    alertBox.addClass('d-none');
  }

  // Role check for edit button
  if (AppState.user && (AppState.user.role === 'admin' || AppState.user.role === 'operator_opd')) {
    $('#btn-dash-modal-edit-asn').removeClass('d-none');
  } else {
    $('#btn-dash-modal-edit-asn').addClass('d-none');
  }

  // Show modal
  $('#modalDashboardAsnProfile').modal('show');
}

function renderDashboard() {
  const allList = AppState.asnList || [];

  // Perbarui opsi dropdown Saring OPD di Dashboard jika belum ada
  const isOpUser = AppState.user && AppState.user.role === 'operator_opd';
  const opdScopeList = isOpUser ? parseOpdAccessList(AppState.user.opd_list || AppState.user.opd_akses).sort() : [];
  const opdSetAll = isOpUser ? opdScopeList : Array.from(new Set(allList.map(item => item.opd).filter(Boolean))).sort();
  const currDashVal = $('#dash-filter-opd').val();
  let dashOpdOpts = isOpUser && opdSetAll.length === 1
    ? ''
    : `<option value="">${isOpUser ? ('Semua OPD Kewenangan (' + opdSetAll.length + ')') : 'Semua OPD (Keseluruhan)'}</option>`;
  opdSetAll.forEach(opd => {
    const isSel = (currDashVal === opd || (isOpUser && opdSetAll.length === 1)) ? 'selected' : '';
    dashOpdOpts += `<option value="${esc(opd)}" ${isSel}>${esc(opd)}</option>`;
  });
  $('#dash-filter-opd').html(dashOpdOpts);

  // Data yang digunakan (bisa keseluruhan atau difilter berdasarkan OPD terpilih)
  const selectedOpd = $('#dash-filter-opd').val();
  const list = selectedOpd
    ? allList.filter(item => (item.opd || '') === selectedOpd)
    : allList;
  const totalAsn = list.length;

  $('#chart-opd-subtext').text(selectedOpd ? `Khusus: ${selectedOpd}` : 'Peringkat Terbanyak');

  const opdSet = new Set();
  const boxSet = new Set();
  let strukturalCount = 0;
  let pnsCount = 0;
  let pppkCount = 0;
  let pensiunCount = 0;
  const currentYear = new Date().getFullYear();
  const currentMonth = new Date().getMonth() + 1;
  const pensiunList = []; // kumpulkan ASN dekat pensiun

  const countBy = (key) => {
    const map = {};
    list.forEach(item => {
      const val = item[key] || 'Belum Terdata';
      map[val] = (map[val] || 0) + 1;
    });
    return map;
  };

  list.forEach(item => {
    if (item.opd) opdSet.add(item.opd);
    const boxMatch = String(item.tipe_box || '').match(/Box\s*([1-9])\b/i);
    if (boxMatch) boxSet.add('Box ' + boxMatch[1]);

    // Status Pegawai
    const st = String(item.status_pegawai || 'PNS').toUpperCase();
    if (st.includes('PPPK')) {
      pppkCount++;
    } else {
      pnsCount++;
    }

    // Jabatan Struktural
    const es = (item.eselon || '').toUpperCase();
    if (es.startsWith('I.') || es.startsWith('II.') || es.startsWith('III.') || es.startsWith('IV.') || es.startsWith('V.')) {
      strukturalCount++;
    }

    // Estimasi Menjelang Pensiun berdasarkan BUP per jabatan (PP 11/2017)
    const nip = String(item.nip || '').trim();
    if (/^\d{18}$/.test(nip)) {
      const birthYear = parseInt(nip.substring(0, 4), 10);
      const birthMonth = parseInt(nip.substring(4, 6), 10) || 1;
      const birthDay = parseInt(nip.substring(6, 8), 10) || 1;
      if (birthYear >= 1940 && birthYear <= currentYear) {
        const age = currentYear - birthYear - (currentMonth < birthMonth ? 1 : 0);
        const bupAge = getBupAge(item.eselon, item.jabatan);
        // Tampilkan jika usia >= (BUP - 2) tahun (mendekati pensiun)
        const threshold = bupAge - 2;
        if (age >= threshold) {
          pensiunCount++;
          const bupYear = birthYear + bupAge;
          const bupMonth = birthMonth;
          pensiunList.push({
            nip: nip,
            nama: item.nama || '-',
            jabatan: item.jabatan || '-',
            eselon: item.eselon || '-',
            opd: item.opd || '-',
            pangkat_golongan: item.pangkat_golongan || '-',
            age: age,
            bupAge: bupAge,
            birthDate: nip.substring(6, 8) + '-' + nip.substring(4, 6) + '-' + nip.substring(0, 4),
            bupText: (bupMonth < 10 ? '0' + bupMonth : bupMonth) + '/' + bupYear,
            sisaBulan: (bupYear - currentYear) * 12 + (bupMonth - currentMonth)
          });
        }
      }
    }
  });

  // Update 6 Kartu KPI Eksekutif
  $('#kpi-total-asn').text(list.length);
  $('#kpi-total-pns').text(pnsCount);
  $('#kpi-total-pppk').text(pppkCount);
  $('#kpi-total-pensiun').text(pensiunCount);
  $('#kpi-total-struktural').text(strukturalCount);
  $('#kpi-total-box').text(boxSet.size);
  if (typeof renderAdminOpdCoverageKpi === 'function') renderAdminOpdCoverageKpi();
  if (typeof renderOperatorDashboard === 'function') renderOperatorDashboard(list, selectedOpd);

  // Populate Tabel Daftar ASN Mendekati Pensiun
  pensiunList.sort(function(a, b) { return a.sisaBulan - b.sisaBulan; }); // paling dekat dulu
  $('#badge-pensiun-count').text(pensiunList.length + ' pegawai');
  if (pensiunList.length === 0) {
    $('#panel-pensiun-empty').removeClass('d-none');
    $('#panel-pensiun-table').addClass('d-none');
    $('#tbody-pensiun').html('');
  } else {
    $('#panel-pensiun-empty').addClass('d-none');
    $('#panel-pensiun-table').removeClass('d-none');
    var pensiunHtml = '';
    pensiunList.forEach(function(p, idx) {
      var urgencyClass = p.sisaBulan <= 0 ? 'table-danger' : (p.sisaBulan <= 12 ? 'table-danger' : (p.sisaBulan <= 24 ? 'table-warning' : ''));
      var sisaText = p.sisaBulan <= 0 ? '<span class="badge bg-danger">Sudah BUP</span>'
        : p.sisaBulan <= 12 ? '<span class="badge bg-danger bg-opacity-75">' + p.sisaBulan + ' bln</span>'
        : p.sisaBulan <= 24 ? '<span class="badge bg-warning text-dark">' + Math.floor(p.sisaBulan / 12) + ' thn ' + (p.sisaBulan % 12) + ' bln</span>'
        : '<span class="badge bg-secondary bg-opacity-50">' + Math.floor(p.sisaBulan / 12) + ' thn</span>';
      pensiunHtml += '<tr class="' + urgencyClass + '">'
        + '<td class="text-center text-muted">' + (idx + 1) + '</td>'
        + '<td class="font-monospace small">' + esc(p.nip) + '</td>'
        + '<td class="fw-semibold">' + esc(p.nama) + '</td>'
        + '<td class="small">' + esc(p.jabatan) + '</td>'
        + '<td class="small">' + esc(p.eselon) + '</td>'
        + '<td class="small">' + esc(p.opd) + '</td>'
        + '<td class="small">' + esc(p.pangkat_golongan) + '</td>'
        + '<td class="text-center"><span class="fw-bold">' + p.age + '</span></td>'
        + '<td class="text-center"><span class="badge bg-dark bg-opacity-75">' + p.bupAge + ' thn</span></td>'
        + '<td class="text-center text-nowrap">' + sisaText + ' <div class="text-muted" style="font-size:0.68rem">' + p.bupText + '</div></td>'
        + '</tr>';
    });
    $('#tbody-pensiun').html(pensiunHtml);
  }

  renderDashboardAlerts();

  // 1. Chart OPD (SVG Horizontal Bar Chart, Top 8 vs Semua OPD)
  const opdCounts = countBy('opd');
  const sortedOpdEntries = Object.entries(opdCounts).sort((a, b) => b[1] - a[1]);
  const opdToggleBtn = document.getElementById('btn-toggle-opd-mode');
  const opdMode = opdToggleBtn ? (opdToggleBtn.getAttribute('data-mode') || 'top') : 'top';
  const opdShowAll = opdMode === 'all' || sortedOpdEntries.length <= 8;
  const opdDisplayed = opdShowAll ? sortedOpdEntries : sortedOpdEntries.slice(0, 8);
  if (opdToggleBtn) {
    opdToggleBtn.classList.toggle('d-none', sortedOpdEntries.length <= 8);
  }
  $('#chart-opd-subtext').text(
    selectedOpd
      ? ('Khusus: ' + selectedOpd)
      : (sortedOpdEntries.length === 0
        ? '0 OPD'
        : (opdShowAll ? ('Semua ' + sortedOpdEntries.length + ' OPD') : ('Top 8 dari ' + sortedOpdEntries.length + ' OPD')))
  );
  renderSvgHorizontalBarChart('chart-opd', {
    title: 'Sebaran Jumlah ASN per OPD',
    desc: 'Grafik batang horizontal menampilkan jumlah pegawai ASN pada masing-masing Organisasi Perangkat Daerah.',
    items: opdDisplayed.map(e => ({ label: e[0], value: e[1] })),
    totalBase: totalAsn,
    emptyText: 'Belum ada data OPD pada cakupan filter ini.'
  });

  // 2. Chart Komposisi Status Kepegawaian (Horizontal Proportional Bar)
  const statusCounts = countBy('status_pegawai');
  const sortedStatusEntries = Object.entries(statusCounts).sort((a, b) => b[1] - a[1]);
  renderSvgStatusStackedBar('chart-status', {
    title: 'Komposisi Status Kepegawaian',
    desc: 'Proporsi pegawai berdasarkan status kepegawaian PNS, PPPK, dan CPNS.',
    items: sortedStatusEntries.map(e => ({ label: e[0], value: e[1] })),
    emptyText: 'Belum ada data status kepegawaian.'
  });

  // 2B. Chart Komposisi Formasi PPPK (Squarified Treemap: Guru, Tenaga Kesehatan, Tenaga Teknis)
  const pppkCounts = { 'Guru': 0, 'Tenaga Kesehatan': 0, 'Tenaga Teknis': 0 };
  let totalPppkInScope = 0;

  list.forEach(item => {
    const st = String(item.status_pegawai || '').toUpperCase();
    if (st.includes('PPPK')) {
      totalPppkInScope++;
      const jab = (item.jabatan || '').toLowerCase();
      const customFields = item.custom_fields || {};

      let customPppkVal = '';
      for (let k in customFields) {
        if (k.includes('pppk') || k.includes('formasi')) {
          customPppkVal = String(customFields[k] || '').toLowerCase();
          break;
        }
      }

      if (customPppkVal.includes('guru') || jab.includes('guru') || jab.includes('pendidik') || jab.includes('pengajar')) {
        pppkCounts['Guru']++;
      } else if (
        customPppkVal.includes('kesehatan') || customPppkVal.includes('nakes') ||
        jab.includes('dokter') || jab.includes('perawat') || jab.includes('bidan') ||
        jab.includes('apoteker') || jab.includes('sanitarian') || jab.includes('nutrisionis') ||
        jab.includes('kesehatan') || jab.includes('fisioterapis') || jab.includes('radiografer') ||
        jab.includes('laboratorium')
      ) {
        pppkCounts['Tenaga Kesehatan']++;
      } else {
        pppkCounts['Tenaga Teknis']++;
      }
    }
  });

  $('#badge-pppk-total').text(totalPppkInScope + ' Pegawai');
  const pppkItems = ['Guru', 'Tenaga Kesehatan', 'Tenaga Teknis']
    .filter(cat => pppkCounts[cat] > 0)
    .map(cat => ({ label: cat, value: pppkCounts[cat] }))
    .sort((a, b) => b.value - a.value);

  renderSvgTreemap('chart-pppk', {
    title: 'Komposisi Formasi PPPK',
    desc: 'Proporsi formasi PPPK untuk kategori Guru, Tenaga Kesehatan, dan Tenaga Teknis.',
    items: pppkItems,
    width: 360,
    height: 196,
    maxCells: 8,
    emptyText: 'Belum ada pegawai PPPK pada cakupan filter ini.'
  });

  // 2C. Chart Komposisi Jenis Kelamin (10x10 Unit Grid, Anatomi NIP Digit ke-15)
  let priaCount = 0;
  let wanitaCount = 0;
  let genderOtherCount = 0;

  list.forEach(item => {
    const anatomy = parseNipAnatomy(item.nip);
    if (anatomy.genderCode === 1) {
      priaCount++;
    } else if (anatomy.genderCode === 2) {
      wanitaCount++;
    } else {
      genderOtherCount++;
    }
  });

  const totalGender = priaCount + wanitaCount;
  const pctPria = totalGender > 0 ? Math.round((priaCount / totalGender) * 100) : 0;
  const pctWanita = totalGender > 0 ? (100 - pctPria) : 0;

  $('#kpi-gender-breakdown').html(
    '<span class="fw-bold" style="color: var(--accent-primary);"><i class="bi bi-gender-male" aria-hidden="true"></i> ' + priaCount + ' Pria</span> | '
    + '<span class="fw-bold" style="color: var(--accent-gold);"><i class="bi bi-gender-female" aria-hidden="true"></i> ' + wanitaCount + ' Wanita</span>'
  );

  $('#badge-gender-total').html(
    '<span class="fw-bold" style="color: var(--accent-primary);">' + priaCount + ' Pria (' + pctPria + '%)</span> &bull; '
    + '<span class="fw-bold" style="color: var(--accent-gold);">' + wanitaCount + ' Wanita (' + pctWanita + '%)</span>'
    + (genderOtherCount > 0 ? ' &bull; <span class="text-muted">' + genderOtherCount + ' NIP Non-Standar</span>' : '')
  );

  renderSvgGenderUnitGrid('chart-gender', {
    priaCount: priaCount,
    wanitaCount: wanitaCount,
    otherCount: genderOtherCount
  });

  // 3. Chart Kualifikasi Pendidikan Terakhir (Vertical Column Chart, max 8 kolom)
  const pendCounts = countBy('pendidikan');
  const sortedPend = Object.entries(pendCounts).sort((a, b) => b[1] - a[1]);
  renderSvgVerticalBarChart('chart-pendidikan', {
    title: 'Kualifikasi Pendidikan Terakhir',
    desc: 'Distribusi pegawai ASN berdasarkan jenjang pendidikan terakhir.',
    items: sortedPend.map(e => ({ label: e[0], value: e[1] })),
    maxBars: 8,
    emptyText: 'Belum ada data pendidikan pada cakupan filter ini.'
  });

  // 4. Chart Pangkat / Golongan (Horizontal Bar Chart: Per Rumpun vs Detail)
  const golCounts = countBy('pangkat_golongan');
  const golToggleBtn = document.getElementById('btn-toggle-gol-mode');
  const golMode = golToggleBtn ? (golToggleBtn.getAttribute('data-mode') || 'group') : 'group';
  const detailGolEntries = Object.entries(golCounts).sort((a, b) => b[1] - a[1]);
  let golItems = [];
  if (golMode === 'detail') {
    $('#chart-gol-subtext').text('Semua Golongan (' + detailGolEntries.length + ')');
    golItems = detailGolEntries.map(e => ({ label: e[0], value: e[1] }));
  } else {
    $('#chart-gol-subtext').text('Per Rumpun');
    const rumpunBuckets = {};
    detailGolEntries.forEach(([rawLabel, cnt]) => {
      const bucket = classifyGolonganRumpun(rawLabel);
      rumpunBuckets[bucket] = (rumpunBuckets[bucket] || 0) + cnt;
    });
    golItems = Object.entries(rumpunBuckets)
      .sort((a, b) => b[1] - a[1])
      .map(e => ({ label: e[0], value: e[1] }));
  }
  renderSvgHorizontalBarChart('chart-golongan', {
    title: 'Sebaran Pangkat dan Golongan Ruang',
    desc: 'Distribusi ASN menurut golongan ruang pangkat secara rumpun atau detail.',
    items: golItems,
    totalBase: totalAsn,
    emptyText: 'Belum ada data golongan pada cakupan filter ini.'
  });

  // 5. Chart Proporsi Jabatan / Eselon (Squarified Treemap, max 8 sel)
  const eselonCounts = countBy('eselon');
  const sortedEselon = Object.entries(eselonCounts).sort((a, b) => b[1] - a[1]);
  renderSvgTreemap('chart-eselon', {
    title: 'Proporsi Eselon dan Jenis Jabatan',
    desc: 'Treemap proporsi jabatan struktural, fungsional, dan pelaksana.',
    items: sortedEselon.map(e => ({ label: e[0], value: e[1] })),
    width: 540,
    height: 278,
    maxCells: 8,
    emptyText: 'Belum ada data eselon atau jenis jabatan.'
  });

  // 6. Chart Distribusi Box Talenta (Matriks 9-Box Heatmap 3x3)
  const boxCounts = countBy('tipe_box');
  renderSvgTalentHeatmap('chart-box', {
    boxCounts: boxCounts,
    totalAsn: totalAsn
  });
}

function classifyGolonganRumpun(rawLabel) {
  const s = String(rawLabel || '').trim();
  const upper = s.toUpperCase();
  if (!s || upper === 'BELUM DIISI' || upper === 'BELUM TERDATA' || upper === '-') return 'Belum Terdata';
  if (upper.includes('PPPK')) return 'PPPK (Gol. I-XVII)';
  if (/\bIV\b|PEMBINA/.test(upper)) return 'Golongan IV (Pembina)';
  if (/\bIII\b|PENATA/.test(upper)) return 'Golongan III (Penata)';
  if (/\bII\b|PENGATUR/.test(upper)) return 'Golongan II (Pengatur)';
  if (/\bI\b|JURU/.test(upper)) return 'Golongan I (Juru)';
  return 'Lainnya';
}

function truncateSvgLabel(text, maxLen) {
  const s = String(text || '');
  if (s.length <= maxLen) return s;
  return s.slice(0, Math.max(1, maxLen - 3)) + '...';
}

function computeNiceAxisMax(rawMax) {
  if (!rawMax || rawMax <= 0) return 4;
  const stepBase = Math.pow(10, Math.floor(Math.log10(rawMax)));
  const normalized = rawMax / stepBase;
  let niceFactor = 1;
  if (normalized <= 1) niceFactor = 1;
  else if (normalized <= 2) niceFactor = 2;
  else if (normalized <= 2.5) niceFactor = 2.5;
  else if (normalized <= 4) niceFactor = 4;
  else if (normalized <= 5) niceFactor = 5;
  else if (normalized <= 8) niceFactor = 8;
  else niceFactor = 10;
  const nice = Math.ceil(niceFactor * stepBase);
  return Math.max(4, nice);
}

function renderSvgEmptyState(containerId, message) {
  const el = document.getElementById(containerId);
  if (!el) return;
  el.innerHTML = '<div class="svg-empty-state" role="status">' + esc(message) + '</div>';
}

function renderSvgHorizontalBarChart(containerId, opts) {
  const el = document.getElementById(containerId);
  if (!el) return;
  const items = (opts.items || []).filter(i => i && Number(i.value) > 0);
  if (items.length === 0) {
    renderSvgEmptyState(containerId, opts.emptyText || 'Belum ada data.');
    return;
  }

  const maxVal = Math.max(...items.map(i => i.value));
  const axisMax = computeNiceAxisMax(maxVal);
  const totalSum = opts.totalBase > 0 ? opts.totalBase : items.reduce((s, i) => s + i.value, 0);

  const width = 600;
  const padTop = 18;
  const padBottom = 26;
  const rowH = 30;
  const barH = 18;
  const labelX = 204;
  const plotX = 212;
  const plotW = 296;
  const height = padTop + items.length * rowH + padBottom;
  const baselineBottomY = padTop + items.length * rowH;

  let gridHtml = '';
  [0, 0.25, 0.5, 0.75, 1].forEach(ratio => {
    const gx = (plotX + plotW * ratio).toFixed(1);
    const tickVal = Math.round(axisMax * ratio);
    if (ratio === 0) {
      gridHtml += `<line x1="${gx}" y1="${padTop - 4}" x2="${gx}" y2="${baselineBottomY}" stroke="var(--muted-foreground)" stroke-opacity="0.55" stroke-width="1" />`;
    } else {
      gridHtml += `<line x1="${gx}" y1="${padTop - 4}" x2="${gx}" y2="${baselineBottomY}" stroke="var(--border)" stroke-dasharray="2 3" stroke-width="1" />`;
    }
    gridHtml += `<text x="${gx}" y="${baselineBottomY + 16}" text-anchor="middle" fill="var(--muted-foreground)" font-size="10.5">${tickVal}</text>`;
  });

  let rowsHtml = '';
  items.forEach((item, idx) => {
    const val = Number(item.value) || 0;
    const pct = totalSum > 0 ? Math.round((val / totalSum) * 100) : 0;
    const barW = Math.max(2, (val / axisMax) * plotW);
    const rowY = padTop + idx * rowH;
    const barY = rowY + Math.round((rowH - barH) / 2);
    const textY = rowY + Math.round(rowH / 2) + 4;
    const isFocal = idx === 0;
    const fillAttr = isFocal
      ? 'fill="var(--primary)" fill-opacity="0.2" stroke="var(--primary)" stroke-width="1.5"'
      : 'fill="var(--foreground)" fill-opacity="0.09" stroke="var(--muted-foreground)" stroke-opacity="0.45" stroke-width="1"';
    const labelText = truncateSvgLabel(item.label, 29);

    rowsHtml += `
      <g class="svg-bar-row">
        <title>${esc(item.label)}: ${val} orang (${pct}%)</title>
        <text x="${labelX}" y="${textY}" text-anchor="end" fill="${isFocal ? 'var(--foreground)' : 'var(--muted-foreground)'}" font-size="11.5" font-weight="${isFocal ? '700' : '500'}">${esc(labelText)}</text>
        <rect class="svg-chart-mark" x="${plotX}" y="${barY}" width="${barW.toFixed(1)}" height="${barH}" rx="3" ${fillAttr} />
        <text x="${(plotX + barW + 7).toFixed(1)}" y="${textY}" text-anchor="start" fill="var(--foreground)" font-size="11" font-weight="${isFocal ? '700' : '600'}">${val} (${pct}%)</text>
      </g>
    `;
  });

  const titleId = containerId + '-title';
  const descId = containerId + '-desc';
  el.innerHTML = `
    <svg viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="${titleId} ${descId}" xmlns="http://www.w3.org/2000/svg">
      <title id="${titleId}">${esc(opts.title || 'Grafik Batang Horizontal')}</title>
      <desc id="${descId}">${esc(opts.desc || '')}</desc>
      ${gridHtml}
      ${rowsHtml}
    </svg>
  `;
}

function renderSvgStatusStackedBar(containerId, opts) {
  const el = document.getElementById(containerId);
  if (!el) return;
  const items = (opts.items || []).filter(i => i && Number(i.value) > 0);
  if (items.length === 0) {
    renderSvgEmptyState(containerId, opts.emptyText || 'Belum ada data.');
    return;
  }

  const total = items.reduce((s, i) => s + i.value, 0);
  const width = 560;
  const barX = 12;
  const barY = 12;
  const barW = 536;
  const barH = 30;

  const colorForStatus = (label, idx) => {
    const upper = String(label || '').toUpperCase();
    if (upper === 'PNS') return { fill: 'var(--primary)', opacity: '0.88' };
    if (upper.includes('PPPK')) return { fill: 'var(--accent-gold)', opacity: '0.9' };
    if (upper.includes('CPNS')) return { fill: 'var(--foreground)', opacity: '0.68' };
    const fallbacks = ['0.52', '0.38', '0.26'];
    return { fill: 'var(--muted-foreground)', opacity: fallbacks[idx % fallbacks.length] };
  };

  let curX = barX;
  let segmentsHtml = '';
  const enriched = items.map((item, idx) => {
    const ratio = item.value / total;
    const pct = Math.round(ratio * 100);
    const segW = idx === items.length - 1 ? Math.max(2, (barX + barW) - curX) : Math.max(2, ratio * barW);
    const col = colorForStatus(item.label, idx);
    const x0 = curX;
    curX += segW;

    const labelInside = segW >= 52
      ? `<text x="${(x0 + segW / 2).toFixed(1)}" y="${barY + 19}" text-anchor="middle" fill="#ffffff" font-size="11" font-weight="700">${pct}%</text>`
      : '';

    segmentsHtml += `
      <g>
        <title>${esc(item.label)}: ${item.value} pegawai (${pct}%)</title>
        <rect class="svg-chart-mark" x="${x0.toFixed(1)}" y="${barY}" width="${segW.toFixed(1)}" height="${barH}" rx="2" fill="${col.fill}" fill-opacity="${col.opacity}" stroke="var(--card)" stroke-width="2" />
        ${labelInside}
      </g>
    `;
    return { ...item, pct: pct, col: col };
  });

  const colsPerRow = Math.min(3, Math.max(1, enriched.length));
  const legendRows = Math.ceil(enriched.length / colsPerRow);
  const colStep = Math.floor(barW / colsPerRow);
  let legendHtml = '';
  enriched.forEach((item, idx) => {
    const r = Math.floor(idx / colsPerRow);
    const c = idx % colsPerRow;
    const lx = barX + c * colStep;
    const ly = barY + barH + 22 + r * 22;
    const text = truncateSvgLabel(item.label, 14) + ': ' + item.value + ' (' + item.pct + '%)';
    legendHtml += `
      <g>
        <title>${esc(item.label)}: ${item.value} pegawai (${item.pct}%)</title>
        <rect x="${lx}" y="${ly - 10}" width="11" height="11" rx="2" fill="${item.col.fill}" fill-opacity="${item.col.opacity}" />
        <text x="${lx + 17}" y="${ly}" fill="var(--foreground)" font-size="11.5" font-weight="600">${esc(text)}</text>
      </g>
    `;
  });

  const height = barY + barH + 18 + legendRows * 22 + 6;
  const titleId = containerId + '-title';
  const descId = containerId + '-desc';
  el.innerHTML = `
    <svg viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="${titleId} ${descId}" xmlns="http://www.w3.org/2000/svg">
      <title id="${titleId}">${esc(opts.title || 'Komposisi Status')}</title>
      <desc id="${descId}">${esc(opts.desc || '')}</desc>
      ${segmentsHtml}
      ${legendHtml}
    </svg>
  `;
}

function renderSvgVerticalBarChart(containerId, opts) {
  const el = document.getElementById(containerId);
  if (!el) return;
  const rawItems = (opts.items || []).filter(i => i && Number(i.value) > 0);
  if (rawItems.length === 0) {
    renderSvgEmptyState(containerId, opts.emptyText || 'Belum ada data.');
    return;
  }

  const maxBars = opts.maxBars || 8;
  let items = rawItems;
  if (rawItems.length > maxBars) {
    const head = rawItems.slice(0, maxBars - 1);
    const tailSum = rawItems.slice(maxBars - 1).reduce((s, i) => s + i.value, 0);
    items = [...head, { label: 'Lainnya', value: tailSum }];
  }

  const width = 600;
  const height = 270;
  const plotX = 48;
  const plotY = 26;
  const plotW = 534;
  const plotH = 180;
  const baseLineY = plotY + plotH;
  const maxVal = Math.max(...items.map(i => i.value));
  const axisMax = computeNiceAxisMax(maxVal);
  const totalSum = items.reduce((s, i) => s + i.value, 0);

  let gridHtml = '';
  [0, 0.25, 0.5, 0.75, 1].forEach(ratio => {
    const gy = (baseLineY - plotH * ratio).toFixed(1);
    const tickVal = Math.round(axisMax * ratio);
    gridHtml += `<line x1="${plotX}" y1="${gy}" x2="${plotX + plotW}" y2="${gy}" stroke="${ratio === 0 ? 'var(--muted-foreground)' : 'var(--border)'}" ${ratio === 0 ? 'stroke-opacity="0.55"' : 'stroke-dasharray="2 3"'} stroke-width="1" />`;
    gridHtml += `<text x="${plotX - 8}" y="${(parseFloat(gy) + 3.5).toFixed(1)}" text-anchor="end" fill="var(--muted-foreground)" font-size="10.5">${tickVal}</text>`;
  });

  const slotW = plotW / items.length;
  const barW = Math.min(52, Math.max(22, slotW * 0.58));
  const maxLabelChars = items.length <= 5 ? 15 : 10;

  let barsHtml = '';
  items.forEach((item, idx) => {
    const val = Number(item.value) || 0;
    const pct = totalSum > 0 ? Math.round((val / totalSum) * 100) : 0;
    const bh = Math.max(2, (val / axisMax) * plotH);
    const cx = plotX + slotW * idx + slotW / 2;
    const bx = cx - barW / 2;
    const by = baseLineY - bh;
    const isFocal = idx === 0;
    const fillAttr = isFocal
      ? 'fill="var(--primary)" fill-opacity="0.2" stroke="var(--primary)" stroke-width="1.5"'
      : 'fill="var(--foreground)" fill-opacity="0.09" stroke="var(--muted-foreground)" stroke-opacity="0.45" stroke-width="1"';

    barsHtml += `
      <g>
        <title>${esc(item.label)}: ${val} orang (${pct}%)</title>
        <rect class="svg-chart-mark" x="${bx.toFixed(1)}" y="${by.toFixed(1)}" width="${barW.toFixed(1)}" height="${bh.toFixed(1)}" rx="3" ${fillAttr} />
        <text x="${cx.toFixed(1)}" y="${Math.max(12, by - 6).toFixed(1)}" text-anchor="middle" fill="var(--foreground)" font-size="11" font-weight="${isFocal ? '700' : '600'}">${val}</text>
        <text x="${cx.toFixed(1)}" y="${baseLineY + 17}" text-anchor="middle" fill="${isFocal ? 'var(--foreground)' : 'var(--muted-foreground)'}" font-size="10.5" font-weight="${isFocal ? '700' : '500'}">${esc(truncateSvgLabel(item.label, maxLabelChars))}</text>
        <text x="${cx.toFixed(1)}" y="${baseLineY + 31}" text-anchor="middle" fill="var(--muted-foreground)" font-size="9.5">(${pct}%)</text>
      </g>
    `;
  });

  const titleId = containerId + '-title';
  const descId = containerId + '-desc';
  el.innerHTML = `
    <svg viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="${titleId} ${descId}" xmlns="http://www.w3.org/2000/svg">
      <title id="${titleId}">${esc(opts.title || 'Grafik Kolom')}</title>
      <desc id="${descId}">${esc(opts.desc || '')}</desc>
      ${gridHtml}
      ${barsHtml}
    </svg>
  `;
}

function computeSquarifiedLayout(nodes, rect) {
  const results = [];
  if (!nodes || nodes.length === 0 || rect.w <= 0 || rect.h <= 0) return results;

  const totalVal = nodes.reduce((s, n) => s + n.value, 0);
  if (totalVal <= 0) return results;

  const totalArea = rect.w * rect.h;
  const scaled = nodes.map(n => ({ ...n, area: (n.value / totalVal) * totalArea }));

  function worstRatio(row, sideLen) {
    if (!row.length || sideLen <= 0) return Infinity;
    const sumArea = row.reduce((s, r) => s + r.area, 0);
    if (sumArea <= 0) return Infinity;
    let maxA = 0;
    let minA = Infinity;
    row.forEach(r => {
      if (r.area > maxA) maxA = r.area;
      if (r.area < minA) minA = r.area;
    });
    const s2 = sideLen * sideLen;
    const sum2 = sumArea * sumArea;
    return Math.max((s2 * maxA) / sum2, sum2 / (s2 * Math.max(minA, 0.0001)));
  }

  function layoutRow(row, box) {
    const sumArea = row.reduce((s, r) => s + r.area, 0);
    if (sumArea <= 0) return box;
    if (box.w >= box.h) {
      const stripW = sumArea / box.h;
      let cy = box.y;
      row.forEach(item => {
        const ih = item.area / stripW;
        results.push({ ...item, x: box.x, y: cy, w: stripW, h: ih });
        cy += ih;
      });
      return { x: box.x + stripW, y: box.y, w: Math.max(0, box.w - stripW), h: box.h };
    } else {
      const stripH = sumArea / box.w;
      let cx = box.x;
      row.forEach(item => {
        const iw = item.area / stripH;
        results.push({ ...item, x: cx, y: box.y, w: iw, h: stripH });
        cx += iw;
      });
      return { x: box.x, y: box.y + stripH, w: box.w, h: Math.max(0, box.h - stripH) };
    }
  }

  let curBox = { ...rect };
  let row = [];
  let idx = 0;
  while (idx < scaled.length) {
    const candidate = scaled[idx];
    const shortSide = Math.min(curBox.w, curBox.h);
    if (row.length === 0 || worstRatio([...row, candidate], shortSide) <= worstRatio(row, shortSide)) {
      row.push(candidate);
      idx++;
    } else {
      curBox = layoutRow(row, curBox);
      row = [];
    }
  }
  if (row.length > 0) {
    layoutRow(row, curBox);
  }
  return results;
}

function renderSvgTreemap(containerId, opts) {
  const el = document.getElementById(containerId);
  if (!el) return;
  const rawItems = (opts.items || []).filter(i => i && Number(i.value) > 0);
  if (rawItems.length === 0) {
    renderSvgEmptyState(containerId, opts.emptyText || 'Belum ada data.');
    return;
  }

  const maxCells = opts.maxCells || 8;
  const sorted = [...rawItems].sort((a, b) => b.value - a.value);
  let items = sorted;
  if (sorted.length > maxCells) {
    const head = sorted.slice(0, maxCells - 1);
    const tailSum = sorted.slice(maxCells - 1).reduce((s, i) => s + i.value, 0);
    items = [...head, { label: 'Lainnya', value: tailSum }];
  }

  const width = opts.width || 460;
  const height = opts.height || 240;
  const total = items.reduce((s, i) => s + i.value, 0);
  const layoutRect = { x: 8, y: 26, w: width - 16, h: height - 34 };
  const rects = computeSquarifiedLayout(items, layoutRect);
  const inkRamp = [0.16, 0.13, 0.10, 0.08, 0.06, 0.05, 0.04];

  let cellsHtml = '';
  rects.forEach((cell, idx) => {
    const sharePct = total > 0 ? ((cell.value / total) * 100).toFixed(1) : '0.0';
    const isFocal = idx === 0;
    const opacity = isFocal ? '0.18' : String(inkRamp[Math.min(idx - 1, inkRamp.length - 1)]);
    const fillStyle = isFocal
      ? `fill="var(--primary)" fill-opacity="${opacity}" stroke="var(--primary)" stroke-width="1.5"`
      : `fill="var(--foreground)" fill-opacity="${opacity}" stroke="var(--muted-foreground)" stroke-opacity="0.45" stroke-width="1"`;
    const pad = 2;
    const rx = cell.x + pad;
    const ry = cell.y + pad;
    const rw = Math.max(4, cell.w - pad * 2);
    const rh = Math.max(4, cell.h - pad * 2);
    const cx = rx + rw / 2;
    const cy = ry + rh / 2;

    let textHtml = '';
    if (rw >= 64 && rh >= 40) {
      const maxCh = Math.max(6, Math.floor((rw - 12) / 6.2));
      textHtml = `
        <text x="${cx.toFixed(1)}" y="${(cy - 3).toFixed(1)}" text-anchor="middle" fill="var(--foreground)" font-size="11" font-weight="700">${esc(truncateSvgLabel(cell.label, maxCh))}</text>
        <text x="${cx.toFixed(1)}" y="${(cy + 13).toFixed(1)}" text-anchor="middle" fill="var(--muted-foreground)" font-size="10.5" font-weight="600">${cell.value} (${sharePct}%)</text>
      `;
    } else if (rw >= 36 && rh >= 22) {
      textHtml = `<text x="${cx.toFixed(1)}" y="${(cy + 4).toFixed(1)}" text-anchor="middle" fill="var(--foreground)" font-size="10" font-weight="600">${Math.round(parseFloat(sharePct))}%</text>`;
    }

    cellsHtml += `
      <g>
        <title>${esc(cell.label)}: ${cell.value} pegawai (${sharePct}%)</title>
        <rect class="svg-chart-mark" x="${rx.toFixed(1)}" y="${ry.toFixed(1)}" width="${rw.toFixed(1)}" height="${rh.toFixed(1)}" rx="4" ${fillStyle} data-share="${sharePct}"${isFocal ? ' data-focal="true"' : ''} />
        ${textHtml}
      </g>
    `;
  });

  const titleId = containerId + '-title';
  const descId = containerId + '-desc';
  el.innerHTML = `
    <svg viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="${titleId} ${descId}" xmlns="http://www.w3.org/2000/svg">
      <title id="${titleId}">${esc(opts.title || 'Diagram Treemap')}</title>
      <desc id="${descId}">${esc(opts.desc || '')}</desc>
      <text x="10" y="16" fill="var(--muted-foreground)" font-size="10.5" font-weight="500">Kontras lebih kuat = porsi lebih besar</text>
      ${cellsHtml}
    </svg>
  `;
}

function renderSvgGenderUnitGrid(containerId, opts) {
  const el = document.getElementById(containerId);
  if (!el) return;
  const pria = Number(opts.priaCount) || 0;
  const wanita = Number(opts.wanitaCount) || 0;
  const other = Number(opts.otherCount) || 0;
  const total = pria + wanita + other;
  if (total === 0) {
    renderSvgEmptyState(containerId, 'Belum ada data jenis kelamin dari NIP.');
    return;
  }

  const rawGroups = [
    { key: 'pria', label: 'Pria', count: pria, fill: 'var(--primary)', opacity: '0.88' },
    { key: 'wanita', label: 'Wanita', count: wanita, fill: 'var(--accent-gold)', opacity: '0.88' },
    { key: 'other', label: 'Non-Standar', count: other, fill: 'var(--muted-foreground)', opacity: '0.45' }
  ].filter(g => g.count > 0);

  const exactShares = rawGroups.map(g => (g.count / total) * 100);
  const cellCounts = exactShares.map(s => Math.floor(s));
  let remaining = 100 - cellCounts.reduce((a, b) => a + b, 0);
  const remainders = exactShares.map((s, idx) => ({ idx, rem: s - Math.floor(s) }))
    .sort((a, b) => b.rem - a.rem);
  for (let i = 0; i < remaining; i++) {
    cellCounts[remainders[i % remainders.length].idx]++;
  }

  const cellGroups = [];
  rawGroups.forEach((g, gIdx) => {
    for (let k = 0; k < cellCounts[gIdx]; k++) {
      cellGroups.push(g);
    }
  });

  const width = 330;
  const height = 204;
  const startX = 12;
  const startY = 12;
  const cellSize = 13;
  const gap = 3;

  let cellsHtml = '';
  for (let i = 0; i < 100; i++) {
    const row = Math.floor(i / 10);
    const col = i % 10;
    const x = startX + col * (cellSize + gap);
    const y = startY + row * (cellSize + gap);
    const g = cellGroups[i] || rawGroups[0];
    cellsHtml += `<rect x="${x}" y="${y}" width="${cellSize}" height="${cellSize}" rx="2" fill="${g.fill}" fill-opacity="${g.opacity}" data-unit-cell="true" data-unit-index="${i + 1}" data-unit-group="${g.key}"><title>${esc(g.label)}: ${cellCounts[rawGroups.indexOf(g)]}% (${g.count} org)</title></rect>`;
  }

  const priaIdx = rawGroups.findIndex(g => g.key === 'pria');
  const wanitaIdx = rawGroups.findIndex(g => g.key === 'wanita');
  const priaPct = priaIdx >= 0 ? cellCounts[priaIdx] : 0;
  const wanitaPct = wanitaIdx >= 0 ? cellCounts[wanitaIdx] : 0;

  const summaryX = 186;
  const otherNote = other > 0
    ? `<text x="${summaryX}" y="132" fill="var(--muted-foreground)" font-size="10.5">${other} NIP non-standar</text>`
    : '';

  const titleId = containerId + '-title';
  const descId = containerId + '-desc';
  el.innerHTML = `
    <svg viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="${titleId} ${descId}" data-unit-grid="true" data-unit-total="100" data-unit-filled="100" xmlns="http://www.w3.org/2000/svg">
      <title id="${titleId}">Rasio Jenis Kelamin ASN (Unit Grid 100 Sel)</title>
      <desc id="${descId}">Grid 10x10 mewakili 100 persen pegawai: ${pria} Pria (${priaPct}%) dan ${wanita} Wanita (${wanitaPct}%).</desc>
      ${cellsHtml}
      <rect x="${summaryX}" y="22" width="10" height="10" rx="2" fill="var(--primary)" fill-opacity="0.88" />
      <text x="${summaryX + 16}" y="31" fill="var(--muted-foreground)" font-size="11" font-weight="600">PRIA</text>
      <text x="${summaryX}" y="52" fill="var(--foreground)" font-size="20" font-weight="700" data-unit-percent="true">${priaPct}%</text>
      <text x="${summaryX}" y="66" fill="var(--muted-foreground)" font-size="10.5" data-unit-count="true">${pria} pegawai</text>

      <rect x="${summaryX}" y="84" width="10" height="10" rx="2" fill="var(--accent-gold)" fill-opacity="0.88" />
      <text x="${summaryX + 16}" y="93" fill="var(--muted-foreground)" font-size="11" font-weight="600">WANITA</text>
      <text x="${summaryX}" y="114" fill="var(--foreground)" font-size="20" font-weight="700">${wanitaPct}%</text>
      <text x="${summaryX}" y="128" fill="var(--muted-foreground)" font-size="10.5">${wanita} pegawai</text>
      ${otherNote}
      <text x="12" y="192" fill="var(--muted-foreground)" font-size="10">1 kotak = 1% (pembulatan ke persen terdekat)</text>
    </svg>
  `;
}

function renderSvgTalentHeatmap(containerId, opts) {
  const el = document.getElementById(containerId);
  if (!el) return;
  const totalAsn = Number(opts.totalAsn) || 0;
  if (totalAsn === 0) {
    renderSvgEmptyState(containerId, 'Belum ada data pemetaan talenta pada cakupan filter ini.');
    return;
  }

  const boxCounts = opts.boxCounts || {};
  const mappedCounts = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0, 7: 0, 8: 0, 9: 0 };
  let unmappedCount = 0;

  Object.entries(boxCounts).forEach(([rawLabel, cnt]) => {
    const match = String(rawLabel || '').match(/Box\s*([1-9])\b/i);
    if (match) {
      mappedCounts[Number(match[1])] += Number(cnt) || 0;
    } else {
      unmappedCount += Number(cnt) || 0;
    }
  });

  // Struktur resmi PermenPANRB Nomor 3 Tahun 2020:
  // Sumbu Y (Vertikal) = Potensial (Tinggi -> Menengah -> Rendah)
  // Sumbu X (Horizontal) = Kinerja (Di Bawah -> Sesuai -> Di Atas Ekspektasi)
  const matrixDefs = [
    // Row 0: Potensial Tinggi
    {
      row: 0, col: 0, box: 4, zone: 'penopang', focal: false,
      shortName: 'Perlu Peninjauan',
      tooltip: 'Box 4 (Potensial Tinggi, Kinerja Di Bawah Ekspektasi) | Talenta Penopang: Konseling kinerja, peninjauan kecocokan jabatan (re-assignment/rotasi), dan target perbaikan jangka pendek.'
    },
    {
      row: 0, col: 1, box: 7, zone: 'utama', focal: false,
      shortName: 'Kandidat Suksesor',
      tooltip: 'Box 7 (Potensial Tinggi, Kinerja Sesuai Ekspektasi) | Talent Pool / Suksesor: Identifikasi hambatan kinerja, coaching & mentoring intensif, dan rotasi ke posisi lebih menantang.'
    },
    {
      row: 0, col: 2, box: 9, zone: 'utama', focal: true,
      shortName: 'Talent Pool Utama',
      tooltip: 'Box 9 (Potensial Tinggi, Kinerja Di Atas Ekspektasi) | Star Performer / Suksesor: Masuk Succession Plan, prioritas promosi JPT/jabatan target, penugasan strategis, dan retensi talenta.'
    },
    // Row 1: Potensial Menengah
    {
      row: 1, col: 0, box: 2, zone: 'pembinaan', focal: false,
      shortName: 'Pembinaan (PIP)',
      tooltip: 'Box 2 (Potensial Menengah, Kinerja Di Bawah Ekspektasi) | Perlu Pembinaan Khusus: Pembinaan disiplin & kinerja melalui PIP, pendampingan atasan langsung, dan pelatihan teknis.'
    },
    {
      row: 1, col: 1, box: 5, zone: 'penopang', focal: false,
      shortName: 'Core / Backbone',
      tooltip: 'Box 5 (Potensial Menengah, Kinerja Sesuai Ekspektasi) | Talenta Penopang: Pengembangan kompetensi berkelanjutan, rotasi horizontal untuk pengayaan pengalaman, dan pemantauan berkala.'
    },
    {
      row: 1, col: 2, box: 8, zone: 'utama', focal: false,
      shortName: 'Pengembangan Kapasitas',
      tooltip: 'Box 8 (Potensial Menengah, Kinerja Di Atas Ekspektasi) | Talent Pool / Suksesor: Coaching, mentoring, pelatihan kepemimpinan/teknis, dan job enlargement menuju talent pool.'
    },
    // Row 2: Potensial Rendah
    {
      row: 2, col: 0, box: 1, zone: 'pembinaan', focal: false,
      shortName: 'Pembinaan Intensif',
      tooltip: 'Box 1 (Potensial Rendah, Kinerja Di Bawah Ekspektasi) | Perlu Pembinaan Khusus: Pembinaan intensif & peringatan kinerja, evaluasi penempatan (mutasi/demosi), atau proses disiplin ASN.'
    },
    {
      row: 2, col: 1, box: 3, zone: 'pembinaan', focal: false,
      shortName: 'Tugas Terstruktur',
      tooltip: 'Box 3 (Potensial Rendah, Kinerja Sesuai Ekspektasi) | Perlu Pembinaan Khusus: Penempatan tugas operasional terstruktur, pelatihan keterampilan teknis dasar, dan pengawasan rutin.'
    },
    {
      row: 2, col: 2, box: 6, zone: 'penopang', focal: false,
      shortName: 'Spesialis (SME)',
      tooltip: 'Box 6 (Potensial Rendah, Kinerja Di Atas Ekspektasi) | Talenta Penopang: Dipertahankan sebagai spesialis / subject matter expert, penghargaan berbasis kinerja, dan mentor teknis.'
    }
  ];

  const maxCellVal = Math.max(1, ...Object.values(mappedCounts));
  const width = 560;
  const height = 326;
  const gridX = 92;
  const gridY = 14;
  const cellW = 148;
  const cellH = 68;
  const gap = 6;
  const gridW = 3 * cellW + 2 * gap;
  const gridH = 3 * cellH + 2 * gap;

  const rowLabels = ['Tinggi', 'Menengah', 'Rendah'];
  const colLabels = ['Di Bawah Ekspektasi', 'Sesuai Ekspektasi', 'Di Atas Ekspektasi'];

  const yAxisCenter = gridY + Math.round(gridH / 2);
  let axisHtml = `<text x="16" y="${yAxisCenter}" transform="rotate(-90 16 ${yAxisCenter})" text-anchor="middle" fill="var(--muted-foreground)" font-size="10.5" font-weight="700" letter-spacing="0.06em">POTENSIAL</text>`;
  rowLabels.forEach((lbl, rIdx) => {
    const ly = gridY + rIdx * (cellH + gap) + cellH / 2 + 4;
    axisHtml += `<text x="${gridX - 10}" y="${ly}" text-anchor="end" fill="var(--muted-foreground)" font-size="11" font-weight="600">${lbl}</text>`;
  });

  const colLabelY = gridY + gridH + 18;
  colLabels.forEach((lbl, cIdx) => {
    const lx = gridX + cIdx * (cellW + gap) + cellW / 2;
    axisHtml += `<text x="${lx}" y="${colLabelY}" text-anchor="middle" fill="var(--muted-foreground)" font-size="10.5" font-weight="600">${lbl}</text>`;
  });
  axisHtml += `<text x="${gridX + Math.round(gridW / 2)}" y="${colLabelY + 18}" text-anchor="middle" fill="var(--muted-foreground)" font-size="10.5" font-weight="700" letter-spacing="0.06em">KINERJA</text>`;

  let cellsHtml = '';
  matrixDefs.forEach(def => {
    const val = mappedCounts[def.box] || 0;
    const pct = totalAsn > 0 ? Math.round((val / totalAsn) * 100) : 0;
    const pctLabel = val === 0 ? '0%' : (pct === 0 ? '<1%' : (pct + '%'));
    const ratio = val / maxCellVal;
    const cx = gridX + def.col * (cellW + gap);
    const cy = gridY + def.row * (cellH + gap);

    let fillAttr = '';
    let boxLabelColor = 'var(--muted-foreground)';
    if (def.focal) {
      const op = val === 0 ? '0.10' : (0.16 + ratio * 0.10).toFixed(2);
      fillAttr = `fill="var(--primary)" fill-opacity="${op}" stroke="var(--primary)" stroke-width="1.8"`;
      boxLabelColor = 'var(--primary)';
    } else if (def.zone === 'utama') {
      const op = val === 0 ? '0.05' : (0.08 + ratio * 0.10).toFixed(2);
      fillAttr = `fill="var(--primary)" fill-opacity="${op}" stroke="var(--primary)" stroke-opacity="0.45" stroke-width="1"`;
      boxLabelColor = 'var(--primary)';
    } else if (def.zone === 'pembinaan') {
      const op = val === 0 ? '0.05' : (0.08 + ratio * 0.12).toFixed(2);
      fillAttr = `fill="var(--accent-gold)" fill-opacity="${op}" stroke="var(--accent-gold)" stroke-opacity="0.45" stroke-width="1"`;
      boxLabelColor = 'var(--muted-foreground)';
    } else {
      const op = val === 0 ? '0.04' : (0.07 + ratio * 0.14).toFixed(2);
      fillAttr = `fill="var(--foreground)" fill-opacity="${op}" stroke="var(--border)" stroke-width="1"`;
    }

    cellsHtml += `
      <g>
        <title>${esc(def.tooltip)} | Jumlah: ${val} pegawai (${pctLabel})</title>
        <rect class="svg-chart-mark" x="${cx}" y="${cy}" width="${cellW}" height="${cellH}" rx="4" ${fillAttr} data-row="${def.row}" data-col="${def.col}" data-box="${def.box}" data-zone="${def.zone}" data-value="${val}"${def.focal ? ' data-focal="true"' : ''} />
        <text x="${cx + 10}" y="${cy + 18}" fill="${boxLabelColor}" font-size="10.5" font-weight="700">Box ${def.box}</text>
        <text x="${cx + cellW - 10}" y="${cy + 18}" text-anchor="end" fill="var(--muted-foreground)" font-size="10">${esc(pctLabel)}</text>
        <text x="${cx + 10}" y="${cy + 40}" fill="var(--foreground)" font-size="18" font-weight="700">${val}</text>
        <text x="${cx + 10}" y="${cy + 57}" fill="var(--muted-foreground)" font-size="10">${esc(def.shortName)}</text>
      </g>
    `;
  });

  const utamaCount = mappedCounts[9] + mappedCounts[8] + mappedCounts[7];
  const penopangCount = mappedCounts[6] + mappedCounts[5] + mappedCounts[4];
  const pembinaanCount = mappedCounts[3] + mappedCounts[2] + mappedCounts[1];

  const legendY = colLabelY + 40;
  const legendHtml = `
    <g>
      <rect x="${gridX}" y="${legendY - 9}" width="10" height="10" rx="2" fill="var(--primary)" fill-opacity="0.22" stroke="var(--primary)" stroke-width="1" />
      <text x="${gridX + 15}" y="${legendY}" fill="var(--foreground)" font-size="10.5" font-weight="600">Talent Pool (7-9): ${utamaCount}</text>

      <rect x="${gridX + 154}" y="${legendY - 9}" width="10" height="10" rx="2" fill="var(--foreground)" fill-opacity="0.12" stroke="var(--border)" stroke-width="1" />
      <text x="${gridX + 169}" y="${legendY}" fill="var(--foreground)" font-size="10.5" font-weight="600">Penopang (4-6): ${penopangCount}</text>

      <rect x="${gridX + 302}" y="${legendY - 9}" width="10" height="10" rx="2" fill="var(--accent-gold)" fill-opacity="0.20" stroke="var(--accent-gold)" stroke-width="1" />
      <text x="${gridX + 317}" y="${legendY}" fill="var(--foreground)" font-size="10.5" font-weight="600">Pembinaan (1-3): ${pembinaanCount}</text>
    </g>
  `;

  const footnoteText = unmappedCount > 0
    ? `Catatan: ${unmappedCount} ASN belum memiliki kategori Box 1-9 yang terpetakan.`
    : `Semua ${totalAsn} ASN terpetakan ke matriks 9-Box (PermenPANRB No. 3/2020).`;

  const titleId = containerId + '-title';
  const descId = containerId + '-desc';
  el.innerHTML = `
    <svg viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="${titleId} ${descId}" xmlns="http://www.w3.org/2000/svg">
      <title id="${titleId}">Matriks Pemetaan Box Talenta (9-Box) ASN</title>
      <desc id="${descId}">Heatmap 3x3 sesuai PermenPANRB Nomor 3 Tahun 2020 dengan sumbu vertikal Potensial dan sumbu horizontal Kinerja untuk Box 1 sampai Box 9.</desc>
      ${axisHtml}
      ${cellsHtml}
      ${legendHtml}
      <text x="${gridX}" y="${height - 8}" fill="var(--muted-foreground)" font-size="10">${esc(footnoteText)}</text>
    </svg>
  `;
}


/**
 * Bangun data pemetaan cakupan Operator per OPD untuk Dashboard Admin
 */
function buildOpdMappingData() {
  const masterOpds = (AppState.master && AppState.master.opd) || [];
  const users = AppState.usersList || [];
  const asnList = AppState.asnList || [];

  const asnCountMap = {};
  asnList.forEach(function (a) {
    const k = String(a.opd || '').trim().toLowerCase();
    if (k) asnCountMap[k] = (asnCountMap[k] || 0) + 1;
  });

  const opdToOperator = {};
  let activeOperatorCount = 0;
  users.forEach(function (u) {
    if (u.role !== 'operator_opd' || String(u.status_aktif || '').toLowerCase() !== 'aktif') return;
    activeOperatorCount++;
    const list = parseOpdAccessList(u.opd_list || u.opd_akses);
    list.forEach(function (opd) {
      opdToOperator[opd.toLowerCase()] = u;
    });
  });

  const rows = masterOpds.map(function (opd) {
    const k = opd.toLowerCase();
    return {
      opd: opd,
      asnCount: asnCountMap[k] || 0,
      operator: opdToOperator[k] || null
    };
  });

  const coveredCount = rows.filter(function (r) { return Boolean(r.operator); }).length;
  return {
    rows: rows,
    totalOpd: rows.length,
    coveredCount: coveredCount,
    uncoveredCount: Math.max(0, rows.length - coveredCount),
    activeOperatorCount: activeOperatorCount
  };
}

function renderAdminOpdCoverageKpi() {
  if (!AppState.user || AppState.user.role !== 'admin') return;
  const stats = buildOpdMappingData();
  const pct = stats.totalOpd > 0 ? Math.round((stats.coveredCount / stats.totalOpd) * 100) : 0;
  $('#kpi-opd-total').text(stats.totalOpd);
  $('#kpi-opd-covered').text(stats.coveredCount);
  $('#kpi-opd-pct').text(pct + '%');
  $('#kpi-opd-uncovered').text(stats.uncoveredCount);
  $('#kpi-opd-operators').text(stats.activeOperatorCount);
}

let currentOpdMapFilter = 'all';

function renderOpdMappingModal(filterMode, query) {
  if (filterMode) currentOpdMapFilter = filterMode;
  const q = String(query !== undefined ? query : ($('#opd-map-search').val() || '')).trim().toLowerCase();
  const stats = buildOpdMappingData();

  const filtered = stats.rows.filter(function (r) {
    if (currentOpdMapFilter === 'covered' && !r.operator) return false;
    if (currentOpdMapFilter === 'uncovered' && r.operator) return false;
    if (q) {
      const hay = (r.opd + ' ' + (r.operator ? (r.operator.nama_lengkap + ' ' + r.operator.username) : '')).toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  if (filtered.length === 0) {
    $('#tbody-opd-mapping').html('<tr><td colspan="5" class="text-center text-muted py-4">Tidak ada OPD yang cocok dengan filter saat ini.</td></tr>');
    return;
  }

  let html = '';
  filtered.forEach(function (r, idx) {
    const opBadge = r.operator
      ? `<div class="fw-semibold text-success"><i class="bi bi-person-check-fill me-1"></i>${esc(r.operator.nama_lengkap)}</div><div class="small text-muted">@${esc(r.operator.username)}</div>`
      : '<span class="badge bg-danger bg-opacity-10 text-danger border border-danger-subtle">Belum Ada Operator</span>';
    const actionBtn = r.operator
      ? `<button type="button" class="btn btn-outline-primary btn-sm py-0 px-2 btn-opd-map-action" data-mode="edit" data-user-id="${esc(r.operator.id_user)}" data-opd="${esc(r.opd)}"><i class="bi bi-pencil-square me-1"></i>Atur Akun</button>`
      : `<button type="button" class="btn btn-outline-success btn-sm py-0 px-2 btn-opd-map-action" data-mode="add" data-opd="${esc(r.opd)}"><i class="bi bi-person-plus me-1"></i>Tugaskan</button>`;

    html += `<tr>
      <td class="text-muted small">${idx + 1}</td>
      <td class="fw-semibold small">${esc(r.opd)}</td>
      <td class="text-center tabular-nums"><span class="badge bg-light text-dark border">${r.asnCount}</span></td>
      <td>${opBadge}</td>
      <td class="text-center">${actionBtn}</td>
    </tr>`;
  });
  $('#tbody-opd-mapping').html(html);
}


/**
 * Evaluasi kelengkapan profil & E-Arsip per pegawai untuk Dashboard Operasional Operator OPD
 */
function evaluateAsnCompleteness(item, eArsipCount) {
  const missingFields = [];
  const statusStr = String(item.status_pegawai || '').toUpperCase();
  const isPppk = statusStr.includes('PPPK');

  if (!String(item.jabatan || '').trim()) missingFields.push('Jabatan');
  if (!String(item.pangkat_golongan || '').trim()) missingFields.push('Golongan');
  if (!String(item.pendidikan || '').trim()) missingFields.push('Pendidikan');
  if (!String(item.tgl_sk_cpns || '').trim()) missingFields.push(isPppk ? 'TMT Kontrak' : 'TMT CPNS');
  if (!isPppk && !String(item.tgl_sk_pns || '').trim()) missingFields.push('TMT PNS');

  const totalChecks = isPppk ? 4 : 5;
  const filledChecks = totalChecks - missingFields.length;
  const hasEArsip = Number(eArsipCount || 0) > 0;
  const isProfileComplete = missingFields.length === 0;
  const scorePct = Math.round(((filledChecks + (hasEArsip ? 1 : 0)) / (totalChecks + 1)) * 100);

  return {
    missingFields: missingFields,
    hasEArsip: hasEArsip,
    eArsipCount: Number(eArsipCount || 0),
    isProfileComplete: isProfileComplete,
    scorePct: scorePct
  };
}

let currentOpIncFilter = 'all';
let currentOpDueFilter = 'all';
let cachedOpIncompleteRows = [];
let cachedOpDueRows = [];

function renderOperatorDashboard(list, selectedOpd) {
  if (!AppState.user || AppState.user.role !== 'operator_opd') return;
  const rows = list || [];
  const eArsipMap = AppState.eArsipCounts || {};
  const opdList = parseOpdAccessList(AppState.user.opd_list || AppState.user.opd_akses);
  const scopeText = selectedOpd
    ? selectedOpd
    : (opdList.length > 1 ? ('Semua ' + opdList.length + ' OPD Kewenangan: ' + opdList.join(', ')) : (opdList[0] || '-'));
  $('#op-workspace-scope-label').text(scopeText);

  let pnsCount = 0;
  let pppkCount = 0;
  let withEArsipCount = 0;
  let totalScoreSum = 0;
  let kgbCount = 0;
  let kpCount = 0;
  let bupCount = 0;

  const incRows = [];
  const dueRows = [];

  rows.forEach(function (item) {
    const st = String(item.status_pegawai || '').toUpperCase();
    if (st.includes('PPPK')) pppkCount++;
    else pnsCount++;

    const cleanNip = String(item.nip || '').replace(/\D/g, '');
    const arsipCnt = Number(eArsipMap[cleanNip] || 0);
    const comp = evaluateAsnCompleteness(item, arsipCnt);
    totalScoreSum += comp.scorePct;
    if (comp.hasEArsip) withEArsipCount++;

    if (!comp.isProfileComplete || !comp.hasEArsip) {
      incRows.push({ item: item, comp: comp });
    }

    // Evaluasi jatuh tempo KGB, KP, dan Pensiun (BUP <= 2 tahun)
    const mkg = typeof calculateMasaKerja === 'function' ? calculateMasaKerja(item) : null;
    if (mkg) {
      if (mkg.isKgbDue) {
        kgbCount++;
        dueRows.push({
          item: item,
          type: 'kgb',
          badge: '<span class="badge bg-info text-dark">KGB</span>',
          detail: 'Proyeksi KGB: ' + esc(mkg.nextKgbDate || 'Segera')
        });
      }
      if (mkg.isKpDue) {
        kpCount++;
        dueRows.push({
          item: item,
          type: 'kp',
          badge: '<span class="badge bg-primary">Kenaikan Pangkat</span>',
          detail: 'Proyeksi KP: ' + esc(mkg.nextKpDate || 'Segera')
        });
      }
    }

    if (cleanNip.length === 18) {
      const thnLahir = parseInt(cleanNip.substring(0, 4), 10);
      const blnLahir = parseInt(cleanNip.substring(4, 6), 10);
      if (thnLahir >= 1940 && thnLahir <= 2010 && blnLahir >= 1 && blnLahir <= 12) {
        const bupAge = typeof getBupAge === 'function' ? getBupAge(item.jabatan, item.eselon) : 58;
        const bupDate = new Date(thnLahir + bupAge, blnLahir, 1);
        const diffYears = (bupDate.getTime() - Date.now()) / (365.25 * 24 * 60 * 60 * 1000);
        if (diffYears <= 2) {
          bupCount++;
          const labelSisa = diffYears <= 0 ? 'Sudah mencapai BUP' : ('Sisa ' + diffYears.toFixed(1) + ' tahun');
          dueRows.push({
            item: item,
            type: 'bup',
            badge: '<span class="badge bg-danger">Pensiun (BUP ' + bupAge + ')</span>',
            detail: labelSisa
          });
        }
      }
    }
  });

  const avgScore = rows.length > 0 ? Math.round(totalScoreSum / rows.length) : 100;
  $('#op-kpi-total').text(rows.length);
  $('#op-kpi-sub').text('PNS: ' + pnsCount + ' \u2022 PPPK: ' + pppkCount);
  $('#op-kpi-incomplete').text(incRows.length);
  $('#op-kpi-due').text(dueRows.length);
  $('#op-kpi-due-sub').text('KGB: ' + kgbCount + ' \u2022 KP: ' + kpCount + ' \u2022 BUP: ' + bupCount);
  $('#op-kpi-score').text(avgScore + '%');
  $('#op-kpi-earsip-sub').text(withEArsipCount + ' dari ' + rows.length + ' pegawai punya E-Arsip');

  cachedOpIncompleteRows = incRows;
  cachedOpDueRows = dueRows;
  renderOperatorIncompleteTable(currentOpIncFilter);
  renderOperatorDueTable(currentOpDueFilter);
}

function renderOperatorIncompleteTable(filterMode) {
  if (filterMode) currentOpIncFilter = filterMode;
  const filtered = cachedOpIncompleteRows.filter(function (r) {
    if (currentOpIncFilter === 'profile') return !r.comp.isProfileComplete;
    if (currentOpIncFilter === 'earsip') return !r.comp.hasEArsip;
    return true;
  });

  if (filtered.length === 0) {
    $('#tbody-op-incomplete').html('<tr><td colspan="3" class="text-center text-success py-4"><i class="bi bi-check-circle-fill me-1"></i>Seluruh data pegawai pada kategori ini sudah lengkap.</td></tr>');
    return;
  }

  let html = '';
  filtered.slice(0, 80).forEach(function (r) {
    const a = r.item;
    const badges = r.comp.missingFields.map(function (f) {
      return '<span class="badge bg-warning-subtle text-warning-emphasis border border-warning-subtle me-1 mb-1">' + esc(f) + '</span>';
    });
    if (!r.comp.hasEArsip) {
      badges.push('<span class="badge bg-secondary-subtle text-secondary border me-1 mb-1">Belum E-Arsip</span>');
    }
    html += `<tr>
      <td>
        <div class="fw-semibold small">${esc(a.nama || '-')}</div>
        <div class="font-monospace text-muted" style="font-size:0.72rem;">${esc(a.nip || '-')}</div>
      </td>
      <td>${badges.join('')}</td>
      <td class="text-center text-nowrap">
        <button type="button" class="btn btn-outline-primary btn-sm py-0 px-2 btn-op-edit-asn" data-id="${esc(a.id_record)}" title="Lengkapi Profil ASN">Lengkapi</button>
        <button type="button" class="btn btn-outline-secondary btn-sm py-0 px-1 ms-1 btn-op-open-earsip" data-id="${esc(a.id_record)}" title="Unggah E-Arsip"><i class="bi bi-folder2-open"></i></button>
      </td>
    </tr>`;
  });
  $('#tbody-op-incomplete').html(html);
}

function renderOperatorDueTable(filterMode) {
  if (filterMode) currentOpDueFilter = filterMode;
  const filtered = cachedOpDueRows.filter(function (r) {
    if (currentOpDueFilter === 'all') return true;
    return r.type === currentOpDueFilter;
  });

  if (filtered.length === 0) {
    $('#tbody-op-due').html('<tr><td colspan="3" class="text-center text-muted py-4">Tidak ada pegawai jatuh tempo pada kategori ini.</td></tr>');
    return;
  }

  let html = '';
  filtered.slice(0, 80).forEach(function (r) {
    const a = r.item;
    html += `<tr>
      <td>
        <div class="fw-semibold small">${esc(a.nama || '-')}</div>
        <div class="font-monospace text-muted" style="font-size:0.72rem;">${esc(a.nip || '-')}</div>
      </td>
      <td>
        <div>${r.badge}</div>
        <div class="small text-muted">${r.detail}</div>
      </td>
      <td class="text-center text-nowrap">
        <button type="button" class="btn btn-outline-info btn-sm py-0 px-2 btn-op-open-riwayat" data-id="${esc(a.id_record)}" title="Catat Riwayat SK"><i class="bi bi-clock-history"></i></button>
        <button type="button" class="btn btn-outline-primary btn-sm py-0 px-2 ms-1 btn-op-open-earsip" data-id="${esc(a.id_record)}" title="Kelola E-Arsip"><i class="bi bi-folder2-open"></i></button>
      </td>
    </tr>`;
  });
  $('#tbody-op-due').html(html);
}
