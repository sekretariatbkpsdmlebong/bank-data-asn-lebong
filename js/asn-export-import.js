/**
 * ========================================================================
 * Js_Asn_Export_Import.html — TABEL ASN, FILTER DATATABLES, EKSPOR EXCEL/PDF/BIODATA-QR/SIASN & IMPOR MASSAL
 * ========================================================================
 */

// Filter Multi-Kriteria pada DataTables (PERF-01: baca properti objek langsung tanpa offset angka & O(N))
$.fn.dataTable.ext.search.push(function (settings, data, dataIndex, rowData) {
  if (settings.nTable.id !== 'table-asn') return true;
  const item = (rowData && typeof rowData === 'object' && !Array.isArray(rowData))
    ? rowData
    : (settings.aoData && settings.aoData[dataIndex] ? settings.aoData[dataIndex]._aData : null);
  if (!item || typeof item !== 'object') return true;

  const fOpd = $('#filter-opd').val();
  const fGol = $('#filter-golongan').val();
  const fEse = $('#filter-eselon').val();
  const fBox = $('#filter-box').val();
  const fVerif = $('#filter-verifikasi').val();
  const fPend = $('#filter-pendidikan').val();
  const fStatus = $('#filter-status').val();

  if (fOpd && String(item.opd || '') !== fOpd) return false;
  if (fGol && String(item.pangkat_golongan || '') !== fGol) return false;
  if (fVerif && typeof GovernanceUiHelper !== 'undefined') {
    if (GovernanceUiHelper.normalizeVerificationStatus(item.verifikasi_status) !== fVerif) return false;
  }
  if (fEse) {
    if (fEse === '__STRUKTURAL__') {
      const esUp = String(item.eselon || '').toUpperCase().trim();
      if (!(esUp.startsWith('I.') || esUp.startsWith('II.') || esUp.startsWith('III.') || esUp.startsWith('IV.') || esUp.startsWith('V.'))) {
        return false;
      }
    } else if (String(item.eselon || '') !== fEse) {
      return false;
    }
  }
  if (fPend && String(item.pendidikan || '') !== fPend) return false;
  if (fStatus && String(item.status_pegawai || 'PNS').indexOf(fStatus) === -1) return false;
  if (fBox && NineBoxUiHelper.canRoleAccessNineBox() && !NineBoxUiHelper.matchesBoxFilter(item, fBox)) return false;

  const fGender = $('#filter-gender').val();
  if (fGender) {
    const rawNip = String(item.nip || '').replace(/\D/g, '');
    if (rawNip.length >= 15) {
      const genderDigit = rawNip.charAt(14);
      if (fGender === 'Pria' && genderDigit !== '1') return false;
      if (fGender === 'Wanita' && genderDigit !== '2') return false;
    } else {
      return false;
    }
  }

  const fMkg = $('#filter-mkg').val();
  if (fMkg) {
    const mkg = calculateMasaKerja(item);
    const curY = new Date().getFullYear();

    if (fMkg === 'kgb-soon') {
      if (!mkg.nextKgbYear || mkg.nextKgbYear > curY + 1) return false;
    } else if (fMkg === 'kp-eligible') {
      if (!mkg.isKpEligibleThisYear) return false;
    } else if (fMkg === 'mkg-0-1') {
      if (mkg.years >= 1) return false;
    } else if (fMkg === 'mkg-1-3') {
      if (mkg.years < 1 || mkg.years > 3) return false;
    } else if (fMkg === 'mkg-3-5') {
      if (mkg.years <= 3 || mkg.years > 5) return false;
    } else if (fMkg === 'mkg-gt-5') {
      if (mkg.years <= 5) return false;
    }
  }

  return true;
});

const PPPK_CONDITIONAL_KEYS = {
  parent: 'jenis_jabatan_pppk',
  children: {
    'PPPK Guru': 'formasi_jabatan_pppk_guru',
    'PPPK Kesehatan': 'formasi_jabatan_pppk_kesehatan',
    'PPPK Teknis': 'formasi_jabatan_pppk_teknis'
  }
};

function populateFilterDropdowns() {
  const fillSelect = (selector, defaultLabel, itemsFromMaster, keyInAsn) => {
    const currentVal = $(selector).val();
    const combined = Array.from(new Set([
      ...(itemsFromMaster || []),
      ...AppState.asnList.map(r => r[keyInAsn]).filter(Boolean)
    ]));
    let html = `<option value="">${defaultLabel}</option>`;
    combined.forEach(v => { html += `<option value="${esc(v)}">${esc(v)}</option>`; });
    $(selector).html(html).val(currentVal);
  };

  fillSelect('#filter-opd', 'Semua OPD', AppState.master.opd, 'opd');
  fillSelect('#filter-golongan', 'Semua Golongan', AppState.master.pangkat_golongan, 'pangkat_golongan');
  fillSelect('#filter-eselon', 'Semua Eselon', AppState.master.eselon, 'eselon');
  const curEse = $('#filter-eselon').val();
  if ($('#filter-eselon option[value="__STRUKTURAL__"]').length === 0) {
    $('#filter-eselon option:first').after('<option value="__STRUKTURAL__">Semua Pejabat Struktural (Eselon I-V)</option>');
    $('#filter-eselon').val(curEse);
  }
  fillSelect('#filter-box', 'Semua Box Talenta', AppState.master.tipe_box, 'tipe_box');
  if (NineBoxUiHelper.canRoleAccessNineBox()) {
    const curBox = $('#filter-box').val();
    if ($('#filter-box option[value="__UNMAPPED__"]').length === 0) {
      $('#filter-box option:first').after('<option value="__UNMAPPED__">Belum Dipetakan (Kosong)</option>');
      $('#filter-box').val(curBox);
    }
  } else {
    $('#filter-box').val('');
  }
  fillSelect('#filter-pendidikan', 'Semua Pendidikan', AppState.master.pendidikan, 'pendidikan');
  fillSelect('#filter-status', 'Semua Status Pegawai', AppState.master.status_pegawai, 'status_pegawai');
  if (typeof window.renderActiveFilterChips === 'function') {
    window.renderActiveFilterChips();
  }
}

function updateFormSkLabels(statusVal) {
  const st = String(statusVal || '').toUpperCase();
  const isPppk = st.includes('PPPK');

  if (isPppk) {
    $('#label-asn-tgl-cpns').html('<i class="bi bi-calendar-check text-warning me-1"></i>Tanggal SK Pengangkatan PPPK');
    $('#label-asn-tgl-pns').html('<i class="bi bi-calendar-x text-warning me-1"></i>Tanggal Berakhir Kontrak / SK PPPK');
  } else {
    $('#label-asn-tgl-cpns').text('Tanggal SK CPNS');
    $('#label-asn-tgl-pns').text('Tanggal SK PNS (100%)');
  }

  // Show/hide PPPK-specific fields
  applyPppkFieldVisibility(isPppk);
}

function applyPppkFieldVisibility(isPppk) {
  const container = $('#asn-custom-fields-container');

  // Jenis Jabatan PPPK
  const parentField = container.find(`[data-cat-key="${PPPK_CONDITIONAL_KEYS.parent}"]`);
  const parentWrapper = parentField.closest('.col-md-6');
  if (isPppk) {
    parentWrapper.removeClass('d-none');
  } else {
    parentWrapper.addClass('d-none');
    parentField.val('');
  }

  // Formasi children
  const selectedJenis = isPppk ? parentField.val() : '';
  Object.entries(PPPK_CONDITIONAL_KEYS.children).forEach(([label, catKey]) => {
    const childField = container.find(`[data-cat-key="${catKey}"]`);
    const childWrapper = childField.closest('.col-md-6');
    if (isPppk && selectedJenis === label) {
      childWrapper.removeClass('d-none');
    } else {
      childWrapper.addClass('d-none');
      childField.val('');
    }
  });
}

function populateFormDropdowns(existingItem = null) {
  const setupField = (selector, optionsList, selectedVal) => {
    const list = [...(optionsList || [])];
    if (selectedVal && !list.includes(selectedVal)) list.unshift(selectedVal);
    let html = '<option value="" disabled selected>-- Pilih --</option>';
    list.forEach(v => {
      const isSel = selectedVal === v ? 'selected' : '';
      html += `<option value="${esc(v)}" ${isSel}>${esc(v)}</option>`;
    });
    $(selector).html(html);
  };

  const setupOptionalField = (selector, emptyLabel, optionsList, selectedVal) => {
    const list = [...(optionsList || [])];
    if (selectedVal && !list.includes(selectedVal)) list.unshift(selectedVal);
    let html = `<option value="" ${!selectedVal ? 'selected' : ''}>${esc(emptyLabel)}</option>`;
    list.forEach(v => {
      const isSel = selectedVal === v ? 'selected' : '';
      html += `<option value="${esc(v)}" ${isSel}>${esc(v)}</option>`;
    });
    $(selector).html(html);
  };

  const isAdminRole = NineBoxUiHelper.canRoleEditNineBox();
  const isOperatorOpd = AppState.user && AppState.user.role === 'operator_opd';
  const opdScopeList = isOperatorOpd ? parseOpdAccessList(AppState.user.opd_list || AppState.user.opd_akses) : [];
  const isSingleOpd = isOperatorOpd && opdScopeList.length === 1;
  const opdOptions = isOperatorOpd && opdScopeList.length > 0 ? opdScopeList : AppState.master.opd;
  const selectedOpdVal = isSingleOpd ? opdScopeList[0] : (existingItem ? existingItem.opd : null);
  const lockOpdForMutasi = isOperatorOpd && (isSingleOpd || Boolean(existingItem && existingItem.id_record));
  const canonicalBoxes = (typeof BknRulesEngine !== 'undefined' && BknRulesEngine.RULES && BknRulesEngine.RULES.nineBox)
    ? [9, 8, 7, 6, 5, 4, 3, 2, 1].map(n => BknRulesEngine.RULES.nineBox.boxes[String(n)].canonicalLabel)
    : (AppState.master.tipe_box || []);
  const selectedBoxVal = isAdminRole && existingItem && existingItem.tipe_box
    ? ((typeof BknRulesEngine !== 'undefined' && BknRulesEngine.migrateLegacyTipeBoxLabel)
        ? BknRulesEngine.migrateLegacyTipeBoxLabel(existingItem.tipe_box)
        : existingItem.tipe_box)
    : '';
  setupField('#asn-opd', opdOptions, selectedOpdVal);
  $('#asn-opd').prop('disabled', lockOpdForMutasi);
  $('#asn-opd-mutasi-hint').toggleClass('d-none', !(isOperatorOpd && Boolean(existingItem && existingItem.id_record)));
  setupField('#asn-golongan', AppState.master.pangkat_golongan, existingItem ? existingItem.pangkat_golongan : null);
  setupField('#asn-eselon', AppState.master.eselon, existingItem ? existingItem.eselon : null);
  setupOptionalField('#asn-box', '-- Belum Dipetakan (Opsional) --', canonicalBoxes, selectedBoxVal);
  setupField('#asn-pendidikan', AppState.master.pendidikan, existingItem ? existingItem.pendidikan : null);
  setupField('#asn-status-pegawai', AppState.master.status_pegawai, existingItem ? existingItem.status_pegawai : null);

  // Atur visibilitas & keseimbangan grid form #modalAsn antara Admin dan Operator OPD
  $('#wrap-asn-box, #wrap-asn-tingkat-potensial, #wrap-asn-ninebox-rec').toggleClass('d-none', !isAdminRole);
  $('#col-asn-golongan, #col-asn-eselon')
    .toggleClass('col-md-4', isAdminRole)
    .toggleClass('col-md-6', !isAdminRole);
  $('#col-asn-predikat, #col-asn-kinerja-2thn, #col-asn-status-disiplin')
    .toggleClass('col-md-3', isAdminRole)
    .toggleClass('col-md-4', !isAdminRole);

  // Isi parameter teknis BKN & Penilaian 9-Box pada form modal ASN
  const exCf = (existingItem && existingItem.custom_fields) || {};
  $('#asn-tmt-pangkat').val(exCf.tmt_pangkat_terakhir || '');
  $('#asn-tmt-jabatan').val(exCf.tmt_jabatan_terakhir || '');
  $('#asn-tmt-kgb').val(exCf.tmt_kgb_terakhir || '');
  $('#asn-mkg-tahun').val(exCf.mkg_tahun !== undefined ? exCf.mkg_tahun : '');
  $('#asn-mkg-bulan').val(exCf.mkg_bulan !== undefined ? exCf.mkg_bulan : '');
  $('#asn-tahun-tunda-kgb').val(exCf.tahun_tunda_kgb !== undefined ? exCf.tahun_tunda_kgb : '');
  $('#asn-jenjang-jf').val(exCf.jenjang_jf || '');
  $('#asn-ak-kumulatif').val(exCf.angka_kredit_kumulatif !== undefined ? exCf.angka_kredit_kumulatif : '');
  $('#asn-predikat-kinerja').val(exCf.predikat_kinerja || '');
  $('#asn-kinerja-2thn').val(exCf.kinerja_2thn_status || '');
  $('#asn-tingkat-potensial').val(isAdminRole ? (exCf.tingkat_potensial || '') : '');
  $('#asn-status-disiplin').val(exCf.status_disiplin || '');
  $('#asn-gaji-pokok').val(exCf.gaji_pokok_terakhir || '');

  updateFormSkLabels(existingItem ? existingItem.status_pegawai : $('#asn-status-pegawai').val());

  // Render atribut kustom dinamis di formulir (kecualikan kolom teknis BKN yang sudah memiliki panel khusus)
  const techKeySet = (typeof SYSTEM_TECHNICAL_ASN_KEYS !== 'undefined' ? SYSTEM_TECHNICAL_ASN_KEYS : []);
  const customCats = (AppState.master._categories || []).filter(c => !c.isCore && !techKeySet.includes(c.key));
  const customContainer = $('#asn-custom-fields-container');
  if (customCats.length === 0) {
    customContainer.html('');
  } else {
    const existingCustom = (existingItem && existingItem.custom_fields) || {};
    let customHtml = '<div class="col-12"><hr class="my-1"><div class="fw-bold small text-primary"><i class="bi bi-sliders me-1"></i> Atribut Tambahan (Kustom)</div></div>';
    customCats.forEach(cat => {
      const options = AppState.master[cat.key] || [];
      const curVal = existingCustom[cat.key] || '';

      // Tentukan apakah field ini harus hidden secara default
      const pppkKeys = [PPPK_CONDITIONAL_KEYS.parent, ...Object.values(PPPK_CONDITIONAL_KEYS.children)];
      const isPppkField = pppkKeys.includes(cat.key);
      const hiddenClass = isPppkField ? ' d-none' : '';

      if (options.length > 0) {
        let optHtml = '<option value="">-- Pilih --</option>';
        options.forEach(opt => {
          const sel = curVal === opt ? 'selected' : '';
          optHtml += `<option value="${esc(opt)}" ${sel}>${esc(opt)}</option>`;
        });
        const fieldId = 'asn-custom-' + String(cat.key || '').replace(/[^a-zA-Z0-9_-]/g, '_');
        customHtml += `
          <div class="col-md-6${hiddenClass}">
            <label for="${esc(fieldId)}" class="form-label small fw-semibold"><i class="bi ${esc(cat.icon || 'bi-folder2')} me-1" aria-hidden="true"></i> ${esc(cat.title)}</label>
            <select id="${esc(fieldId)}" class="form-select input-custom-field" data-cat-key="${esc(cat.key)}">
              ${optHtml}
            </select>
          </div>
        `;
      } else {
        const fieldId = 'asn-custom-' + String(cat.key || '').replace(/[^a-zA-Z0-9_-]/g, '_');
        customHtml += `
          <div class="col-md-6${hiddenClass}">
            <label for="${esc(fieldId)}" class="form-label small fw-semibold"><i class="bi ${esc(cat.icon || 'bi-folder2')} me-1" aria-hidden="true"></i> ${esc(cat.title)}</label>
            <input type="text" id="${esc(fieldId)}" class="form-control input-custom-field" data-cat-key="${esc(cat.key)}" value="${esc(curVal)}" placeholder="Ketik ${esc(cat.title)}...">
          </div>
        `;
      }
    });
    customContainer.html(customHtml);

    // Attach change listener pada Jenis Jabatan PPPK untuk cascading
    customContainer.find(`[data-cat-key="${PPPK_CONDITIONAL_KEYS.parent}"]`).off('change.pppk').on('change.pppk', function () {
      const isPppk = String($('#asn-status-pegawai').val() || '').toUpperCase().includes('PPPK');
      applyPppkFieldVisibility(isPppk);
    });

    // Apply initial visibility berdasarkan status kepegawaian saat ini
    const currentStatus = existingItem ? existingItem.status_pegawai : $('#asn-status-pegawai').val();
    const isPppk = String(currentStatus || '').toUpperCase().includes('PPPK');
    applyPppkFieldVisibility(isPppk);
  }
  if (typeof updateRealtimeMkgDisplay === 'function') {
    updateRealtimeMkgDisplay();
  }
  if (typeof window !== 'undefined' && typeof window.initAsnModalPhotoState === 'function') {
    window.initAsnModalPhotoState(existingItem);
  }
}

function updateBulkDeleteState() {
  var checked = $('#table-asn tbody .cb-row-asn:checked').length;
  var btnBulk = $('#btn-bulk-delete');
  $('#bulk-delete-count').text(checked);
  if (checked > 0) {
    btnBulk.prop('disabled', false).attr('style', '');
  } else {
    btnBulk.prop('disabled', true).attr('style', 'display:none !important;');
  }
  var isAdmin = AppState.user && AppState.user.role === 'admin';
  var btnBulkVerify = $('#btn-bulk-verify');
  $('#bulk-verify-count').text(checked);
  if (isAdmin && checked > 0) {
    btnBulkVerify.prop('disabled', false).attr('style', '');
  } else {
    btnBulkVerify.prop('disabled', true).attr('style', 'display:none !important;');
  }
}

function renderAsnTable() {
  const isAdmin = AppState.user && AppState.user.role === 'admin';
  const isEditor = isAdmin || (AppState.user && AppState.user.role === 'operator_opd');
  const prevSearch = AppState.dtInstance ? AppState.dtInstance.search() : '';

  if (AppState.dtInstance) AppState.dtInstance.destroy();

  // Deteksi kategori kustom untuk dibuatkan kolom dinamis (kecualikan kolom teknis internal BKN)
  const techSetTbl = (typeof SYSTEM_TECHNICAL_ASN_KEYS !== 'undefined' ? SYSTEM_TECHNICAL_ASN_KEYS : []);
  const customCats = (AppState.master._categories || []).filter(c => !c.isCore && !techSetTbl.includes(c.key));

  const showBoxCol = NineBoxUiHelper.canRoleAccessNineBox();

  let theadHtml = `
    <tr>
      ${isEditor ? '<th width="2%" class="text-center admin-col"><input type="checkbox" id="cb-select-all-asn" aria-label="Pilih semua data ASN di halaman ini" title="Pilih Semua"></th>' : ''}
      <th width="3%">No</th>
      <th>NIP</th>
      <th>Nama Pegawai</th>
      <th>Jabatan</th>
      <th>Pangkat / Golongan</th>
      <th>Eselon</th>
      <th>OPD / Unit Kerja</th>
      <th>Pendidikan</th>
      <th>Status</th>
      <th>Tgl SK CPNS / PNS</th>
      ${showBoxCol ? '<th>Box Talenta</th>' : ''}
  `;

  customCats.forEach(cat => {
    theadHtml += `<th><i class="bi ${esc(cat.icon || 'bi-folder2')} me-1"></i>${esc(cat.title)}</th>`;
  });

  theadHtml += `
      <th>Verifikasi</th>
      <th class="admin-col">Aksi</th>
    </tr>
  `;
  $('#table-asn thead').html(theadHtml);
  $('#tbody-asn').empty();

  // PERF-01: Bangun definisi kolom DataTables berbasis JS array + deferRender: true
  // Hanya 10-25 baris halaman aktif yang dirender ke DOM (mulus untuk >10.000 baris)
  const dtColumns = [];

  if (isEditor) {
    dtColumns.push({
      data: 'id_record',
      className: 'text-center',
      orderable: false,
      searchable: false,
      render: function (val, type) {
        if (type !== 'display') return val || '';
        return `<input type="checkbox" class="cb-row-asn" aria-label="Pilih baris ASN" value="${esc(val)}">`;
      }
    });
  }

  dtColumns.push(
    {
      data: null,
      className: 'text-center text-muted',
      searchable: false,
      render: function (val, type, row, meta) {
        return meta.row + 1;
      }
    },
    {
      data: 'nip',
      className: 'fw-semibold font-monospace text-nowrap',
      render: function (val, type) {
        const nipStr = String(val || '');
        if (type !== 'display') return nipStr;
        const anatomy = parseNipAnatomy(nipStr);
        const gBadge = anatomy.valid
          ? (anatomy.genderCode === 1
              ? '<span class="badge bg-primary bg-opacity-10 text-primary border border-primary-subtle rounded-pill ms-1" style="font-size:0.68rem;"><i class="bi bi-gender-male me-1"></i>Pria</span>'
              : '<span class="badge bg-danger bg-opacity-10 text-danger border border-danger-subtle rounded-pill ms-1" style="font-size:0.68rem;"><i class="bi bi-gender-female me-1"></i>Wanita</span>')
          : '';
        const tooltipText = anatomy.valid
          ? ('Anatomi NIP BKN (' + anatomy.jenisAsn + '):&#10;'
             + '&bull; Lahir: ' + anatomy.tglLahir + ' (Digit 1-8)&#10;'
             + '&bull; Pengangkatan: ' + anatomy.pengangkatan + ' (Digit 9-14)&#10;'
             + '&bull; Jenis Kelamin: ' + anatomy.gender + ' (Digit 15: ' + anatomy.genderCode + ')&#10;'
             + '&bull; No. Urut: ' + anatomy.noUrut + ' (Digit 16-18)')
          : 'NIP tidak standar 18 digit';
        return '<span role="button" title="' + tooltipText + '">' + esc(nipStr) + ' ' + gBadge + '</span>';
      }
    },
    {
      data: 'nama',
      className: 'fw-semibold',
      render: function (val, type, item) {
        if (type !== 'display') return String(val || '');
        const avatarHtml = (typeof AsnPhotoManager !== 'undefined')
          ? AsnPhotoManager.renderAvatarHtml(item, 'sm')
          : '';
        return '<div class="d-flex align-items-center gap-2">' + avatarHtml + '<span>' + esc(val) + '</span></div>';
      }
    },
    {
      data: 'jabatan',
      render: function (val, type) { return type === 'display' ? esc(val) : String(val || ''); }
    },
    {
      data: 'pangkat_golongan',
      render: function (val, type) { return type === 'display' ? esc(val) : String(val || ''); }
    },
    {
      data: 'eselon',
      render: function (val, type) { return type === 'display' ? esc(val) : String(val || ''); }
    },
    {
      data: 'opd',
      render: function (val, type) { return type === 'display' ? esc(val) : String(val || ''); }
    },
    {
      data: 'pendidikan',
      render: function (val, type) { return type === 'display' ? esc(val || '-') : String(val || ''); }
    },
    {
      data: 'status_pegawai',
      render: function (val, type) {
        const stRaw = val || 'PNS';
        if (type !== 'display') return String(stRaw);
        const st = String(stRaw).toUpperCase();
        const isPppk = st.includes('PPPK');
        const stClass = isPppk ? 'bg-warning text-dark' : (st.includes('CPNS') ? 'bg-info text-dark' : 'bg-primary');
        return `<span class="badge ${stClass} rounded-pill">${esc(stRaw)}</span>`;
      }
    },
    {
      data: null,
      render: function (val, type, item) {
        const st = String(item.status_pegawai || 'PNS').toUpperCase();
        const isPppk = st.includes('PPPK');
        if (type !== 'display') {
          return String(item.tgl_sk_cpns || '') + ' ' + String(item.tgl_sk_pns || '');
        }
        const lbl1 = isPppk ? 'SK PPPK:' : 'CPNS:';
        const lbl2 = isPppk ? 'Selesai:' : 'PNS:';
        const sk1 = item.tgl_sk_cpns ? `<div><span class="text-muted small">${lbl1}</span> ${esc(item.tgl_sk_cpns)}</div>` : '';
        const sk2 = item.tgl_sk_pns ? `<div><span class="text-muted small">${lbl2}</span> ${esc(item.tgl_sk_pns)}</div>` : '';
        return (sk1 || sk2) ? `<div class="small lh-sm">${sk1}${sk2}</div>` : '<span class="text-muted">-</span>';
      }
    }
  );

  if (showBoxCol) {
    dtColumns.push({
      data: 'tipe_box',
      render: function (val, type) {
        if (type !== 'display') return String(val || '').trim() || 'Belum Dipetakan';
        return NineBoxUiHelper.formatBoxBadgeHtml(val);
      }
    });
  }

  customCats.forEach(cat => {
    dtColumns.push({
      data: null,
      render: function (val, type, item) {
        const raw = (item.custom_fields && item.custom_fields[cat.key]) || '-';
        if (type !== 'display') return String(raw);
        return `<span class="badge bg-light text-dark border">${esc(raw)}</span>`;
      }
    });
  });

  dtColumns.push({
    data: 'verifikasi_status',
    render: function (val, type, item) {
      if (typeof GovernanceUiHelper === 'undefined') return esc(val || 'Terverifikasi');
      if (type !== 'display') return GovernanceUiHelper.normalizeVerificationStatus(val);
      return GovernanceUiHelper.formatVerificationBadgeHtml(item);
    }
  });

  dtColumns.push({
    data: null,
    orderable: false,
    searchable: false,
    render: function (val, type, item) {
      if (type !== 'display') return '';
      const isPendingVerif = typeof GovernanceUiHelper !== 'undefined' &&
        GovernanceUiHelper.normalizeVerificationStatus(item.verifikasi_status) === 'Perlu Verifikasi';
      return `
        <div class="d-flex gap-1">
          <button class="btn btn-outline-info btn-sm py-0 px-2 btn-earsip-row" data-id="${esc(item.id_record)}" data-nip="${esc(item.nip)}" title="Buka Manajemen Berkas Digital E-Arsip">
            <i class="bi bi-folder2-open"></i>
          </button>
          <button class="btn btn-outline-dark btn-sm py-0 px-2 btn-riwayat-row" data-id="${esc(item.id_record)}" data-nip="${esc(item.nip)}" title="Lihat &amp; Catat Riwayat Karir / SK">
            <i class="bi bi-journal-bookmark-fill"></i>
          </button>
          <button class="btn btn-outline-secondary btn-sm py-0 px-2 btn-print-profile" data-id="${esc(item.id_record)}" title="Cetak Lembar Profil &amp; Biodata (PDF 1 Lembar)">
            <i class="bi bi-printer-fill"></i>
          </button>
          ${(isAdmin && isPendingVerif) ? `
            <button class="btn btn-outline-success btn-sm py-0 px-2 btn-verify-row" data-id="${esc(item.id_record)}" title="Verifikasi Data ASN ini">
              <i class="bi bi-patch-check-fill"></i>
            </button>
          ` : ''}
          ${isEditor ? `
            <button class="btn btn-outline-primary btn-sm py-0 px-2 btn-edit-row" data-id="${esc(item.id_record)}" title="Edit Data ASN">
              <i class="bi bi-pencil-square"></i>
            </button>
            <button class="btn btn-outline-danger btn-sm py-0 px-2 btn-delete-row" data-id="${esc(item.id_record)}" title="Hapus Data ASN">
              <i class="bi bi-trash"></i>
            </button>
          ` : ''}
        </div>
      `;
    }
  });

  AppState.dtInstance = $('#table-asn').DataTable({
    data: AppState.asnList,
    columns: dtColumns,
    order: [],
    deferRender: true,
    pageLength: 10,
    lengthMenu: [10, 25, 50, 100],
    createdRow: function (row, item) {
      if (item && item.id_record) {
        $(row).attr('data-id', item.id_record);
      }
    },
    drawCallback: function () {
      $('#cb-select-all-asn').prop('checked', false);
      updateBulkDeleteState();
      if (typeof window.updateFilterVerifyBanner === 'function') {
        window.updateFilterVerifyBanner();
      }
      if (typeof AsnPhotoManager !== 'undefined') {
        AsnPhotoManager.hydrateVisibleAvatars(document.getElementById('table-asn'));
      }
    },
    language: {
      search: 'Cari Nama / NIP:',
      lengthMenu: 'Tampilkan _MENU_ baris',
      info: 'Menampilkan _START_ - _END_ dari _TOTAL_ data ASN',
      infoEmpty: 'Tidak ada data yang sesuai',
      infoFiltered: '(disaring dari total _MAX_ data)',
      zeroRecords: 'Data ASN tidak ditemukan.',
      paginate: { previous: 'Sebelumnya', next: 'Berikutnya' }
    }
  });

  if (prevSearch) {
    AppState.dtInstance.search(prevSearch).draw();
  }

  // Reset checkbox state saat render ulang
  updateBulkDeleteState();
}

/**
 * ========================================================================
 * FUNGSI EKSPOR DATA TERFILTER KE EXCEL (.XLSX) & PDF BERLOGO
 * ========================================================================
 */
function getCurrentlyFilteredAsnRows() {
  if (!AppState.dtInstance) return [];
  return AppState.dtInstance.rows({ search: 'applied', order: 'applied' }).data().toArray().filter(Boolean);
}

function getActiveFilterSummaryText() {
  const parts = [];
  const fOpd = $('#filter-opd').val();
  const fGol = $('#filter-golongan').val();
  const fEse = $('#filter-eselon').val();
  const fBox = $('#filter-box').val();
  const fPend = $('#filter-pendidikan').val();
  const fStatus = $('#filter-status').val();
  const fSearch = AppState.dtInstance ? AppState.dtInstance.search().trim() : '';

  if (fOpd) parts.push('OPD: ' + fOpd);
  if (fGol) parts.push('Golongan: ' + fGol);
  if (fEse) parts.push('Eselon: ' + fEse);
  if (fPend) parts.push('Pendidikan: ' + fPend);
  if (fStatus) parts.push('Status: ' + fStatus);
  if (fBox && NineBoxUiHelper.canRoleAccessNineBox()) {
    parts.push('Box Talenta: ' + (fBox === '__UNMAPPED__' ? 'Belum Dipetakan' : fBox));
  }
  const fVerif = $('#filter-verifikasi').val();
  if (fVerif) parts.push('Verifikasi: ' + fVerif);
  const fGender = $('#filter-gender').val();
  if (fGender) parts.push('Jenis Kelamin: ' + fGender);
  const fMkg = $('#filter-mkg').val();
  if (fMkg) parts.push('Kriteria MKG: ' + $('#filter-mkg option:selected').text());
  if (fSearch) parts.push('Kata Kunci: "' + fSearch + '"');

  return parts.length > 0 ? parts.join(' | ') : 'Semua Data ASN (Tanpa Filter)';
}

function exportFilteredToExcel() {
  const rows = getCurrentlyFilteredAsnRows();
  if (rows.length === 0) {
    Swal.fire('Data Kosong', 'Tidak ada baris data ASN pada hasil filter saat ini untuk diekspor.', 'info');
    return;
  }

  // Deteksi kategori kustom (non-core)
  const customCats = (AppState.master && AppState.master._categories || []).filter(c => !c.isCore);

  const showBoxExport = NineBoxUiHelper.canRoleAccessNineBox();
  const baseHeaders = ['No', 'NIP', 'Jenis Kelamin', 'Nama Pegawai', 'Jabatan', 'Pangkat / Golongan', 'Masa Kerja (MKG)', 'Eselon', 'OPD / Unit Kerja', 'Pendidikan Terakhir', 'Status Kepegawaian', 'Tanggal SK CPNS', 'Tanggal SK PNS'];
  if (showBoxExport) baseHeaders.push('Box Talenta');
  const customHeaders = customCats.map(c => c.title);
  const headerRow = baseHeaders.concat(customHeaders);

  const sheetRows = [
    ['PEMERINTAH KABUPATEN LEBONG - LAPORAN BANK DATA ASN'],
    ['Kriteria Filter: ' + getActiveFilterSummaryText()],
    ['Dicetak pada: ' + new Date().toLocaleString('id-ID') + ' | Oleh: ' + (AppState.user ? AppState.user.nama_lengkap : '-')],
    [],
    headerRow
  ];

  rows.forEach((item, idx) => {
    const anatomy = parseNipAnatomy(item.nip);
    const mkgInfo = calculateMasaKerja(item);
    const rowData = [
      idx + 1,
      String(item.nip),
      anatomy.gender,
      item.nama,
      item.jabatan,
      item.pangkat_golongan,
      mkgInfo.text,
      item.eselon,
      item.opd,
      item.pendidikan || '-',
      item.status_pegawai || 'PNS',
      item.tgl_sk_cpns || '-',
      item.tgl_sk_pns || '-'
    ];
    if (showBoxExport) rowData.push(item.tipe_box || 'Belum Dipetakan');
    customCats.forEach(c => {
      const val = (item.custom_fields && item.custom_fields[c.key]) ? item.custom_fields[c.key] : '-';
      rowData.push(val);
    });
    sheetRows.push(rowData);
  });

  const ws = XLSX.utils.aoa_to_sheet(sheetRows);

  // Paksa kolom NIP bertipe String ('s') agar 18 digit utuh di Microsoft Excel
  for (let i = 0; i < rows.length; i++) {
    const cellAddr = XLSX.utils.encode_cell({ r: i + 5, c: 1 });
    if (ws[cellAddr]) {
      ws[cellAddr].t = 's';
      ws[cellAddr].z = '@';
    }
  }

  const cols = [
    { wch: 5 },  // No
    { wch: 22 }, // NIP
    { wch: 30 }, // Nama
    { wch: 28 }, // Jabatan
    { wch: 24 }, // Pangkat/Golongan
    { wch: 20 }, // Eselon
    { wch: 32 }, // OPD
    { wch: 24 }, // Pendidikan
    { wch: 18 }, // Status
    { wch: 16 }, // Tgl SK CPNS
    { wch: 16 }, // Tgl SK PNS
    { wch: 14 }  // Box Talenta
  ];
  customCats.forEach(() => {
    cols.push({ wch: 22 });
  });
  ws['!cols'] = cols;

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Data_ASN');
  const out = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
  saveBlobCompat(new Blob([out], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), `Bank_Data_ASN_Lebong_${buildTimestampSlug()}.xlsx`);
}

function exportFilteredToPdf() {
  const rows = getCurrentlyFilteredAsnRows();
  if (rows.length === 0) {
    Swal.fire('Data Kosong', 'Tidak ada baris data ASN pada hasil filter saat ini untuk dicetak ke PDF.', 'info');
    return;
  }

  if (!window.jspdf || !window.jspdf.jsPDF) {
    Swal.fire('Library Belum Siap', 'Komponen pembuat PDF (jsPDF) belum selesai dimuat. Periksa koneksi lalu coba lagi.', 'error');
    return;
  }

  try {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
    const logoBase64 = $('#server-logo-data').val() || '';

    let textStartX = 14;
    if (logoBase64.startsWith('data:image')) {
      try {
        const imgFormat = (logoBase64.includes('image/jpeg') || logoBase64.includes('image/jpg')) ? 'JPEG' : 'PNG';
        doc.addImage(logoBase64, imgFormat, 14, 8, 16, 18.5);
        textStartX = 34;
      } catch (e) { }
    }

    doc.setFontSize(13);
    doc.setFont('helvetica', 'bold');
    doc.text('PEMERINTAH KABUPATEN LEBONG', textStartX, 14);
    doc.setFontSize(11);
    doc.text('LAPORAN BANK DATA APARATUR SIPIL NEGARA (ASN)', textStartX, 19.5);

    doc.setFontSize(8.5);
    doc.setFont('helvetica', 'normal');
    doc.text('Filter Aktif : ' + getActiveFilterSummaryText(), textStartX, 24.5);
    doc.text(
      `Total Data : ${rows.length} Pegawai   |   Dicetak : ${new Date().toLocaleString('id-ID')}   |   Pengguna : ${AppState.user ? AppState.user.nama_lengkap : '-'}`,
      14,
      31.5
    );

    // Deteksi kategori kustom (non-core)
    const customCats = (AppState.master && AppState.master._categories || []).filter(c => !c.isCore);
    const showBoxPdf = NineBoxUiHelper.canRoleAccessNineBox();

    const bodyData = rows.map((item, idx) => {
      const st = String(item.status_pegawai || 'PNS').toUpperCase();
      const isPppk = st.includes('PPPK');
      const lbl1 = isPppk ? 'PPPK: ' : 'CPNS: ';
      const lbl2 = isPppk ? 'Selesai: ' : 'PNS: ';

      const sks = [];
      if (item.tgl_sk_cpns) sks.push(lbl1 + item.tgl_sk_cpns);
      if (item.tgl_sk_pns) sks.push(lbl2 + item.tgl_sk_pns);
      const anatomy = parseNipAnatomy(item.nip);
      const lpLabel = anatomy.genderCode === 1 ? 'Pria' : (anatomy.genderCode === 2 ? 'Wanita' : '-');
      const row = [
        idx + 1,
        item.nip,
        lpLabel,
        item.nama,
        item.jabatan,
        item.pangkat_golongan,
        item.opd,
        item.pendidikan || '-',
        item.status_pegawai || 'PNS',
        sks.length ? sks.join('\n') : '-'
      ];
      if (showBoxPdf) row.push(item.tipe_box || 'Belum Dipetakan');
      customCats.forEach(c => {
        const val = (item.custom_fields && item.custom_fields[c.key]) ? item.custom_fields[c.key] : '-';
        row.push(val);
      });
      return row;
    });

    const headRow = ['No', 'NIP', 'L/P', 'Nama Pegawai', 'Jabatan', 'Pangkat/Gol', 'OPD / Unit Kerja', 'Pendidikan', 'Status', 'Riwayat SK'];
    if (showBoxPdf) headRow.push('Box');
    customCats.forEach(c => headRow.push(c.title));

    const numCols = headRow.length;
    let fontSize = 7.5;
    let cellPad = 2;
    if (numCols > 14) {
      fontSize = 6;
      cellPad = 1;
    } else if (numCols > 10) {
      fontSize = 6.8;
      cellPad = 1.4;
    }

    doc.autoTable({
      startY: 34.5,
      head: [headRow],
      body: bodyData,
      theme: 'grid',
      styles: { fontSize: fontSize, cellPadding: cellPad, valign: 'middle' },
      headStyles: { fillColor: [15, 23, 42], textColor: 255, fontStyle: 'bold' },
      columnStyles: {
        0: { halign: 'center', cellWidth: 8 },
        1: { cellWidth: 28 },
        7: { halign: 'center', cellWidth: 16 },
        9: { halign: 'center', cellWidth: 16 }
      },
      didDrawPage: function (data) {
        const pageCount = doc.internal.getNumberOfPages();
        doc.setFontSize(8);
        doc.setTextColor(120);
        doc.text(
          'Halaman ' + data.pageNumber + ' dari ' + pageCount,
          doc.internal.pageSize.getWidth() - 35,
          doc.internal.pageSize.getHeight() - 8
        );
      }
    });

    saveBlobCompat(doc.output('blob'), `Laporan_Bank_Data_ASN_Lebong_${buildTimestampSlug()}.pdf`);
  } catch (err) {
    Swal.fire('Gagal Mencetak PDF', (err && err.message) ? err.message : 'Terjadi kesalahan saat membuat laporan PDF.', 'error');
  }
}

function generateBiodataDocId() {
  if (window.crypto && typeof window.crypto.randomUUID === 'function') {
    return 'BIO-' + window.crypto.randomUUID().replace(/-/g, '').slice(0, 16).toUpperCase();
  }
  const randPart = Math.random().toString(36).slice(2, 10).toUpperCase();
  return 'BIO-' + Date.now().toString(36).toUpperCase() + randPart;
}

function buildQrWithLogoDataUrl(text, logoBase64) {
  return new Promise(function (resolve) {
    try {
      if (typeof window.qrcode !== 'function') {
        resolve('');
        return;
      }
      const qr = window.qrcode(0, 'H');
      qr.addData(String(text || ''), 'Byte');
      qr.make();

      const moduleCount = qr.getModuleCount();
      const quietModules = 2;
      const totalModules = moduleCount + quietModules * 2;
      const cellSize = Math.max(4, Math.floor(360 / totalModules));
      const canvasSize = totalModules * cellSize;

      const canvas = document.createElement('canvas');
      canvas.width = canvasSize;
      canvas.height = canvasSize;
      const ctx = canvas.getContext('2d');

      // Latar belakang putih bersih (quiet zone)
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvasSize, canvasSize);

      // Modul QR kontras tinggi
      ctx.fillStyle = '#0f172a';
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

      if (!logoBase64 || !logoBase64.startsWith('data:image')) {
        resolve(canvas.toDataURL('image/png'));
        return;
      }

      const img = new Image();
      let settled = false;
      const finish = function (withLogo) {
        if (settled) return;
        settled = true;
        if (withLogo) {
          try {
            // Area logo tengah <= 22% lebar QR agar tetap aman untuk ECL H (30%)
            const boxSize = Math.round(canvasSize * 0.23);
            const boxX = Math.round((canvasSize - boxSize) / 2);
            const boxY = Math.round((canvasSize - boxSize) / 2);
            const radius = Math.max(4, Math.round(boxSize * 0.14));

            ctx.save();
            ctx.beginPath();
            ctx.moveTo(boxX + radius, boxY);
            ctx.lineTo(boxX + boxSize - radius, boxY);
            ctx.quadraticCurveTo(boxX + boxSize, boxY, boxX + boxSize, boxY + radius);
            ctx.lineTo(boxX + boxSize, boxY + boxSize - radius);
            ctx.quadraticCurveTo(boxX + boxSize, boxY + boxSize, boxX + boxSize - radius, boxY + boxSize);
            ctx.lineTo(boxX + radius, boxY + boxSize);
            ctx.quadraticCurveTo(boxX, boxY + boxSize, boxX, boxY + boxSize - radius);
            ctx.lineTo(boxX, boxY + radius);
            ctx.quadraticCurveTo(boxX, boxY, boxX + radius, boxY);
            ctx.closePath();
            ctx.fillStyle = '#ffffff';
            ctx.fill();
            ctx.lineWidth = Math.max(1.5, cellSize * 0.3);
            ctx.strokeStyle = '#cbd5e1';
            ctx.stroke();
            ctx.restore();

            const innerPad = Math.max(4, Math.round(boxSize * 0.11));
            const maxW = boxSize - innerPad * 2;
            const maxH = boxSize - innerPad * 2;
            const natW = img.naturalWidth || maxW;
            const natH = img.naturalHeight || maxH;
            const scale = Math.min(maxW / natW, maxH / natH);
            const drawW = natW * scale;
            const drawH = natH * scale;
            const drawX = boxX + (boxSize - drawW) / 2;
            const drawY = boxY + (boxSize - drawH) / 2;
            ctx.drawImage(img, drawX, drawY, drawW, drawH);
          } catch (e) { }
        }
        resolve(canvas.toDataURL('image/png'));
      };

      img.onload = function () { finish(true); };
      img.onerror = function () { finish(false); };
      setTimeout(function () { finish(false); }, 1800);
      img.src = logoBase64;
    } catch (e) {
      resolve('');
    }
  });
}

async function generateAsnResumePdf(item) {
  if (!item) {
    Swal.fire('Data Tidak Valid', 'Data pegawai tidak ditemukan untuk dicetak.', 'error');
    return;
  }

  showLoading('Menyiapkan Lembar Biodata PDF & QR Verifikasi...');
  try {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const logoBase64 = $('#server-logo-data').val() || '';

    const docId = generateBiodataDocId();
    const baseAppUrl = (AppState.webAppUrl || '').trim();
    const qrTargetUrl = baseAppUrl
      ? baseAppUrl + (baseAppUrl.includes('?') ? '&' : '?') + 'biodata=' + encodeURIComponent(docId)
      : window.location.origin + window.location.pathname + '?biodata=' + encodeURIComponent(docId);
    const qrPngDataUrl = await buildQrWithLogoDataUrl(qrTargetUrl, logoBase64);

    let pasfotoJpegUri = '';
    if (typeof AsnPhotoManager !== 'undefined') {
      const rawPhotoUri = await AsnPhotoManager.ensurePhotoByItem(item);
      if (rawPhotoUri && rawPhotoUri.indexOf('data:image/') === 0) {
        pasfotoJpegUri = await AsnPhotoManager.cropDataUrlForPdfPasfoto(rawPhotoUri, 300, 400);
      }
    }

    // 1. KOP SURAT RESMI PEMKAB LEBONG
    let hasLogo = false;
    if (logoBase64 && logoBase64.startsWith('data:image')) {
      try {
        const imgFormat = (logoBase64.includes('image/jpeg') || logoBase64.includes('image/jpg')) ? 'JPEG' : 'PNG';
        // Ukuran logo proporsional: x=14, y=7.5, w=17.5, h=20.5 (selesai di y=28, tidak menabrak garis)
        doc.addImage(logoBase64, imgFormat, 14, 7.5, 17.5, 20.5);
        hasLogo = true;
      } catch (e) {
        hasLogo = false;
      }
    }

    // Titik tengah teks kop (jika ada logo, titik tengah antara sisi kanan logo dan margin kanan)
    const textCenterX = hasLogo ? 114 : 105;

    // Teks Kop Surat Dinas Resmi
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12.5);
    doc.text('PEMERINTAH KABUPATEN LEBONG', textCenterX, 12, { align: 'center' });
    doc.setFontSize(10.5);
    doc.text('BADAN KEPEGAWAIAN DAN PENGEMBANGAN SUMBER DAYA MANUSIA', textCenterX, 17, { align: 'center' });
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.text('Jalan Raya Muara Aman - Curup Km. 05, Kompleks Perkantoran Jalur Dua, Tubei', textCenterX, 21.5, { align: 'center' });
    doc.setFontSize(7.5);
    doc.text('Laman Resmi: bkpsdm.lebongkab.go.id | Email: bkpsdm@lebongkab.go.id | Kode Pos 39265', textCenterX, 25.5, { align: 'center' });

    // Garis Dobel Pembatas Kop (Tebal di atas, tipis di bawah, rapi tanpa tertabrak logo)
    doc.setDrawColor(30, 41, 59);
    doc.setLineWidth(0.85);
    doc.line(14, 29.5, 196, 29.5);
    doc.setLineWidth(0.25);
    doc.line(14, 30.5, 196, 30.5);

    // 2. JUDUL DOKUMEN
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text('LEMBAR BIODATA & PROFIL APARATUR SIPIL NEGARA (ASN)', 105, 36.5, { align: 'center' });
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.text('Nomor Registrasi: ' + docId + ' | Status: Terverifikasi Sistem Bank Data ASN BKPSDM', 105, 40.5, { align: 'center' });

    // Anatomi NIP & Usia
    const anatomy = parseNipAnatomy(item.nip);
    const st = String(item.status_pegawai || 'PNS').toUpperCase();
    const isPppk = st.includes('PPPK');

    let ageText = '-';
    if (anatomy.valid) {
      const thnLahir = parseInt(item.nip.substring(0, 4), 10);
      const blnLahir = parseInt(item.nip.substring(4, 6), 10);
      const now = new Date();
      const curY = now.getFullYear();
      const curM = now.getMonth() + 1;
      const age = curY - thnLahir - (curM < blnLahir ? 1 : 0);
      ageText = age + ' Tahun';
    }

    let formattedNip = item.nip || '-';
    if (item.nip && item.nip.length === 18) {
      formattedNip = item.nip.substring(0, 8) + ' ' + item.nip.substring(8, 14) + ' ' + item.nip.substring(14, 15) + ' ' + item.nip.substring(15, 18);
    }

    // 3A. BAGIAN I IDENTITAS PRIBADI (KIRI 150 MM) + BINGKAI PASFOTO 3x4 (KANAN 28x36 MM)
    const identityTableData = [
      [{ content: 'I. IDENTITAS PRIBADI PEGAWAI', colSpan: 2, styles: { fillColor: [241, 245, 249], fontStyle: 'bold', textColor: [30, 41, 59] } }],
      [
        { content: 'Nomor Induk Pegawai (NIP)', styles: { fontStyle: 'bold' } },
        { content: formattedNip + ' (' + (anatomy.jenisAsn || 'ASN') + ')' }
      ],
      [
        { content: 'Nama Lengkap (dan Gelar)', styles: { fontStyle: 'bold' } },
        { content: item.nama || '-', styles: { fontStyle: 'bold' } }
      ],
      [
        { content: 'Jenis Kelamin', styles: { fontStyle: 'bold' } },
        { content: anatomy.gender + ' (Digit 15: ' + anatomy.genderCode + ')' }
      ],
      [
        { content: 'Tanggal Lahir / Usia', styles: { fontStyle: 'bold' } },
        { content: (anatomy.tglLahir || '-') + ' (' + ageText + ')' }
      ],
      [
        { content: 'Pendidikan / Ijazah Terakhir', styles: { fontStyle: 'bold' } },
        { content: item.pendidikan || '-' }
      ]
    ];

    doc.autoTable({
      startY: 44,
      margin: { left: 14 },
      tableWidth: 150,
      body: identityTableData,
      theme: 'grid',
      styles: { fontSize: 8, cellPadding: 1.8, textColor: [30, 41, 59], lineColor: [203, 213, 225], lineWidth: 0.2 },
      columnStyles: {
        0: { cellWidth: 46, fillColor: [248, 250, 252] },
        1: { cellWidth: 104 }
      }
    });

    const sec1EndY = doc.lastAutoTable.finalY;

    // Bingkai Pasfoto 3x4 (x=168, y=44, w=28, h=36)
    const photoBoxX = 168;
    const photoBoxY = 44;
    const photoBoxW = 28;
    const photoBoxH = 36;
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(203, 213, 225);
    doc.setLineWidth(0.25);
    doc.roundedRect(photoBoxX, photoBoxY, photoBoxW, photoBoxH, 1.2, 1.2, 'FD');

    let photoDrawn = false;
    if (pasfotoJpegUri && pasfotoJpegUri.indexOf('data:image/') === 0) {
      try {
        const pFmt = pasfotoJpegUri.indexOf('image/png') !== -1 ? 'PNG' : 'JPEG';
        doc.addImage(pasfotoJpegUri, pFmt, photoBoxX + 1, photoBoxY + 1, photoBoxW - 2, photoBoxH - 2);
        photoDrawn = true;
      } catch (e) {
        photoDrawn = false;
      }
    }

    if (!photoDrawn) {
      const monoCx = photoBoxX + photoBoxW / 2;
      const monoCy = photoBoxY + 14.5;
      const monoInitials = typeof extractAsnInitials === 'function'
        ? extractAsnInitials(item.nama)
        : 'ASN';
      doc.setFillColor(217, 236, 232);
      doc.setDrawColor(15, 118, 110);
      doc.setLineWidth(0.3);
      doc.circle(monoCx, monoCy, 8.2, 'FD');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10.5);
      doc.setTextColor(11, 70, 65);
      doc.text(monoInitials, monoCx, monoCy + 1.3, { align: 'center' });
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(6.5);
      doc.setTextColor(100, 116, 139);
      doc.text('Pasfoto 3x4', monoCx, photoBoxY + 28.5, { align: 'center' });
      doc.text('(Opsional)', monoCx, photoBoxY + 32, { align: 'center' });
    }

    // 3B. TABEL BAGIAN II, III, & IV (LEBAR PENUH 182 MM)
    const tableData = [
      [{ content: 'II. STATUS KEPEGAWAIAN & UNIT KERJA', colSpan: 4, styles: { fillColor: [241, 245, 249], fontStyle: 'bold', textColor: [30, 41, 59] } }],
      [
        { content: 'Status Pegawai', styles: { fontStyle: 'bold' } },
        { content: item.status_pegawai || 'PNS' },
        { content: 'Pangkat / Golongan Ruang', styles: { fontStyle: 'bold' } },
        { content: item.pangkat_golongan || '-' }
      ],
      [
        { content: 'Jabatan Saat Ini', styles: { fontStyle: 'bold' } },
        { content: item.jabatan || '-', styles: { fontStyle: 'bold' } },
        { content: 'Jenjang Eselon / Formasi', styles: { fontStyle: 'bold' } },
        { content: item.eselon || '-' }
      ],
      [
        { content: 'Organisasi Perangkat Daerah (OPD)', styles: { fontStyle: 'bold' } },
        { content: item.opd || '-', colSpan: 3 }
      ],
      ...(NineBoxUiHelper.canRoleAccessNineBox()
        ? [[
            { content: 'Posisi Box Talenta (9-Box Matrix)', styles: { fontStyle: 'bold' } },
            { content: item.tipe_box || 'Belum Dipetakan', colSpan: 3 }
          ]]
        : []),

      [{ content: 'III. RIWAYAT SK & PENETAPAN RESMI', colSpan: 4, styles: { fillColor: [241, 245, 249], fontStyle: 'bold', textColor: [30, 41, 59] } }],
      [
        { content: isPppk ? 'TMT Pengangkatan PPPK' : 'Tanggal SK CPNS', styles: { fontStyle: 'bold' } },
        { content: item.tgl_sk_cpns || (anatomy.pengangkatan || '-') },
        { content: isPppk ? 'Tgl Berakhir Kontrak PPPK' : 'Tanggal SK PNS (100%)', styles: { fontStyle: 'bold' } },
        { content: item.tgl_sk_pns || '-' }
      ],
      [
        { content: 'Masa Kerja Golongan (MKG)', styles: { fontStyle: 'bold' } },
        { content: (() => { const m = calculateMasaKerja(item); return m.text + (m.isEstimated ? ' (Estimasi NIP)' : ''); })() },
        { content: 'Proyeksi KGB Berikutnya', styles: { fontStyle: 'bold' } },
        { content: (() => { const m = calculateMasaKerja(item); return m.nextKgbDate || '-'; })() }
      ]
    ];

    // Kategori Kustom non-teknis (mengecualikan foto_file_id dan kolom teknis BKN)
    const cf = item.custom_fields || {};
    const customEntries = typeof filterBiodataCustomEntries === 'function'
      ? filterBiodataCustomEntries(cf)
      : Object.entries(cf).filter(e => e[0] !== 'foto_file_id' && e[1] && e[1] !== '-');
    if (customEntries.length > 0) {
      tableData.push([{ content: 'IV. INFORMASI ADMINISTRASI KHUSUS', colSpan: 4, styles: { fillColor: [241, 245, 249], fontStyle: 'bold', textColor: [30, 41, 59] } }]);

      for (let i = 0; i < customEntries.length; i += 2) {
        const e1 = customEntries[i];
        const e2 = customEntries[i + 1];

        const getTitle = (k) => {
          const cat = (AppState.master && AppState.master._categories || []).find(c => c.key === k);
          return cat ? cat.title : k.replace(/_/g, ' ').toUpperCase();
        };

        if (e2) {
          tableData.push([
            { content: getTitle(e1[0]), styles: { fontStyle: 'bold' } },
            { content: String(e1[1]) },
            { content: getTitle(e2[0]), styles: { fontStyle: 'bold' } },
            { content: String(e2[1]) }
          ]);
        } else {
          tableData.push([
            { content: getTitle(e1[0]), styles: { fontStyle: 'bold' } },
            { content: String(e1[1]), colSpan: 3 }
          ]);
        }
      }
    }

    const sec2StartY = Math.max(sec1EndY, photoBoxY + photoBoxH) + 2.5;
    doc.autoTable({
      startY: sec2StartY,
      body: tableData,
      theme: 'grid',
      styles: { fontSize: 8, cellPadding: 1.8, textColor: [30, 41, 59], lineColor: [203, 213, 225], lineWidth: 0.2 },
      columnStyles: {
        0: { cellWidth: 42, fillColor: [248, 250, 252] },
        1: { cellWidth: 49 },
        2: { cellWidth: 42, fillColor: [248, 250, 252] },
        3: { cellWidth: 49 }
      }
    });

    let signY = doc.lastAutoTable.finalY + 8;
    if (signY > 235) {
      doc.addPage();
      signY = 24;
    }

    const now = new Date();
    const bulanList = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
    const dateStr = now.getDate() + ' ' + bulanList[now.getMonth()] + ' ' + now.getFullYear();

    // 4. BAGIAN PENGESAHAN BKPSDM DENGAN QR CODE BERLOGO DI TENGAH
    const signCenterX = 155;
    doc.setTextColor(15, 23, 42);
    doc.setFontSize(8.5);
    doc.setFont('helvetica', 'normal');
    doc.text('Tubei, ' + dateStr, signCenterX, signY, { align: 'center' });
    doc.text('Mengetahui / Mengesahkan,', signCenterX, signY + 4.5, { align: 'center' });
    doc.setFont('helvetica', 'bold');
    doc.text('KEPALA BKPSDM KABUPATEN LEBONG', signCenterX, signY + 9, { align: 'center' });

    // QR Code tepat di atas tulisan A. ROPIK, S.Sos (22 x 22 mm)
    const qrSizeMm = 22;
    const qrX = signCenterX - (qrSizeMm / 2);
    const qrY = signY + 11.5;
    if (qrPngDataUrl && qrPngDataUrl.startsWith('data:image')) {
      doc.addImage(qrPngDataUrl, 'PNG', qrX, qrY, qrSizeMm, qrSizeMm);
    }

    doc.setFont('helvetica', 'bold');
    doc.text('A. ROPIK, S.Sos', signCenterX, signY + 38, { align: 'center' });
    doc.setFont('helvetica', 'normal');
    doc.text('NIP. 197905262011011001', signCenterX, signY + 42.5, { align: 'center' });

    // 5. FOOTER RESMI
    doc.setFontSize(6.8);
    doc.setTextColor(148, 163, 184);
    doc.text('Dokumen Lembar Profil & Biodata ASN ini diterbitkan resmi melalui Aplikasi Bank Data ASN Kabupaten Lebong. Pindai QR Code untuk mengunduh salinan resmi.', 105, 287, { align: 'center' });

    // Siapkan nama berkas & unggah salinan PDF ke Google Drive agar QR Code langsung aktif
    const cleanName = (item.nama || 'Pegawai').replace(/[^a-zA-Z0-9]/g, '_');
    const fileName = 'Biodata_ASN_' + (item.nip || '000') + '_' + cleanName + '.pdf';
    const pdfBlob = doc.output('blob');
    const pdfDataUri = doc.output('datauristring');
    const pdfBase64 = pdfDataUri.indexOf(',') !== -1 ? pdfDataUri.split(',')[1] : '';

    if (pdfBase64 && AppState.token && typeof google !== 'undefined' && google.script && google.script.run) {
      await new Promise(function (resolve) {
        google.script.run
          .withSuccessHandler(function () {
            hideLoading();
            saveBlobCompat(pdfBlob, fileName);
            Swal.fire({
              toast: true,
              position: 'top-end',
              icon: 'success',
              title: 'PDF Biodata diunduh & tautan QR aktif di Drive',
              showConfirmButton: false,
              timer: 3200
            });
            resolve();
          })
          .withFailureHandler(function (err) {
            hideLoading();
            saveBlobCompat(pdfBlob, fileName);
            Swal.fire({
              icon: 'warning',
              title: 'PDF Diunduh (Arsip QR Gagal Disimpan)',
              text: 'File PDF tetap berhasil diunduh, namun tautan QR belum tersimpan ke Google Drive: ' + (err && err.message ? err.message : 'Kesalahan server.')
            });
            resolve();
          })
          .saveBiodataPdf(AppState.token, {
            docId: docId,
            nip: item.nip || '',
            nama_pegawai: item.nama || '',
            fileName: fileName,
            pdfBase64: pdfBase64
          });
      });
    } else {
      hideLoading();
      saveBlobCompat(pdfBlob, fileName);
    }
  } catch (err) {
    hideLoading();
    Swal.fire('Gagal Mencetak PDF', err && err.message ? err.message : 'Terjadi kesalahan saat membuat PDF biodata.', 'error');
  }
}

// ==========================================
// FASE 4: STANDAR FORMAT EKSPOR NOMINATIF SIASN BKN
// ==========================================

/**
 * Memisahkan gelar depan, nama murni, dan gelar belakang dari nama lengkap ASN.
 * Standar kompatibel SIASN BKN.
 */
function parseGelarDanNama(rawName) {
  if (!rawName) return { gelarDepan: '', namaMurni: '', gelarBelakang: '' };
  let str = String(rawName).trim();

  // Deteksi gelar depan populer
  const gelarDepanPatterns = /^(dr\.|drg\.|drs\.|dra\.|ir\.|h\.|hj\.|prof\.|prof\. dr\.|k\.h\.)\s+/i;
  let gelarDepan = '';
  const matchDepan = str.match(gelarDepanPatterns);
  if (matchDepan) {
    gelarDepan = matchDepan[1].trim();
    str = str.substring(matchDepan[0].length).trim();
  }

  // Pisahkan gelar belakang jika ada tanda koma
  let namaMurni = str;
  let gelarBelakang = '';
  if (str.includes(',')) {
    const parts = str.split(',');
    namaMurni = parts[0].trim();
    gelarBelakang = parts.slice(1).map(function (s) { return s.trim(); }).filter(Boolean).join(', ');
  }

  return {
    gelarDepan: gelarDepan,
    namaMurni: namaMurni,
    gelarBelakang: gelarBelakang
  };
}

/**
 * Menghasilkan dataset nominatif standar SIASN BKN dari baris data yang sedang difilter.
 */
function generateSiasnNominativeDataset(rows) {
  const headers = [
    'NO',
    'NIP_BARU',
    'NIP_LAMA',
    'NAMA_LENGKAP',
    'GELAR_DEPAN',
    'NAMA_MURNI',
    'GELAR_BELAKANG',
    'TEMPAT_LAHIR',
    'TANGGAL_LAHIR',
    'JENIS_KELAMIN',
    'STATUS_KEDUDUKAN',
    'STATUS_KEPEGAWAIAN',
    'JENIS_KEPEGAWAIAN',
    'GOLONGAN_RUANG',
    'TMT_GOLONGAN',
    'MK_TAHUN',
    'MK_BULAN',
    'JENIS_JABATAN',
    'NAMA_JABATAN',
    'ESELON',
    'UNIT_KERJA',
    'INSTANSI_INDUK',
    'PENDIDIKAN_TERAKHIR',
    'PROYEKSI_KGB_BERIKUTNYA',
    'PROYEKSI_KP_BERIKUTNYA',
    'KOTAK_TALENTA'
  ];

  const dataRows = rows.map((item, idx) => {
    const anatomy = parseNipAnatomy(item.nip);
    const nameParts = parseGelarDanNama(item.nama);
    const mkgInfo = calculateMasaKerja(item);

    const nipStr = String(item.nip || '').trim();
    const nipLama = (item.custom_fields && item.custom_fields['NIP Lama']) ? String(item.custom_fields['NIP Lama']) : '-';
    
    // Jenis Kelamin Kode SIASN: L / P
    const jkCode = String(anatomy.genderCode) === '1' ? 'L' : (String(anatomy.genderCode) === '2' ? 'P' : '-');

    // Status & Jenis Kepegawaian (gunakan item.status_pegawai dari skema asli)
    const statusPeg = String(item.status_pegawai || 'PNS').trim() || 'PNS';
    const isPppk = statusPeg.toUpperCase().includes('PPPK');
    const jenisPeg = isPppk ? 'PPPK Daerah' : 'PNS Daerah';

    // TMT Golongan & Tempat Lahir
    const cf = item.custom_fields || {};
    const tmtGol = cf.tmt_pangkat_terakhir || item.tgl_sk_pns || item.tgl_sk_cpns || (anatomy.thnAngkat && anatomy.thnAngkat !== '-' ? anatomy.thnAngkat + '-03-01' : '-');
    const tempatLahir = cf['tempat_lahir'] || cf['Tempat Lahir'] || '-';

    // Jenis Jabatan
    let jenisJabatan = 'Pelaksana';
    const jabLower = (item.jabatan || '').toLowerCase();
    const eselonStr = (item.eselon || '').toLowerCase();
    if (jabLower.includes('guru') || jabLower.includes('ahli') || jabLower.includes('terampil') || eselonStr.includes('fungsional') || eselonStr.includes('jft')) {
      jenisJabatan = 'Fungsional Tertentu';
    } else if (eselonStr.includes('ii') || eselonStr.includes('iii') || eselonStr.includes('iv')) {
      jenisJabatan = 'Struktural';
    }

    return [
      idx + 1,
      nipStr,
      nipLama,
      item.nama || '-',
      nameParts.gelarDepan,
      nameParts.namaMurni,
      nameParts.gelarBelakang,
      tempatLahir,
      anatomy.tglLahirIso || anatomy.tglLahir || '-',
      jkCode,
      'Aktif',
      statusPeg,
      jenisPeg,
      item.pangkat_golongan || '-',
      tmtGol,
      mkgInfo.years,
      mkgInfo.months,
      jenisJabatan,
      item.jabatan || '-',
      item.eselon || '-',
      item.opd || '-',
      'Pemerintah Kab. Lebong',
      item.pendidikan || '-',
      mkgInfo.nextKgbDate || '-',
      mkgInfo.nextKpDate || '-',
      item.tipe_box || '-'
    ];
  });

  return { headers, dataRows };
}

/**
 * Ekspor data nominatif SIASN BKN dalam format .xlsx atau .csv
 */
function exportSiasnNominative(format) {
  const rows = getCurrentlyFilteredAsnRows();
  if (!rows || rows.length === 0) {
    Swal.fire('Data Kosong', 'Tidak ada data ASN pada filter saat ini untuk diekspor ke format SIASN.', 'info');
    return;
  }

  const { headers, dataRows } = generateSiasnNominativeDataset(rows);
  const filenameBase = 'Nominatif_SIASN_BKN_Lebong_' + buildTimestampSlug();

  if (format === 'csv') {
    // Delimiter titik koma (;) standar SIASN / Excel regional Indonesia
    const delimiter = ';';
    let csvContent = '\uFEFF'; // UTF-8 BOM agar aksen dan karakter Indonesia tidak rusak

    // Escape helper untuk CSV
    const escapeCsv = (val) => {
      if (val === null || val === undefined) return '';
      let s = String(val).replace(/\r\n|\r|\n/g, ' ');
      if (s.includes(';') || s.includes('"') || s.includes(',')) {
        s = '"' + s.replace(/"/g, '""') + '"';
      }
      return s;
    };

    // Header
    csvContent += headers.map(escapeCsv).join(delimiter) + '\r\n';

    // Baris data
    dataRows.forEach(r => {
      csvContent += r.map(escapeCsv).join(delimiter) + '\r\n';
    });

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    saveBlobCompat(blob, filenameBase + '.csv');

    Swal.fire({
      icon: 'success',
      title: 'Ekspor SIASN CSV Berhasil',
      html: 'Berhasil mengekspor <b>' + rows.length + '</b> data ASN dalam format CSV standar BKN (Delimiter <code>;</code>).',
      timer: 2500,
      showConfirmButton: false
    });
  } else {
    // Format XLSX
    const sheetData = [headers].concat(dataRows);
    const ws = XLSX.utils.aoa_to_sheet(sheetData);

    // Paksa kolom NIP_BARU (index 1) sebagai teks string murni 's' dengan format teks '@'
    for (let i = 0; i < dataRows.length; i++) {
      const cellAddr = XLSX.utils.encode_cell({ r: i + 1, c: 1 });
      if (ws[cellAddr]) {
        ws[cellAddr].t = 's';
        ws[cellAddr].z = '@';
      }
    }

    // Lebar kolom terukur
    ws['!cols'] = [
      { wch: 5 },  // NO
      { wch: 22 }, // NIP_BARU
      { wch: 14 }, // NIP_LAMA
      { wch: 32 }, // NAMA_LENGKAP
      { wch: 14 }, // GELAR_DEPAN
      { wch: 26 }, // NAMA_MURNI
      { wch: 16 }, // GELAR_BELAKANG
      { wch: 18 }, // TEMPAT_LAHIR
      { wch: 14 }, // TANGGAL_LAHIR
      { wch: 14 }, // JENIS_KELAMIN
      { wch: 18 }, // STATUS_KEDUDUKAN
      { wch: 20 }, // STATUS_KEPEGAWAIAN
      { wch: 20 }, // JENIS_KEPEGAWAIAN
      { wch: 20 }, // GOLONGAN_RUANG
      { wch: 15 }, // TMT_GOLONGAN
      { wch: 10 }, // MK_TAHUN
      { wch: 10 }, // MK_BULAN
      { wch: 22 }, // JENIS_JABATAN
      { wch: 32 }, // NAMA_JABATAN
      { wch: 20 }, // ESELON
      { wch: 36 }, // UNIT_KERJA
      { wch: 25 }, // INSTANSI_INDUK
      { wch: 25 }, // PENDIDIKAN_TERAKHIR
      { wch: 24 }, // PROYEKSI_KGB_BERIKUTNYA
      { wch: 24 }, // PROYEKSI_KP_BERIKUTNYA
      { wch: 15 }  // KOTAK_TALENTA
    ];

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'NOMINATIF_SIASN');
    const out = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
    saveBlobCompat(new Blob([out], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), filenameBase + '.xlsx');

    Swal.fire({
      icon: 'success',
      title: 'Ekspor SIASN Excel Berhasil',
      html: 'Berhasil mengekspor <b>' + rows.length + '</b> data ASN dalam format XLSX standar BKN.',
      timer: 2500,
      showConfirmButton: false
    });
  }
}

/**
 * ========================================================================
 * FITUR UNDUH TEMPLATE EXCEL & IMPOR MASSAL DATA ASN
 * ========================================================================
 */
function openImportAsnModal() {
  ParsedImportRows = [];
  $('#import-file-input').val('');
  $('#import-duplicate-mode').val('skip');
  $('#import-preview-box').addClass('d-none');
  $('#tbody-import-preview').html('');
  $('#btn-process-import').prop('disabled', true);
  new bootstrap.Modal(document.getElementById('modalImportAsn')).show();
}

function downloadAsnImportTemplate() {
  const wb = XLSX.utils.book_new();

  const techSetImp = (typeof SYSTEM_TECHNICAL_ASN_KEYS !== 'undefined' ? SYSTEM_TECHNICAL_ASN_KEYS : []);
  const customCats = (AppState.master._categories || []).filter(c => !c.isCore && !techSetImp.includes(c.key));
  const includeBoxInTemplate = NineBoxUiHelper.canRoleEditNineBox();

  // SHEET 1: Template Pengisian Data ASN
  const baseHeaders = ['NIP', 'Nama_Pegawai', 'Jabatan', 'Pangkat_Golongan', 'Eselon', 'OPD', 'Pendidikan_Terakhir', 'Status_Kepegawaian', 'Tgl_SK_CPNS', 'Tgl_SK_PNS'];
  if (includeBoxInTemplate) baseHeaders.push('Tipe_Box');
  const customHeaders = customCats.map(c => c.title);
  const allHeaders = baseHeaders.concat(customHeaders);

  const baseSample = [
    '198705142011011005',
    'Contoh Pegawai, S.Sos.',
    'Analis SDM Aparatur Ahli Muda',
    (AppState.master.pangkat_golongan && AppState.master.pangkat_golongan[0]) || 'Penata Tk. I (III/d)',
    (AppState.master.eselon && AppState.master.eselon[0]) || 'JFT (Fungsional Tertentu)',
    (AppState.master.opd && AppState.master.opd[0]) || 'BKPSDM',
    (AppState.master.pendidikan && AppState.master.pendidikan[0]) || 'Diploma IV / Sarjana (S-1)',
    (AppState.master.status_pegawai && AppState.master.status_pegawai[0]) || 'PNS',
    '2011-01-01',
    '2012-03-01'
  ];
  if (includeBoxInTemplate) {
    baseSample.push('');
  }
  // Isi contoh data untuk setiap kolom kustom (ambil item pertama dari referensi)
  customCats.forEach(cat => {
    var items = AppState.master[cat.key] || [];
    baseSample.push(items[0] || '');
  });

  const templateRows = [allHeaders, baseSample];
  const wsTemplate = XLSX.utils.aoa_to_sheet(templateRows);

  // Kunci format sel NIP contoh & baris di bawahnya sebagai Text ('@')
  var totalCols = allHeaders.length;
  for (let r = 1; r <= 200; r++) {
    const addr = XLSX.utils.encode_cell({ r: r, c: 0 });
    if (!wsTemplate[addr]) {
      wsTemplate[addr] = { t: 's', v: '', z: '@' };
    } else {
      wsTemplate[addr].t = 's';
      wsTemplate[addr].z = '@';
    }
  }
  wsTemplate['!ref'] = XLSX.utils.encode_range({ s: { r: 0, c: 0 }, e: { r: 200, c: totalCols - 1 } });

  // Lebar kolom dinamis
  var baseCols = [
    { wch: 24 }, // NIP
    { wch: 30 }, // Nama_Pegawai
    { wch: 30 }, // Jabatan
    { wch: 26 }, // Pangkat_Golongan
    { wch: 24 }, // Eselon
    { wch: 34 }, // OPD
    { wch: 26 }, // Pendidikan_Terakhir
    { wch: 20 }, // Status_Kepegawaian
    { wch: 16 }, // Tgl_SK_CPNS
    { wch: 16 }, // Tgl_SK_PNS
    { wch: 16 }  // Tipe_Box
  ];
  customCats.forEach(function () { baseCols.push({ wch: 24 }); });
  wsTemplate['!cols'] = baseCols;

  // SHEET 2: Panduan Daftar Referensi Resmi dari Database Saat Ini
  const golList = AppState.master.pangkat_golongan || [];
  const eseList = AppState.master.eselon || [];
  const opdList = AppState.master.opd || [];
  const boxList = AppState.master.tipe_box || [];
  const pendList = AppState.master.pendidikan || [];
  const stList = AppState.master.status_pegawai || [];

  // Kumpulkan semua list referensi kustom
  var customLists = customCats.map(cat => AppState.master[cat.key] || []);

  var allLengths = [golList.length, eseList.length, opdList.length, boxList.length, pendList.length, stList.length];
  customLists.forEach(function (l) { allLengths.push(l.length); });
  const maxLen = Math.max.apply(null, allLengths.concat([1]));

  var refHeaders = ['Pangkat_Golongan_Resmi', 'Eselon_Resmi', 'OPD_Resmi', 'Pendidikan_Resmi', 'Status_Pegawai_Resmi', 'Tipe_Box_Resmi'];
  customCats.forEach(cat => { refHeaders.push(cat.title + '_Resmi'); });

  const refRows = [refHeaders];
  for (let i = 0; i < maxLen; i++) {
    var row = [
      golList[i] || '',
      eseList[i] || '',
      opdList[i] || '',
      pendList[i] || '',
      stList[i] || '',
      boxList[i] || ''
    ];
    customLists.forEach(function (l) { row.push(l[i] || ''); });
    refRows.push(row);
  }
  const wsRef = XLSX.utils.aoa_to_sheet(refRows);
  var refColWidths = [{ wch: 26 }, { wch: 24 }, { wch: 34 }, { wch: 26 }, { wch: 20 }, { wch: 16 }];
  customCats.forEach(function () { refColWidths.push({ wch: 24 }); });
  wsRef['!cols'] = refColWidths;

  XLSX.utils.book_append_sheet(wb, wsTemplate, 'Template_Import_ASN');
  XLSX.utils.book_append_sheet(wb, wsRef, 'Daftar_Referensi_Resmi');

  const out = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
  saveBlobCompat(new Blob([out], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), 'Template_Import_Bank_Data_ASN.xlsx');
}

function handleImportFileSelect(e) {
  const file = e.target.files[0];
  ParsedImportRows = [];
  $('#btn-process-import').prop('disabled', true);

  if (!file) {
    $('#import-preview-box').addClass('d-none');
    return;
  }

  const reader = new FileReader();
  reader.onload = function (evt) {
    try {
      const data = new Uint8Array(evt.target.result);
      // SEC-10: Sanitasi & Prototype Pollution Guard pada SheetJS
      try {
        if (Object.prototype.__proto__ !== undefined) {
          delete Object.prototype.__proto__;
        }
      } catch (e) { }
      const workbook = XLSX.read(data, { type: 'array', raw: false });
      // Pilih sheet Data_ASN jika tersedia, jika tidak sheet pertama
      const targetSheetName = workbook.SheetNames.find(s => s.toLowerCase().replace(/[^a-z0-9]/g, '') === 'dataasn') || workbook.SheetNames[0];
      const worksheet = workbook.Sheets[targetSheetName];
      const aoa = XLSX.utils.sheet_to_json(worksheet, { header: 1, defval: '', raw: false });

      if (!aoa || aoa.length < 2) {
        Swal.fire('File Kosong', 'File yang dipilih tidak memiliki baris data di bawah baris judul (header).', 'warning');
        return;
      }

      const headers = aoa[0].map(h => String(h || '').toLowerCase().replace(/[^a-z0-9]/g, ''));
      const rawHeaders = aoa[0].map(h => String(h || '').trim());
      const findCol = (keywords, fallbackIdx) => {
        const found = headers.findIndex(h => keywords.some(k => h.includes(k)));
        return found !== -1 ? found : fallbackIdx;
      };

      const colNip = findCol(['nip'], 0);
      const colNama = findCol(['nama'], 1);
      const colJabatan = findCol(['jabatan'], 2);
      const colGol = findCol(['pangkat', 'golongan'], 3);
      const colEselon = findCol(['eselon'], 4);
      const colOpd = findCol(['opd', 'unitkerja', 'instansi'], 5);
      const colPend = findCol(['pendidikan', 'ijazah'], -1);
      const colStatus = findCol(['status', 'kepegawaian'], -1);
      const colCpns = findCol(['cpns', 'tglcpns'], -1);
      const colPns = findCol(['skpns', 'tglpns', 'pns'], -1);
      const colBox = findCol(['box', 'boks', 'talenta'], -1);

      // Deteksi kolom kustom dari header file
      const coreColIndexes = [colNip, colNama, colJabatan, colGol, colEselon, colOpd, colPend, colStatus, colCpns, colPns, colBox].filter(c => c !== -1);
      const customCats = (AppState.master._categories || []).filter(c => !c.isCore);
      var customColMap = []; // [{catKey, colIdx, title}]

      customCats.forEach(function (cat) {
        // Cari kolom di file yang cocok dengan judul kategori (normalized match)
        var catNorm = cat.title.toLowerCase().replace(/[^a-z0-9]/g, '');
        var catKeyNorm = cat.key.toLowerCase().replace(/[^a-z0-9]/g, '');
        for (var ci = 0; ci < headers.length; ci++) {
          if (coreColIndexes.indexOf(ci) !== -1) continue; // skip core columns
          if (headers[ci] === catNorm || headers[ci] === catKeyNorm || headers[ci].includes(catKeyNorm)) {
            customColMap.push({ catKey: cat.key, colIdx: ci, title: cat.title });
            coreColIndexes.push(ci); // mark as used
            break;
          }
        }
      });

      const extracted = [];
      for (let r = 1; r < aoa.length; r++) {
        const row = aoa[r];
        if (!row || row.every(cell => String(cell).trim() === '')) continue;

        const rawNip = String(row[colNip] || '').trim();
        const cleanNip = rawNip.replace(/\D/g, '');
        const item = {
          rowNum: r + 1,
          nip: cleanNip || rawNip,
          nama: String(row[colNama] || '').trim(),
          jabatan: String(row[colJabatan] || '').trim(),
          pangkat_golongan: String(row[colGol] || '').trim(),
          eselon: String(row[colEselon] || '').trim(),
          opd: String(row[colOpd] || '').trim(),
          tipe_box: (colBox !== -1 && NineBoxUiHelper.canRoleEditNineBox()) ? String(row[colBox] || '').trim() : '',
          pendidikan: colPend !== -1 ? String(row[colPend] || '').trim() : '',
          status_pegawai: colStatus !== -1 ? String(row[colStatus] || '').trim() : '',
          tgl_sk_cpns: colCpns !== -1 ? String(row[colCpns] || '').trim() : '',
          tgl_sk_pns: colPns !== -1 ? String(row[colPns] || '').trim() : '',
          custom_fields: {}
        };

        // Parse custom fields
        customColMap.forEach(function (cm) {
          var val = String(row[cm.colIdx] || '').trim();
          if (val) { item.custom_fields[cm.catKey] = val; }
        });

        // Abaikan baris sampel Contoh Pegawai jika belum dihapus oleh pengguna
        if (item.nip === '198705142011011005' && item.nama.toLowerCase().includes('contoh pegawai')) {
          continue;
        }

        extracted.push(item);
      }

      if (extracted.length === 0) {
        Swal.fire('Tidak Ada Data Baru', 'Pastikan Anda sudah mengisi data ASN di bawah header (selain baris Contoh Pegawai).', 'info');
        return;
      }

      ParsedImportRows = extracted;
      renderImportPreviewTable(extracted, customColMap);
    } catch (err) {
      Swal.fire('Gagal Membaca File', 'Format file tidak dikenali atau rusak: ' + err.message, 'error');
    }
  };
  reader.readAsArrayBuffer(file);
}

function renderImportPreviewTable(rows, customColMap) {
  let validCount = 0;
  let previewHtml = '';
  var hasCustom = customColMap && customColMap.length > 0;

  const showBoxPreview = NineBoxUiHelper.canRoleAccessNineBox();

  rows.forEach((item, idx) => {
    const nipCheck = validateNipBkn(item.nip);
    const nipValid = nipCheck.valid;
    const fieldsComplete = Boolean(item.nama && item.jabatan && item.pangkat_golongan && item.eselon && item.opd);
    const isRowOk = nipValid && fieldsComplete;
    if (isRowOk) validCount++;

    if (idx < 20) {
      const statusBadge = isRowOk
        ? '<span class="badge bg-success-subtle text-success border border-success-subtle">Siap</span>'
        : `<span class="badge bg-danger-subtle text-danger border border-danger-subtle" title="${esc(nipCheck.message)}">${!nipValid ? 'NIP Tidak Valid' : 'Kolom Kosong'}</span>`;

      var customTds = '';
      if (hasCustom) {
        var cf = item.custom_fields || {};
        var cfKeys = Object.keys(cf);
        customTds = `<td><span class="badge bg-light text-dark border">${cfKeys.length} field</span></td>`;
      }
      var boxTd = showBoxPreview ? `<td>${esc(item.tipe_box || 'Belum Dipetakan')}</td>` : '';

      previewHtml += `
        <tr>
          <td class="text-muted">${item.rowNum}</td>
          <td>${statusBadge}</td>
          <td class="font-monospace">${esc(item.nip)}</td>
          <td>${esc(item.nama)}</td>
          <td>${esc(item.jabatan)}</td>
          <td>
          <div>${esc(item.pangkat_golongan)}</div>
          ${(() => {
            const mkg = calculateMasaKerja(item);
            return mkg.text !== '-'
              ? '<div class="text-secondary small mt-1" style="font-size:0.72rem;"><i class="bi bi-hourglass-split text-primary me-1"></i>MKG: <b class="text-dark">' + mkg.text + '</b></div>'
              : '';
          })()}
        </td>
          <td>${esc(item.eselon)}</td>
          <td>${esc(item.opd)}</td>
          ${boxTd}
          ${customTds}
        </tr>
      `;
    }
  });

  // Update header preview dengan kolom kustom jika ada
  var thBox = showBoxPreview ? '<th>Box Talenta</th>' : '';
  var thExtra = hasCustom ? '<th>Kustom</th>' : '';
  var previewThead = `<tr><th>Baris</th><th>Status Cek</th><th>NIP</th><th>Nama</th><th>Jabatan</th><th>Golongan</th><th>Eselon</th><th>OPD</th>${thBox}${thExtra}</tr>`;
  $('#import-preview-box thead').html(previewThead);

  $('#import-row-counter').text(`${rows.length} baris terbaca (${validCount} siap impor)`);
  $('#tbody-import-preview').html(previewHtml);
  $('#import-preview-box').removeClass('d-none');
  $('#btn-process-import').prop('disabled', validCount === 0);
}

function executeBulkAsnImport() {
  if (ParsedImportRows.length === 0) return;
  const duplicateMode = $('#import-duplicate-mode').val();

  const btn = $('#btn-process-import');
  btn.prop('disabled', true).html('<span class="spinner-border spinner-border-sm me-1"></span>Mengimpor ke Database...');
  showLoading(`Menyimpan ${ParsedImportRows.length} baris data ASN ke Spreadsheet...`);

  google.script.run
    .withSuccessHandler(function (res) {
      hideLoading();
      btn.prop('disabled', false).html('<i class="bi bi-cloud-check-fill me-1"></i> Proses Impor Sekarang');

      if (!res || !res.success) {
        Swal.fire('Impor Gagal', (res && res.message) ? res.message : 'Terjadi kesalahan saat mengimpor.', 'error');
        return;
      }

      bootstrap.Modal.getInstance(document.getElementById('modalImportAsn')).hide();

      let detailHtml = `
        <div class="text-start small">
          <div class="mb-2">
            <span class="badge bg-success me-1">${res.inserted} Ditambahkan</span>
            <span class="badge bg-primary me-1">${res.updated} Diperbarui</span>
            <span class="badge bg-secondary">${res.skipped} Dilewati</span>
          </div>
      `;

      if (res.errors && res.errors.length > 0) {
        detailHtml += `
          <div class="mt-2 p-2 bg-light border rounded overflow-auto" style="max-height:150px; font-size:0.76rem;">
            <strong>Catatan Baris Dilewati:</strong>
            <ul class="mb-0 ps-3 mt-1">
              ${res.errors.map(e => `<li>${esc(e)}</li>`).join('')}
            </ul>
            ${res.totalErrors > res.errors.length ? `<div class="text-muted mt-1">...dan ${res.totalErrors - res.errors.length} catatan lainnya.</div>` : ''}
          </div>
        `;
      }
      detailHtml += '</div>';

      Swal.fire({
        icon: 'success',
        title: 'Impor Massal Selesai',
        html: detailHtml,
        confirmButtonColor: getSwalTone('primary')
      });

      loadAllApplicationData(false);
    })
    .withFailureHandler(function (err) {
      btn.prop('disabled', false).html('<i class="bi bi-cloud-check-fill me-1"></i> Proses Impor Sekarang');
      handleServerError(err);
    })
    .importBulkAsnData(AppState.token, ParsedImportRows, duplicateMode);
}
