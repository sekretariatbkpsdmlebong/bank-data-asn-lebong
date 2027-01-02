/**
 * ========================================================================
 * Js_Features_Init.html — ALERT ENGINE, E-ARSIP DRIVE, AUDIT LOG/BACKUP, USER/MASTER & INISIALISASI EVENT
 * ========================================================================
 */

/**
 * ========================================================================
 * FASE 1: SISTEM PENGINGAT JATUH TEMPO KONTRAK PPPK & KGB (ALERT ENGINE)
 * ========================================================================
 */
let CachedAlertsData = {
  list: [],
  bupAlerts: [],
  summary: { total: 0, darurat: 0, siaga: 0, waspada: 0, kadaluarsa: 0, kontrak: 0, kgb: 0, kp: 0, bup15m: 0 }
};

function calculateAlertEngine(asnList) {
  if (typeof BknRulesEngine !== 'undefined' && typeof BknRulesEngine.buildUnifiedAlerts === 'function') {
    const bundle = BknRulesEngine.buildUnifiedAlerts(asnList || [], new Date(), {});
    const mappedBup = (bundle.bupAlerts || []).map(b => {
      const urg = b.sisaBulan <= 0 ? 'Kadaluarsa' : (b.sisaBulan <= 6 ? 'Darurat' : (b.sisaBulan <= 12 ? 'Siaga' : 'Waspada'));
      const bCls = b.sisaBulan <= 0 ? 'bg-dark text-white border' : (b.sisaBulan <= 6 ? 'bg-danger text-white' : (b.sisaBulan <= 12 ? 'bg-warning text-dark' : 'bg-info text-dark'));
      return {
        id_record: b.id_record,
        nip: b.nip,
        nama: b.nama,
        jabatan: b.jabatan,
        opd: b.opd,
        status_pegawai: 'PNS',
        jenisAlert: 'Pensiun BUP',
        tglTarget: b.tglTargetHuman || b.tglTarget,
        diffDays: b.diffDays,
        urgency: urg,
        urgencyLabel: b.sisaBulan <= 0 ? 'Sudah BUP' : ('Sisa ' + b.sisaBulan + ' Bln'),
        badgeClass: bCls,
        isEstimated: false,
        sopNote: b.sopStage + (b.kpPengabdianEligible ? ' | Layak KP Pengabdian' : '')
      };
    });
    const normalizedUrgent = (bundle.urgentAlerts || []).map(u => ({
      ...u,
      tglTarget: u.tglTargetHuman || u.tglTarget
    }));
    return {
      list: normalizedUrgent,
      bupAlerts: mappedBup,
      allCombined: normalizedUrgent.concat(mappedBup),
      summary: bundle.summary
    };
  }
  return {
    list: [],
    bupAlerts: [],
    allCombined: [],
    summary: { total: 0, darurat: 0, siaga: 0, waspada: 0, kadaluarsa: 0, kontrak: 0, kgb: 0, kp: 0, bup15m: 0 }
  };
}

function renderDashboardAlerts() {
  CachedAlertsData = calculateAlertEngine(AppState.asnList);
  const sum = CachedAlertsData.summary;

  if (sum.total > 0 || (sum.bup15m && sum.bup15m > 0)) {
    $('#badge-nav-alert-count').text(sum.total + (sum.bup15m || 0)).removeClass('d-none');
    $('#banner-alert-box').removeClass('d-none');

    const parts = [];
    if (sum.kontrak > 0) parts.push('<b>' + sum.kontrak + ' Kontrak PPPK</b>');
    if (sum.kgb > 0) parts.push('<b>' + sum.kgb + ' KGB</b>');
    if (sum.kp > 0) parts.push('<b>' + sum.kp + ' Usul KP</b>');

    let descText = '';
    if (parts.length > 0) {
      descText += 'Terdapat ' + parts.join(', ') + ' jatuh tempo dalam 90 hari ke depan.';
    }
    if (sum.bup15m > 0) {
      descText += (descText ? ' ' : '') + 'Persiapan DPCP/SIASN Pensiun BUP (&le;15 bln): <b>' + sum.bup15m + ' PNS</b>.';
    }
    if (sum.darurat > 0) descText += ' <span class="badge bg-danger ms-1">' + sum.darurat + ' Darurat (&le;30 Hari)</span>';
    if (sum.siaga > 0) descText += ' <span class="badge bg-warning text-dark ms-1">' + sum.siaga + ' Siaga</span>';

    $('#banner-alert-desc').html(descText);
  } else {
    $('#badge-nav-alert-count').addClass('d-none');
    $('#banner-alert-box').addClass('d-none');
  }
}

function openAlertDetailsModal() {
  CachedAlertsData = calculateAlertEngine(AppState.asnList);
  const sum = CachedAlertsData.summary;

  $('#stat-alert-darurat').text(sum.darurat);
  $('#stat-alert-siaga').text(sum.siaga);
  $('#stat-alert-waspada').text(sum.waspada);
  $('#stat-alert-kadaluarsa').text(sum.kadaluarsa);

  const sourceForOpd = CachedAlertsData.allCombined || CachedAlertsData.list;
  const opdList = Array.from(new Set(sourceForOpd.map(a => a.opd).filter(Boolean))).sort();
  let opdOpts = '<option value="">Semua OPD (' + opdList.length + ' OPD)</option>';
  opdList.forEach(opd => {
    opdOpts += '<option value="' + esc(opd) + '">' + esc(opd) + '</option>';
  });
  $('#alert-filter-opd').html(opdOpts);

  renderAlertModalTable();
  if (AppState.user && AppState.user.role === 'admin') {
    checkAutoAlertEmailStatus();
  }
  new bootstrap.Modal(document.getElementById('modalAlertDetails')).show();
}

function renderAlertModalTable() {
  const fType = $('#alert-filter-type').val();
  const fUrgency = $('#alert-filter-urgency').val();
  const fOpd = $('#alert-filter-opd').val();

  const sourceList = fType === 'Pensiun BUP'
    ? (CachedAlertsData.bupAlerts || [])
    : (fType === '__ALL_WITH_BUP__'
        ? (CachedAlertsData.allCombined || CachedAlertsData.list)
        : CachedAlertsData.list);

  let filtered = sourceList.filter(item => {
    if (fType && fType !== '__ALL_WITH_BUP__' && item.jenisAlert !== fType) return false;
    if (fUrgency && item.urgency !== fUrgency) return false;
    if (fOpd && item.opd !== fOpd) return false;
    return true;
  });

  if (filtered.length === 0) {
    $('#tbody-alert-details').html('<tr><td colspan="8" class="text-center py-4 text-muted"><i class="bi bi-check-circle text-success fs-4 d-block mb-1"></i>Tidak ada data jatuh tempo sesuai kriteria filter ini.</td></tr>');
    return;
  }

  let rowsHtml = '';
  filtered.forEach((item, idx) => {
    let typeBadge = '';
    if (item.jenisAlert === 'Kontrak PPPK') {
      typeBadge = '<span class="badge bg-warning bg-opacity-10 text-warning-emphasis border border-warning-subtle rounded-pill"><i class="bi bi-file-earmark-text me-1"></i>Kontrak PPPK</span>';
    } else if (item.jenisAlert === 'Kenaikan Pangkat') {
      typeBadge = '<span class="badge bg-info bg-opacity-10 text-info-emphasis border border-info-subtle rounded-pill"><i class="bi bi-award me-1"></i>Usul KP</span>';
    } else if (item.jenisAlert === 'Pensiun BUP') {
      typeBadge = '<span class="badge bg-danger bg-opacity-10 text-danger border border-danger-subtle rounded-pill"><i class="bi bi-hourglass-split me-1"></i>Pensiun BUP</span>';
    } else {
      typeBadge = '<span class="badge bg-primary bg-opacity-10 text-primary border border-primary-subtle rounded-pill"><i class="bi bi-cash-stack me-1"></i>Berkala KGB</span>';
    }

    const estTag = item.isEstimated
      ? ' <span class="badge bg-light text-secondary border small" title="Dihitung melalui rantai fallback TMT">Estimasi</span>'
      : '';
    const sopSub = item.sopNote
      ? '<div class="text-muted" style="font-size:0.72rem;">' + esc(item.sopNote) + '</div>'
      : '';

    rowsHtml += '<tr>'
      + '<td class="text-center text-muted small">' + (idx + 1) + '</td>'
      + '<td class="font-monospace small fw-semibold">' + esc(item.nip) + '</td>'
      + '<td class="fw-semibold">' + esc(item.nama) + '</td>'
      + '<td class="small">' + esc(item.opd) + '</td>'
      + '<td>' + typeBadge + sopSub + '</td>'
      + '<td class="small font-monospace">' + esc(item.tglTarget) + estTag + '</td>'
      + '<td class="text-center"><span class="badge ' + item.badgeClass + ' rounded-pill px-2 py-1">' + esc(item.urgencyLabel) + '</span></td>'
      + '<td class="text-center">'
      + '  <button type="button" class="btn btn-outline-primary btn-sm py-0 px-2 btn-alert-edit-asn" data-id="' + esc(item.id_record) + '" title="Buka Form Edit Data ASN">'
      + '    <i class="bi bi-pencil-square me-1"></i>Update SK'
      + '  </button>'
      + '</td>'
      + '</tr>';
  });

  $('#tbody-alert-details').html(rowsHtml);
}

function exportAlertsToExcel() {
  const fType = $('#alert-filter-type').val();
  const fUrgency = $('#alert-filter-urgency').val();
  const fOpd = $('#alert-filter-opd').val();

  const sourceList = fType === 'Pensiun BUP'
    ? (CachedAlertsData.bupAlerts || [])
    : (fType === '__ALL_WITH_BUP__'
        ? (CachedAlertsData.allCombined || CachedAlertsData.list)
        : CachedAlertsData.list);

  const filtered = sourceList.filter(item => {
    if (fType && fType !== '__ALL_WITH_BUP__' && item.jenisAlert !== fType) return false;
    if (fUrgency && item.urgency !== fUrgency) return false;
    if (fOpd && item.opd !== fOpd) return false;
    return true;
  });

  if (filtered.length === 0) {
    Swal.fire('Data Kosong', 'Tidak ada daftar pegawai jatuh tempo untuk diekspor.', 'info');
    return;
  }

  const headers = ['No', 'NIP', 'Nama Pegawai', 'Jabatan', 'OPD / Unit Kerja', 'Status Pegawai', 'Jenis Pengingat', 'Tanggal Jatuh Tempo', 'Sisa Hari', 'Kategori Urgensi', 'Catatan SOP BKN'];
  const dataRows = [
    ['PEMERINTAH KABUPATEN LEBONG - DAFTAR TINDAK LANJUT JATUH TEMPO KEPEGAWAIAN'],
    ['Kontrak Kerja PPPK, KGB, Kenaikan Pangkat (12 Periode), & Persiapan Pensiun BUP'],
    ['Dicetak pada: ' + new Date().toLocaleString('id-ID') + ' | Oleh: ' + (AppState.user ? AppState.user.nama_lengkap : '-')],
    [],
    headers
  ];

  filtered.forEach((item, idx) => {
    dataRows.push([
      idx + 1,
      String(item.nip),
      item.nama,
      item.jabatan,
      item.opd,
      item.status_pegawai,
      item.jenisAlert,
      item.tglTarget,
      item.diffDays,
      item.urgency,
      (item.sopNote ? item.sopNote + ' | ' : '') + (item.isEstimated ? 'Estimasi Fallback' : 'Berdasarkan SK')
    ]);
  });

  const ws = XLSX.utils.aoa_to_sheet(dataRows);
  ws['!cols'] = [
    { wch: 6 }, { wch: 22 }, { wch: 30 }, { wch: 25 }, { wch: 35 },
    { wch: 16 }, { wch: 18 }, { wch: 18 }, { wch: 12 }, { wch: 16 }, { wch: 25 }
  ];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Jatuh_Tempo_Kontrak_KGB');

  const fileName = 'Tindak_Lanjut_Jatuh_Tempo_' + new Date().toISOString().slice(0, 10) + '.xlsx';
  const out = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
  saveBlobCompat(new Blob([out], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), fileName);
}

function sendAlertEmailFromClient() {
  const btn = $('#btn-send-alert-email');
  btn.prop('disabled', true).html('<span class="spinner-border spinner-border-sm me-1"></span>Mengirim...');

  google.script.run
    .withSuccessHandler(function (res) {
      btn.prop('disabled', false).html('<i class="bi bi-envelope-at-fill me-1"></i> Kirim Rekap ke Email Admin');
      if (res.success) {
        Swal.fire('Email Terkirim', res.message, 'success');
      } else {
        Swal.fire('Gagal Mengirim', res.message, 'warning');
      }
    })
    .withFailureHandler(function (err) {
      btn.prop('disabled', false).html('<i class="bi bi-envelope-at-fill me-1"></i> Kirim Rekap ke Email Admin');
      handleServerError(err);
    })
    .sendAlertEmailToAdmin(AppState.token);
}

// ==========================================
// FASE 5: MANAJEMEN E-ARSIP BERKAS DIGITAL (GOOGLE DRIVE)
// ==========================================

let currentEArsipAsn = null;

const EARSIP_MANDATORY_LIST = [
  "SK CPNS / Pengangkatan PPPK",
  "SK PNS / Perjanjian Kerja PPPK",
  "SK Kenaikan Pangkat (KP)",
  "SK Kenaikan Gaji Berkala (KGB)",
  "Ijazah & Transkrip",
  "Penilaian Kinerja (SKP)"
];

/**
 * Membuka modal E-Arsip untuk satu ASN tertentu
 */
function openEArsipModal(asnItem) {
  if (!asnItem || !asnItem.nip) {
    Swal.fire('Data Tidak Valid', 'Data pegawai tidak ditemukan untuk membuka E-Arsip.', 'error');
    return;
  }

  currentEArsipAsn = asnItem;

  // Populate header info
  $('#earsip-pegawai-nama').text(asnItem.nama || '-');
  $('#earsip-pegawai-jenis').text(asnItem.status_pegawai || 'PNS');
  $('#earsip-pegawai-nip').text(asnItem.nip || '-');
  $('#earsip-pegawai-jabatan').text(asnItem.jabatan || '-');
  $('#earsip-pegawai-opd').text(asnItem.opd || '-');

  // Reset form upload
  $('#form-upload-earsip')[0].reset();
  $('#earsip-select-kategori').val('');
  $('#earsip-file-input').val('');
  $('#earsip-input-catatan').val('');

  // Show modal
  $('#modalEArsip').modal('show');

  // Fetch archive list from Google Drive / GAS Backend
  loadAsnArchiveFiles(asnItem.nip);
}

/**
 * Mengambil daftar file arsip dari backend GAS
 */
function loadAsnArchiveFiles(nip) {
  $('#tbody-earsip-files').html('<tr><td colspan="4" class="text-center py-4 text-muted"><div class="spinner-border spinner-border-sm text-primary me-2"></div>Memuat berkas dari Google Drive...</td></tr>');
  $('#earsip-progress-bar').css('width', '0%');
  $('#earsip-progress-badge').text('Memeriksa...');

  google.script.run
    .withSuccessHandler(function(response) {
      if (!response || !response.success) {
        $('#tbody-earsip-files').html('<tr><td colspan="4" class="text-center py-3 text-danger"><i class="bi bi-exclamation-triangle me-1"></i>Gagal memuat berkas: ' + esc(response ? response.message : 'Terjadi kesalahan') + '</td></tr>');
        return;
      }

      renderEArsipTable(response);
    })
    .withFailureHandler(function(err) {
      console.error('Error loadAsnArchiveFiles:', err);
      $('#tbody-earsip-files').html('<tr><td colspan="4" class="text-center py-3 text-danger"><i class="bi bi-exclamation-triangle me-1"></i>Gagal terhubung ke Google Drive: ' + esc(err.message || err) + '</td></tr>');
    })
    .getAsnArchiveList(AppState.token, nip);
}

/**
 * Merender tabel berkas terunggah beserta indikator kelengkapan
 */
function renderEArsipTable(archiveData) {
  const files = archiveData.files || [];
  const stats = archiveData.stats || { total: 0, mandatoryCompleted: 0, mandatoryTotal: 6, percent: 0 };
  const folderUrl = archiveData.folderUrl;

  // Update progress bar & stats
  const percent = stats.percent || 0;
  $('#earsip-progress-bar').css('width', percent + '%').text(percent + '%');
  $('#earsip-progress-badge').text(stats.mandatoryCompleted + ' / ' + stats.mandatoryTotal + ' Berkas (' + percent + '%)');
  $('#earsip-total-files-count').text('Total: ' + files.length + ' berkas terunggah');

  // Update warna progress bar
  $('#earsip-progress-bar').removeClass('bg-danger bg-warning bg-success');
  if (percent >= 100) {
    $('#earsip-progress-bar').addClass('bg-success');
  } else if (percent >= 50) {
    $('#earsip-progress-bar').addClass('bg-warning');
  } else {
    $('#earsip-progress-bar').addClass('bg-danger');
  }

  // Tombol buka folder di Drive (SEC-04: validasi prefix URL & escape HTML)
  const safeDriveFolderUrl = /^https:\/\/drive\.google\.com\//i.test(String(folderUrl || '').trim()) ? String(folderUrl).trim() : '';
  if (safeDriveFolderUrl) {
    $('#btn-open-asn-drive-folder').attr('href', safeDriveFolderUrl).removeClass('d-none');
    $('#earsip-folder-link-container').html('<a href="' + esc(safeDriveFolderUrl) + '" target="_blank" rel="noopener noreferrer" class="small text-decoration-none fw-semibold"><i class="bi bi-google me-1"></i>Folder Drive Pegawai</a>');
  } else {
    $('#btn-open-asn-drive-folder').addClass('d-none');
    $('#earsip-folder-link-container').empty();
  }

  if (files.length === 0) {
    let emptyHtml = '<tr><td colspan="4" class="text-center py-4 text-muted">';
    emptyHtml += '<i class="bi bi-folder-x fs-2 d-block text-secondary mb-2"></i>';
    emptyHtml += 'Belum ada berkas digital yang diunggah untuk pegawai ini.<br>';
    emptyHtml += '<small class="text-muted">Gunakan form di samping kanan untuk mengunggah SK, Ijazah, atau SKP.</small>';
    emptyHtml += '</td></tr>';
    $('#tbody-earsip-files').html(emptyHtml);
    return;
  }

  // Map berkas
  let html = '';
  files.forEach((f, idx) => {
    const isMandatory = EARSIP_MANDATORY_LIST.includes(f.kategori);
    const badgeKat = isMandatory 
      ? '<span class="badge bg-primary-subtle text-primary border border-primary-subtle py-1">' + esc(f.kategori) + '</span>'
      : '<span class="badge bg-secondary-subtle text-secondary border border-secondary-subtle py-1">' + esc(f.kategori) + '</span>';

    const sizeKb = f.file_size_kb ? f.file_size_kb + ' KB' : '-';
    const fileIcon = (f.file_type && f.file_type.includes('image')) ? 'bi-file-earmark-image text-warning' : 'bi-file-earmark-pdf text-danger';

    html += '<tr>';
    html += '  <td>' + badgeKat + (f.catatan ? '<div class="small text-muted fst-italic mt-1">' + esc(f.catatan) + '</div>' : '') + '</td>';
    html += '  <td>';
    html += '    <div class="fw-semibold text-dark text-break"><i class="bi ' + fileIcon + ' me-1"></i>' + esc(f.nama_file) + '</div>';
    html += '    <div class="text-muted" style="font-size: 0.75rem;">Ukuran: ' + sizeKb + ' &bull; Diunggah: ' + esc(f.uploaded_at || '-') + ' (' + esc(f.uploaded_by || '-') + ')</div>';
    html += '  </td>';
    html += '  <td><span class="badge bg-success-subtle text-success border border-success-subtle"><i class="bi bi-check2 me-1"></i>Tersimpan</span></td>';
    html += '  <td class="text-center">';
    html += '    <div class="d-flex justify-content-center gap-1">';
    const safeViewUrl = /^https:\/\/(drive|docs)\.google\.com\//i.test(String(f.view_url || '').trim()) ? String(f.view_url).trim() : '';
    const safeDlUrl = /^https:\/\/(drive|docs)\.google\.com\//i.test(String(f.download_url || '').trim()) ? String(f.download_url).trim() : '';
    if (safeViewUrl) {
      html += '      <a href="' + esc(safeViewUrl) + '" target="_blank" rel="noopener noreferrer" class="btn btn-outline-primary btn-sm py-0 px-2" title="Buka Dokumen di Google Drive"><i class="bi bi-eye-fill"></i></a>';
    }
    if (safeDlUrl) {
      html += '      <a href="' + esc(safeDlUrl) + '" target="_blank" rel="noopener noreferrer" class="btn btn-outline-secondary btn-sm py-0 px-2" title="Unduh Berkas"><i class="bi bi-download"></i></a>';
    }
    if (AppState.user && (AppState.user.role === 'admin' || AppState.user.role === 'operator_opd')) {
      html += '      <button type="button" class="btn btn-outline-danger btn-sm py-0 px-2 btn-delete-earsip" data-id="' + esc(f.id_arsip) + '" data-name="' + esc(f.nama_file) + '" title="Hapus Berkas"><i class="bi bi-trash"></i></button>';
    }
    html += '    </div>';
    html += '  </td>';
    html += '</tr>';
  });

  $('#tbody-earsip-files').html(html);
}

/**
 * Handle unggah berkas dari form modal E-Arsip
 */
function handleEArsipUpload(e) {
  e.preventDefault();

  if (!currentEArsipAsn) {
    Swal.fire('Data Kosong', 'Pilih data pegawai terlebih dahulu.', 'warning');
    return;
  }

  const kategori = $('#earsip-select-kategori').val();
  const fileInput = document.getElementById('earsip-file-input');
  const catatan = $('#earsip-input-catatan').val();

  if (!kategori) {
    Swal.fire('Kategori Belum Dipilih', 'Silakan pilih kategori dokumen yang akan diunggah.', 'warning');
    return;
  }

  if (!fileInput.files || fileInput.files.length === 0) {
    Swal.fire('File Belum Dipilih', 'Silakan pilih berkas dokumen yang ingin diunggah.', 'warning');
    return;
  }

  const file = fileInput.files[0];
  const maxBytes = 10 * 1024 * 1024; // 10 MB (SEC-09)
  if (file.size > maxBytes) {
    Swal.fire('Ukuran Terlalu Besar', 'Ukuran berkas maksimal 10 MB demi keandalan transmisi. File Anda: ' + (file.size / (1024 * 1024)).toFixed(1) + ' MB.', 'error');
    return;
  }

  const btnSubmit = $('#btn-submit-upload-earsip');
  btnSubmit.prop('disabled', true).html('<span class="spinner-border spinner-border-sm me-2"></span>Mengunggah ke Drive...');

  const reader = new FileReader();
  reader.onload = function(evt) {
    const base64Data = evt.target.result.split(',')[1];
    const payload = {
      nip: currentEArsipAsn.nip,
      nama_pegawai: currentEArsipAsn.nama,
      kategori: kategori,
      fileName: file.name,
      fileBase64: base64Data,
      fileMime: file.type || 'application/pdf',
      catatan: catatan
    };

    google.script.run
      .withSuccessHandler(function(res) {
        btnSubmit.prop('disabled', false).html('<i class="bi bi-cloud-arrow-up-fill me-1"></i> Unggah Dokumen ke Google Drive');
        if (res && res.success) {
          Swal.fire({
            icon: 'success',
            title: 'Unggah Berhasil',
            text: res.message,
            timer: 2000,
            showConfirmButton: false
          });
          // Reset form & reload files
          $('#form-upload-earsip')[0].reset();
          loadAsnArchiveFiles(currentEArsipAsn.nip);
        } else {
          Swal.fire('Unggah Gagal', (res ? res.message : 'Terjadi kesalahan tak terduga.'), 'error');
        }
      })
      .withFailureHandler(function(err) {
        btnSubmit.prop('disabled', false).html('<i class="bi bi-cloud-arrow-up-fill me-1"></i> Unggah Dokumen ke Google Drive');
        Swal.fire('Error Google Drive', esc(err.message || err), 'error');
      })
      .uploadAsnDocument(AppState.token, payload);
  };

  reader.onerror = function() {
    btnSubmit.prop('disabled', false).html('<i class="bi bi-cloud-arrow-up-fill me-1"></i> Unggah Dokumen ke Google Drive');
    Swal.fire('Gagal Membaca File', 'Tidak dapat membaca file lokal. Silakan coba kembali.', 'error');
  };

  reader.readAsDataURL(file);
}

/**
 * ========================================================================
 * FITUR AUDIT TRAIL & LOG AKTIVITAS SISTEM (KHUSUS ADMIN)
 * ========================================================================
 */

/**
 * ========================================================================
 * FITUR PENCADANGAN DATABASE (GOOGLE DRIVE BACKUP)
 * ========================================================================
 */
function checkAutoBackupStatus() {
  if (!AppState.user || AppState.user.role !== 'admin') return;
  google.script.run
    .withSuccessHandler(function (res) {
      if (!res || !res.success) return;
      updateAutoBackupUI(res.isEnabled);
    })
    .getAutoBackupStatus(AppState.token);
}

function updateAutoBackupUI(isEnabled) {
  if (isEnabled) {
    $('#auto-backup-status-text')
      .removeClass('bg-secondary-subtle text-secondary bg-danger-subtle text-danger')
      .addClass('bg-success-subtle text-success border-success-subtle')
      .html('<i class="bi bi-check-circle-fill me-1"></i>Aktif (Setiap 01:00 WIB)');
    $('#btn-toggle-auto-backup-label').text('Nonaktifkan Jadwal');
    $('#btn-toggle-auto-backup')
      .removeClass('btn-outline-primary')
      .addClass('btn-outline-danger');
  } else {
    $('#auto-backup-status-text')
      .removeClass('bg-secondary-subtle text-secondary bg-success-subtle text-success')
      .addClass('bg-secondary-subtle text-secondary border-secondary-subtle')
      .html('<i class="bi bi-pause-circle me-1"></i>Nonaktif');
    $('#btn-toggle-auto-backup-label').text('Aktifkan Harian');
    $('#btn-toggle-auto-backup')
      .removeClass('btn-outline-danger')
      .addClass('btn-outline-primary');
  }
}

function handleToggleAutoBackup() {
  const isCurrentlyActive = $('#auto-backup-status-text').text().includes('Aktif');
  const actionText = isCurrentlyActive ? 'menonaktifkan' : 'mengaktifkan';
  const promptText = isCurrentlyActive
    ? 'Pencadangan database harian otomatis (01:00 WIB) akan dimatikan.'
    : 'Sistem Google Apps Script akan otomatis membuat salinan Spreadsheet ke Google Drive setiap hari pukul 01:00 WIB.';

  Swal.fire({
    title: (isCurrentlyActive ? 'Nonaktifkan' : 'Aktifkan') + ' Backup Otomatis?',
    text: promptText,
    icon: 'question',
    showCancelButton: true,
    confirmButtonText: 'Ya, ' + (isCurrentlyActive ? 'Nonaktifkan' : 'Aktifkan'),
    cancelButtonText: 'Batal'
  }).then(result => {
    if (result.isConfirmed) {
      showLoading('Memperbarui konfigurasi pemicu...');
      google.script.run
        .withSuccessHandler(function (res) {
          hideLoading();
          if (res && res.success) {
            updateAutoBackupUI(res.isEnabled);
            Swal.fire('Berhasil', res.message, 'success');
            loadActivityLogs(true);
          } else {
            Swal.fire('Gagal', res ? res.message : 'Terjadi kesalahan.', 'error');
          }
        })
        .withFailureHandler(function (err) {
          hideLoading();
          Swal.fire('Kesalahan', err.message, 'error');
        })
        .toggleAutoBackup(AppState.token, !isCurrentlyActive);
    }
  });
}

function handleManualBackup() {
  Swal.fire({
    title: 'Cadangkan Database Sekarang?',
    text: 'Sistem akan menduplikasi Spreadsheet ke folder "Backup_Bank_Data_ASN" di Google Drive.',
    icon: 'info',
    showCancelButton: true,
    confirmButtonText: '<i class="bi bi-cloud-arrow-down-fill me-1"></i> Mulai Pencadangan',
    cancelButtonText: 'Batal',
    confirmButtonColor: getSwalTone('primary')
  }).then(result => {
    if (result.isConfirmed) {
      showLoading('Membuat salinan cadangan di Google Drive...');
      google.script.run
        .withSuccessHandler(function (res) {
          hideLoading();
          if (res && res.success) {
            const rawFolderUrl = String(res.folderUrl || '').trim();
            const safeFolderUrl = /^https:\/\/drive\.google\.com\//i.test(rawFolderUrl) ? esc(rawFolderUrl) : '';
            Swal.fire({
              icon: 'success',
              title: 'Pencadangan Berhasil!',
              html: `
                <p class="small text-muted mb-2">${esc(res.message)}</p>
                <div class="p-2 bg-light rounded font-monospace small mb-3 text-break">${esc(res.fileName)}</div>
                ${safeFolderUrl ? `<a href="${safeFolderUrl}" target="_blank" rel="noopener noreferrer" class="btn btn-outline-primary btn-sm">
                  <i class="bi bi-folder2-open me-1"></i> Buka Folder Backup di Drive
                </a>` : ''}
              `,
              confirmButtonText: 'Selesai'
            });
            loadActivityLogs(true);
          } else {
            Swal.fire('Gagal Cadangkan', res ? res.message : 'Terjadi kegagalan.', 'error');
          }
        })
        .withFailureHandler(function (err) {
          hideLoading();
          Swal.fire('Kesalahan Server', err.message, 'error');
        })
        .backupDatabaseNow(AppState.token);
    }
  });
}

function getLogActionBadge(aksi) {
  aksi = String(aksi || '');
  if (aksi.includes('HAPUS')) {
    return `<span class="badge bg-danger-subtle text-danger border border-danger-subtle font-monospace">${esc(aksi)}</span>`;
  }
  if (aksi.includes('TAMBAH') || aksi === 'SETUP_DATABASE') {
    return `<span class="badge bg-success-subtle text-success border border-success-subtle font-monospace">${esc(aksi)}</span>`;
  }
  if (aksi.includes('UBAH') || aksi.includes('RENAME') || aksi.includes('RESET')) {
    return `<span class="badge bg-warning-subtle text-warning-emphasis border border-warning-subtle font-monospace">${esc(aksi)}</span>`;
  }
  if (aksi === 'CONFIG_LAYANAN') {
    return `<span class="badge bg-warning-subtle text-warning-emphasis border border-warning-subtle font-monospace">${esc(aksi)}</span>`;
  }
  if (aksi === 'LOGIN_DIBATASI') {
    return `<span class="badge bg-danger-subtle text-danger border border-danger-subtle font-monospace">${esc(aksi)}</span>`;
  }
  if (aksi === 'LOGIN') {
    return `<span class="badge bg-info-subtle text-info-emphasis border border-info-subtle font-monospace">${esc(aksi)}</span>`;
  }
  if (aksi.includes('IMPOR')) {
    return `<span class="badge bg-primary-subtle text-primary border border-primary-subtle font-monospace">${esc(aksi)}</span>`;
  }
  return `<span class="badge bg-secondary-subtle text-secondary border border-secondary-subtle font-monospace">${esc(aksi)}</span>`;
}

function loadActivityLogs(silent) {
  if (!AppState.user || AppState.user.role !== 'admin') return;
  if (!silent) {
    $('#tbody-logs').html('<tr><td colspan="6" class="text-center text-muted py-4"><div class="spinner-border spinner-border-sm text-primary me-2"></div>Memuat riwayat log...</td></tr>');
  }

  google.script.run
    .withSuccessHandler(function (res) {
      if (!res || !res.success) {
        $('#tbody-logs').html(`<tr><td colspan="6" class="text-center text-danger py-4">${esc(res ? res.message : 'Gagal memuat log aktivitas.')}</td></tr>`);
        return;
      }
      AppState.activityLogs = res.logs || [];
      renderActivityLogs();
    })
    .withFailureHandler(function (err) {
      $('#tbody-logs').html(`<tr><td colspan="6" class="text-center text-danger py-4">Terjadi kesalahan server: ${esc(err && err.message ? err.message : err)}</td></tr>`);
    })
    .getActivityLogs(AppState.token, 200);
}

function renderActivityLogs() {
  const logs = AppState.activityLogs || [];
  const search = ($('#filter-log-search').val() || '').toLowerCase().trim();
  const actFilter = ($('#filter-log-action').val() || '').toUpperCase().trim();

  const filtered = logs.filter(l => {
    if (actFilter && !String(l.aksi || '').toUpperCase().includes(actFilter)) return false;
    if (search) {
      const match = (l.waktu || '').toLowerCase().includes(search) ||
                    (l.username || '').toLowerCase().includes(search) ||
                    (l.nama_user || '').toLowerCase().includes(search) ||
                    (l.aksi || '').toLowerCase().includes(search) ||
                    (l.target || '').toLowerCase().includes(search) ||
                    (l.keterangan || '').toLowerCase().includes(search);
      if (!match) return false;
    }
    return true;
  });

  $('#log-count-badge').text(filtered.length);

  if (filtered.length === 0) {
    $('#tbody-logs').html('<tr><td colspan="6" class="text-center text-muted py-4"><i class="bi bi-inbox fs-4 d-block mb-1"></i>Tidak ada riwayat aktivitas yang sesuai kriteria pencarian.</td></tr>');
    return;
  }

  let html = '';
  filtered.forEach((l, idx) => {
    html += `
      <tr>
        <td class="text-center text-muted small">${idx + 1}</td>
        <td class="text-nowrap small text-secondary"><i class="bi bi-clock me-1"></i>${esc(l.waktu)}</td>
        <td>
          <div class="fw-semibold small">${esc(l.nama_user)}</div>
          <div class="text-muted" style="font-size: 0.72rem;">@${esc(l.username)}</div>
        </td>
        <td>${getLogActionBadge(l.aksi)}</td>
        <td class="fw-medium font-monospace small">${esc(l.target)}</td>
        <td class="small text-secondary">${esc(l.keterangan)}</td>
      </tr>
    `;
  });
  $('#tbody-logs').html(html);
}

function exportActivityLogsToExcel() {
  const logs = AppState.activityLogs || [];
  if (logs.length === 0) {
    Swal.fire('Data Kosong', 'Belum ada data log aktivitas untuk diekspor.', 'info');
    return;
  }

  const sheetRows = [
    ['PEMERINTAH KABUPATEN LEBONG - AUDIT TRAIL & LOG AKTIVITAS SISTEM'],
    ['Dicetak pada: ' + new Date().toLocaleString('id-ID') + ' | Oleh: ' + (AppState.user ? AppState.user.nama_lengkap : '-')],
    [],
    ['No', 'ID Log', 'Waktu', 'Username', 'Nama Pengguna', 'Aksi', 'Target', 'Keterangan']
  ];

  logs.forEach((l, idx) => {
    sheetRows.push([
      idx + 1,
      l.id_log,
      l.waktu,
      l.username,
      l.nama_user,
      l.aksi,
      l.target,
      l.keterangan
    ]);
  });

  const ws = XLSX.utils.aoa_to_sheet(sheetRows);
  ws['!cols'] = [
    { wch: 5 },  // No
    { wch: 38 }, // ID Log
    { wch: 22 }, // Waktu
    { wch: 18 }, // Username
    { wch: 28 }, // Nama
    { wch: 22 }, // Aksi
    { wch: 28 }, // Target
    { wch: 50 }  // Keterangan
  ];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Log_Aktivitas');
  const out = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
  saveBlobCompat(new Blob([out], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), `Log_Aktivitas_ASN_Lebong_${buildTimestampSlug()}.xlsx`);
}

function renderUsersManagementTable() {
  let html = '';
  AppState.usersList.forEach(u => {
    const isSelf = AppState.user && (u.username.toLowerCase() === AppState.user.username.toLowerCase());
    const roleBadge = u.role === 'admin'
      ? '<span class="badge bg-warning text-dark">ADMIN</span>'
      : (u.role === 'operator_opd'
      ? (function () {
          const lst = parseOpdAccessList(u.opd_list || u.opd_akses);
          const pills = lst.length > 0
            ? lst.map(o => '<span class="badge bg-light text-dark border me-1 mt-1" style="font-weight:500;">' + esc(o) + '</span>').join('')
            : '<div class="small text-muted mt-1">-</div>';
          return '<span class="badge bg-info text-dark">OPERATOR OPD (' + lst.length + ')</span><div class="d-flex flex-wrap">' + pills + '</div>';
        })() 
          : '<span class="badge bg-secondary-subtle text-secondary border">USER</span>');
    const statusBadge = u.status_aktif.toLowerCase() === 'aktif'
      ? '<span class="badge bg-success-subtle text-success border border-success-subtle">Aktif</span>'
      : '<span class="badge bg-danger-subtle text-danger border border-danger-subtle">Nonaktif</span>';
    const mustChangeBadge = u.must_change_password
      ? '<div class="mt-1"><span class="badge badge-verif badge-verif-pending"><i class="bi bi-key-fill me-1" aria-hidden="true"></i>Wajib Ganti Sandi</span></div>'
      : '';

    html += `
      <tr>
        <td class="font-monospace text-muted small">${esc(u.id_user)}</td>
        <td class="fw-semibold">
          ${esc(u.username)}
          ${isSelf ? '<span class="badge bg-secondary ms-1" style="font-size:0.65rem;">Anda</span>' : ''}
        </td>
        <td>${esc(u.nama_lengkap)}</td>
        <td>${roleBadge}</td>
        <td>${statusBadge}${mustChangeBadge}</td>
        <td class="text-center">
          <div class="d-inline-flex flex-wrap justify-content-center gap-1">
            <button class="btn btn-outline-primary btn-sm py-0 px-2 btn-edit-user" data-id="${esc(u.id_user)}" title="Edit Akun &amp; Sandi">
              <i class="bi bi-pencil-square"></i> Edit
            </button>
            ${!isSelf ? `
              <button class="btn btn-outline-warning btn-sm py-0 px-2 text-dark btn-reset-temp-pwd" data-id="${esc(u.id_user)}" title="Reset Sandi Sementara 1-Klik">
                <i class="bi bi-key-fill"></i> Reset Sandi
              </button>
              <button class="btn btn-outline-danger btn-sm py-0 px-2 btn-delete-user" data-id="${esc(u.id_user)}" title="Hapus Akun">
                <i class="bi bi-trash"></i>
              </button>
            ` : ''}
          </div>
        </td>
      </tr>
    `;
  });

  $('#tbody-users').html(html || '<tr><td colspan="6" class="text-center text-muted py-3">Belum ada data pengguna.</td></tr>');
}

/**
 * Render Pengaturan Master Referensi Dropdown (Mendukung Enter, Auto-Scroll & Counter)
 */
function renderMasterRefSection(scrollToCat = null) {
  const defaultCategories = [
    { key: 'opd', title: 'Organisasi Perangkat Daerah (OPD)', icon: 'bi-building', isCore: true },
    { key: 'tipe_box', title: 'Box Talenta (9-Box Matrix)', icon: 'bi-grid-3x3-gap', isCore: true },
    { key: 'pangkat_golongan', title: 'Pangkat / Golongan Ruang', icon: 'bi-award', isCore: true },
    { key: 'eselon', title: 'Jenjang Eselon Jabatan', icon: 'bi-diagram-3', isCore: true }
  ];

  const categories = (AppState.master && Array.isArray(AppState.master._categories) && AppState.master._categories.length)
    ? AppState.master._categories
    : defaultCategories;

  let html = '';
  categories.forEach(cat => {
    const items = AppState.master[cat.key] || [];
    const listItems = items.map(val => `
      <li class="list-group-item d-flex justify-content-between align-items-center py-2 px-3 small">
        <span>${esc(val)}</span>
        <div class="d-flex gap-1">
          <button type="button" class="btn btn-link text-primary p-0 btn-edit-master" data-cat="${cat.key}" data-val="${esc(val)}" title="Edit opsi">
            <i class="bi bi-pencil-square"></i>
          </button>
          <button type="button" class="btn btn-link text-danger p-0 btn-del-master" data-cat="${cat.key}" data-val="${esc(val)}" title="Hapus opsi">
            <i class="bi bi-trash"></i>
          </button>
        </div>
      </li>
    `).join('');

    const headerActions = cat.isCore
      ? `
        <div class="d-flex align-items-center gap-1">
          <span class="badge bg-secondary bg-opacity-10 text-secondary border border-secondary-subtle rounded-pill">Sistem (Core)</span>
          <span class="badge bg-primary bg-opacity-10 text-primary rounded-pill">${items.length} opsi</span>
        </div>
      `
      : `
        <div class="d-flex align-items-center gap-2">
          <span class="badge bg-success bg-opacity-10 text-success border border-success-subtle rounded-pill">Kustom</span>
          <span class="badge bg-primary bg-opacity-10 text-primary rounded-pill">${items.length} opsi</span>
          <button type="button" class="btn btn-outline-primary btn-sm py-0 px-2 btn-edit-category" data-cat="${cat.key}" data-title="${esc(cat.title)}" title="Edit judul kategori">
            <i class="bi bi-pencil-square me-1"></i> Edit
          </button>
          <button type="button" class="btn btn-outline-danger btn-sm py-0 px-2 btn-del-category" data-cat="${cat.key}" data-title="${esc(cat.title)}" title="Hapus seluruh kartu kategori ini">
            <i class="bi bi-trash-fill me-1"></i> Hapus Kartu
          </button>
        </div>
      `;

    html += `
      <div class="col-md-6" id="card-master-${cat.key}">
        <div class="card content-card p-3 h-100">
          <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
            <h6 class="fw-bold mb-0"><i class="bi ${cat.icon || 'bi-folder2'} text-primary me-1"></i> ${esc(cat.title)}</h6>
            <div>${headerActions}</div>
          </div>
          <form class="form-add-master mb-3" data-cat="${cat.key}">
            <div class="input-group input-group-sm">
              <input type="text" class="form-control input-new-master" aria-label="Tambah item referensi ${esc(cat.title)}" placeholder="Ketik item baru lalu tekan Enter / Tambah...">
              <button class="btn btn-primary fw-semibold" type="submit">
                <i class="bi bi-plus-lg"></i> Tambah
              </button>
            </div>
          </form>
          <ul class="list-group list-group-flush border rounded overflow-auto" data-list-cat="${cat.key}" style="max-height: 240px;">
            ${listItems || '<li class="list-group-item text-muted small text-center py-3">Belum ada item referensi</li>'}
          </ul>
        </div>
      </div>
    `;
  });

  const container = $('#master-cards-container');
  container.html(html);

  if (scrollToCat) {
    const targetList = container.find(`ul[data-list-cat="${scrollToCat}"]`)[0];
    if (targetList) {
      targetList.scrollTop = targetList.scrollHeight;
    }
  }

  container.find('.form-add-master').on('submit', function (e) {
    e.preventDefault();
    const form = $(this);
    const cat = form.attr('data-cat');
    const input = form.find('.input-new-master');
    const val = input.val().trim();

    if (!val) {
      Swal.fire({ icon: 'info', title: 'Input Kosong', text: 'Silakan ketik nama item referensi terlebih dahulu.', timer: 1600, showConfirmButton: false });
      input.trigger('focus');
      return;
    }

    const btn = form.find('button[type="submit"]');
    btn.prop('disabled', true).html('<span class="spinner-border spinner-border-sm"></span>');
    showLoading('Menambahkan item referensi...');

    google.script.run
      .withSuccessHandler(function (res) {
        hideLoading();
        btn.prop('disabled', false).html('<i class="bi bi-plus-lg"></i> Tambah');
        if (!res || !res.success) {
          Swal.fire('Gagal', (res && res.message) ? res.message : 'Gagal menyimpan referensi.', 'warning');
          return;
        }
        Swal.fire({ icon: 'success', title: 'Berhasil', text: res.message, timer: 1400, showConfirmButton: false });
        if (res.master) {
          AppState.master = res.master;
          populateFilterDropdowns();
          renderMasterRefSection(cat);
        } else {
          loadAllApplicationData(false);
        }
      })
      .withFailureHandler(function (err) {
        btn.prop('disabled', false).html('<i class="bi bi-plus-lg"></i> Tambah');
        handleServerError(err);
      })
      .manageMasterRef(AppState.token, 'add', cat, val);
  });

  // Edit item referensi (rename)
  container.find('.btn-edit-master').on('click', function () {
    var cat = $(this).attr('data-cat');
    var oldVal = $(this).attr('data-val');

    Swal.fire({
      title: 'Edit Item Referensi',
      input: 'text',
      inputLabel: 'Ubah nama item:',
      inputValue: oldVal,
      showCancelButton: true,
      cancelButtonText: 'Batal',
      confirmButtonText: 'Simpan Perubahan',
      inputValidator: function (v) {
        if (!v || !v.trim()) return 'Nama item tidak boleh kosong.';
        if (v.trim() === oldVal) return 'Nama baru sama dengan nama lama.';
      }
    }).then(function (result) {
      if (result.isConfirmed) {
        var newVal = result.value.trim();
        showLoading('Menyimpan perubahan...');
        google.script.run
          .withSuccessHandler(function (res) {
            hideLoading();
            if (!res || !res.success) {
              Swal.fire('Gagal', (res && res.message) ? res.message : 'Gagal mengubah referensi.', 'warning');
              return;
            }
            Swal.fire({ icon: 'success', title: 'Berhasil', text: res.message, timer: 1500, showConfirmButton: false });
            if (res.master) {
              AppState.master = res.master;
              populateFilterDropdowns();
              renderMasterRefSection();
            } else {
              loadAllApplicationData(false);
            }
          })
          .withFailureHandler(handleServerError)
          .manageMasterRef(AppState.token, 'edit', cat, oldVal, newVal);
      }
    });
  });

  container.find('.btn-del-master').on('click', function () {
    const cat = $(this).attr('data-cat');
    const val = $(this).attr('data-val');

    Swal.fire({
      title: 'Hapus Opsi Referensi?',
      text: `Hapus "${val}" dari daftar pilihan dropdown?`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: getSwalTone('danger'),
      customClass: { confirmButton: 'swal-tone-danger' },
      cancelButtonText: 'Batal',
      confirmButtonText: 'Hapus'
    }).then((r) => {
      if (r.isConfirmed) {
        showLoading('Memperbarui referensi...');
        google.script.run
          .withSuccessHandler(function (res) {
            hideLoading();
            if (!res || !res.success) {
              Swal.fire('Gagal', (res && res.message) ? res.message : 'Gagal menghapus referensi.', 'warning');
              return;
            }
            Swal.fire({ icon: 'success', title: 'Terhapus', text: res.message, timer: 1300, showConfirmButton: false });
            if (res.master) {
              AppState.master = res.master;
              populateFilterDropdowns();
              renderMasterRefSection();
            } else {
              loadAllApplicationData(false);
            }
          })
          .withFailureHandler(handleServerError)
          .manageMasterRef(AppState.token, 'delete', cat, val);
      }
    });
  });

  // Edit judul kategori kustom (rename)
  container.find('.btn-edit-category').on('click', function () {
    var catKey = $(this).attr('data-cat');
    var oldTitle = $(this).attr('data-title');

    Swal.fire({
      title: 'Edit Judul Kategori',
      input: 'text',
      inputLabel: 'Ubah nama kategori:',
      inputValue: oldTitle,
      showCancelButton: true,
      cancelButtonText: 'Batal',
      confirmButtonText: 'Simpan',
      inputAttributes: { maxlength: 50 },
      inputValidator: function (v) {
        if (!v || !v.trim()) return 'Nama kategori tidak boleh kosong.';
        if (v.trim().length > 50) return 'Maksimal 50 karakter.';
        if (v.trim() === oldTitle) return 'Nama baru sama dengan nama lama.';
      }
    }).then(function (result) {
      if (result.isConfirmed) {
        var newTitle = result.value.trim();
        showLoading('Menyimpan perubahan judul...');
        google.script.run
          .withSuccessHandler(function (res) {
            hideLoading();
            if (!res || !res.success) {
              Swal.fire('Gagal', (res && res.message) ? res.message : 'Gagal mengubah judul kategori.', 'warning');
              return;
            }
            Swal.fire({ icon: 'success', title: 'Berhasil', text: res.message, timer: 1500, showConfirmButton: false });
            if (res.master) {
              AppState.master = res.master;
              populateFilterDropdowns();
              renderMasterRefSection();
              renderAsnTable();
            } else {
              loadAllApplicationData(false);
            }
          })
          .withFailureHandler(handleServerError)
          .renameMasterCategory(AppState.token, catKey, newTitle);
      }
    });
  });

  container.find('.btn-del-category').on('click', function () {
    const catKey = $(this).attr('data-cat');
    const catTitle = $(this).attr('data-title');

    Swal.fire({
      title: 'Hapus Seluruh Kartu Kategori?',
      html: `Yakin ingin menghapus kategori <b>"${esc(catTitle)}"</b> beserta seluruh opsinya?<br><small class="text-danger">Kolom ini akan dihapus dari sheet Master_Referensi.</small>`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: getSwalTone('danger'),
      customClass: { confirmButton: 'swal-tone-danger' },
      cancelButtonText: 'Batal',
      confirmButtonText: 'Ya, Hapus Kartu'
    }).then((r) => {
      if (r.isConfirmed) {
        showLoading('Menghapus kategori referensi...');
        google.script.run
          .withSuccessHandler(function (res) {
            hideLoading();
            if (!res || !res.success) {
              Swal.fire('Gagal', (res && res.message) ? res.message : 'Gagal menghapus kategori.', 'warning');
              return;
            }
            Swal.fire({ icon: 'success', title: 'Kategori Dihapus', text: res.message, timer: 1400, showConfirmButton: false });
            if (res.master) {
              AppState.master = res.master;
              renderMasterRefSection();
            } else {
              loadAllApplicationData(false);
            }
          })
          .withFailureHandler(handleServerError)
          .deleteMasterCategory(AppState.token, catKey);
      }
    });
  });
}


/**
 * ========================================================================
 * PENJADWALAN EMAIL PENGINGAT MINGGUAN, TEMPAT SAMPAH (TRASH) & RIWAYAT KARIR
 * ========================================================================
 */
let currentRiwayatAsn = null;

function checkAutoAlertEmailStatus() {
  if (!AppState.user || AppState.user.role !== 'admin') return;
  google.script.run
    .withSuccessHandler(function (res) {
      if (!res || !res.success) return;
      const btn = $('#btn-toggle-auto-alert');
      btn.data('enabled', Boolean(res.isEnabled));
      if (res.isEnabled) {
        btn.removeClass('btn-outline-secondary').addClass('btn-success text-white');
        $('#btn-toggle-auto-alert-label').text('Auto Mingguan: Aktif');
      } else {
        btn.removeClass('btn-success text-white').addClass('btn-outline-secondary');
        $('#btn-toggle-auto-alert-label').text('Aktifkan Jadwal Mingguan');
      }
    })
    .getAutoAlertEmailStatus(AppState.token);
}

function handleToggleAutoAlertEmail() {
  const isEnabled = Boolean($('#btn-toggle-auto-alert').data('enabled'));
  Swal.fire({
    title: (isEnabled ? 'Nonaktifkan' : 'Aktifkan') + ' Email Pengingat Mingguan?',
    text: isEnabled
      ? 'Pengiriman rekap jatuh tempo otomatis tiap Senin pukul 08:00 WIB akan dihentikan.'
      : 'Sistem akan mengirim rekap jatuh tempo Kontrak PPPK & KGB otomatis setiap Senin pukul 08:00 WIB.',
    icon: 'question',
    showCancelButton: true,
    confirmButtonText: isEnabled ? 'Ya, Nonaktifkan' : 'Ya, Aktifkan',
    cancelButtonText: 'Batal'
  }).then(function (r) {
    if (!r.isConfirmed) return;
    showLoading('Memperbarui jadwal pengingat...');
    google.script.run
      .withSuccessHandler(function (res) {
        hideLoading();
        if (res && res.success) {
          Swal.fire('Berhasil', res.message, 'success');
          checkAutoAlertEmailStatus();
        } else {
          Swal.fire('Gagal', (res && res.message) || 'Terjadi kesalahan.', 'error');
        }
      })
      .withFailureHandler(handleServerError)
      .toggleAutoAlertEmail(AppState.token, !isEnabled);
  });
}

const TrashMultiSelect = {
  filterItems: function (items, rawQuery) {
    const list = Array.isArray(items) ? items : [];
    const q = String(rawQuery || '').trim().toLowerCase();
    if (!q) return list.slice();
    return list.filter(function (it) {
      const hay = [
        it.nip,
        it.nama,
        it.jabatan,
        it.opd,
        it.deleted_by,
        it.deleted_reason,
      ]
        .map(function (v) { return String(v || '').toLowerCase(); })
        .join(' ');
      return hay.indexOf(q) !== -1;
    });
  },

  computeSelectAllState: function (visibleItems, selectedCollection) {
    const list = Array.isArray(visibleItems) ? visibleItems : [];
    const selectedSet = selectedCollection instanceof Set
      ? selectedCollection
      : new Set(Array.isArray(selectedCollection) ? selectedCollection : []);
    let selectedVisible = 0;
    for (let i = 0; i < list.length; i++) {
      if (selectedSet.has(String(list[i].id_record))) {
        selectedVisible++;
      }
    }
    const totalVisible = list.length;
    return {
      totalVisible: totalVisible,
      selectedVisible: selectedVisible,
      checked: totalVisible > 0 && selectedVisible === totalVisible,
      indeterminate: selectedVisible > 0 && selectedVisible < totalVisible,
    };
  },

  toggleSelectAllVisible: function (visibleItems, currentSelection, shouldSelect) {
    const list = Array.isArray(visibleItems) ? visibleItems : [];
    const next = new Set(Array.isArray(currentSelection) ? currentSelection : currentSelection instanceof Set ? Array.from(currentSelection) : []);
    for (let i = 0; i < list.length; i++) {
      const id = String(list[i].id_record || '').trim();
      if (!id) continue;
      if (shouldSelect) next.add(id);
      else next.delete(id);
    }
    return Array.from(next);
  },
};

if (typeof window !== 'undefined') {
  window.TrashMultiSelect = TrashMultiSelect;
}

const TrashModalState = {
  items: [],
  visibleItems: [],
  selectedIds: new Set(),
  query: '',
};

function resetTrashSelectionState() {
  TrashModalState.selectedIds.clear();
  updateTrashSelectionUI();
}

function updateTrashSelectionUI() {
  const count = TrashModalState.selectedIds.size;
  $('#trash-selected-count').text(count);
  $('#btn-bulk-restore-trash').prop('disabled', count === 0);
  $('#btn-bulk-purge-trash').prop('disabled', count === 0);

  const selectAllEl = document.getElementById('cb-select-all-trash');
  if (selectAllEl) {
    const state = TrashMultiSelect.computeSelectAllState(
      TrashModalState.visibleItems,
      TrashModalState.selectedIds
    );
    selectAllEl.disabled = state.totalVisible === 0;
    selectAllEl.checked = state.checked;
    selectAllEl.indeterminate = state.indeterminate;
  }

  $('#tbody-trash-asn .cb-row-trash').each(function () {
    const id = String($(this).val() || '');
    const isSel = TrashModalState.selectedIds.has(id);
    if (this.checked !== isSel) this.checked = isSel;
    $(this).closest('tr').toggleClass('trash-row-selected', isSel);
  });
}

function renderTrashTableRows() {
  TrashModalState.visibleItems = TrashMultiSelect.filterItems(
    TrashModalState.items,
    TrashModalState.query
  );
  const items = TrashModalState.visibleItems;
  if (TrashModalState.items.length === 0) {
    $('#tbody-trash-asn').html('<tr><td colspan="7" class="text-center text-muted py-4">Tempat Sampah kosong.</td></tr>');
    updateTrashSelectionUI();
    return;
  }
  if (items.length === 0) {
    $('#tbody-trash-asn').html('<tr><td colspan="7" class="text-center text-muted py-4">Tidak ada data di Tempat Sampah yang cocok dengan kata kunci pencarian.</td></tr>');
    updateTrashSelectionUI();
    return;
  }
  let html = '';
  items.forEach(function (it) {
    const recId = String(it.id_record || '');
    const isChecked = TrashModalState.selectedIds.has(recId);
    html += '<tr class="' + (isChecked ? 'trash-row-selected' : '') + '">'
      + '<td class="trash-cb-col text-center">'
      + '  <label class="trash-cb-hitarea" for="cb-trash-' + esc(recId) + '">'
      + '    <input type="checkbox" class="form-check-input trash-cb cb-row-trash" id="cb-trash-' + esc(recId) + '" value="' + esc(recId) + '"' + (isChecked ? ' checked' : '') + ' aria-label="Pilih ' + esc(it.nama || it.nip) + '">'
      + '  </label>'
      + '</td>'
      + '<td class="font-monospace small">' + esc(it.nip) + '</td>'
      + '<td class="fw-semibold">' + esc(it.nama) + '</td>'
      + '<td class="small">' + esc(it.jabatan) + '<div class="text-muted">' + esc(it.opd) + '</div></td>'
      + '<td class="small">' + esc(it.deleted_by) + '<div class="text-muted">' + esc(it.deleted_reason) + '</div></td>'
      + '<td class="small text-nowrap">' + esc(it.deleted_at) + '</td>'
      + '<td class="text-center text-nowrap">'
      + '  <button type="button" class="btn btn-outline-success btn-sm trash-row-btn btn-restore-trash me-1" data-id="' + esc(recId) + '" data-nama="' + esc(it.nama) + '"><i class="bi bi-arrow-counterclockwise me-1" aria-hidden="true"></i>Pulihkan</button>'
      + '  <button type="button" class="btn btn-outline-danger btn-sm trash-row-btn btn-purge-trash" data-id="' + esc(recId) + '" data-nama="' + esc(it.nama) + '" title="Hapus Permanen" aria-label="Hapus permanen ' + esc(it.nama) + '"><i class="bi bi-x-lg" aria-hidden="true"></i></button>'
      + '</td>'
      + '</tr>';
  });
  $('#tbody-trash-asn').html(html);
  updateTrashSelectionUI();
}

function openTrashModal(isRefreshOnly) {
  if (!isRefreshOnly) {
    TrashModalState.query = '';
    $('#trash-search-input').val('');
  }
  resetTrashSelectionState();
  $('#tbody-trash-asn').html('<tr><td colspan="7" class="text-center py-4 text-muted"><div class="spinner-border spinner-border-sm text-primary me-2"></div>Memuat Tempat Sampah...</td></tr>');
  const modalEl = document.getElementById('modalTrashAsn');
  if (modalEl && typeof bootstrap !== 'undefined' && bootstrap.Modal) {
    const inst = bootstrap.Modal.getOrCreateInstance(modalEl, { focus: false });
    if (!isRefreshOnly) inst.show();
  }
  google.script.run
    .withSuccessHandler(function (res) {
      if (!res || !res.success) {
        TrashModalState.items = [];
        TrashModalState.visibleItems = [];
        $('#tbody-trash-asn').html('<tr><td colspan="7" class="text-center text-danger py-3">' + esc((res && res.message) || 'Gagal memuat.') + '</td></tr>');
        updateTrashSelectionUI();
        return;
      }
      TrashModalState.items = res.items || [];
      AppState.trashCount = TrashModalState.items.length;
      $('#badge-trash-count').text(AppState.trashCount);
      renderTrashTableRows();
    })
    .withFailureHandler(handleServerError)
    .getTrashAsnList(AppState.token);
}

function openRiwayatModal(asnItem) {
  if (!asnItem || !asnItem.nip) return;
  currentRiwayatAsn = asnItem;
  $('#riwayat-pegawai-subtitle').text((asnItem.nama || '-') + ' — NIP ' + (asnItem.nip || '-') + ' (' + (asnItem.opd || '-') + ')');
  $('#form-riwayat-karir')[0].reset();
  $('#tbody-riwayat-karir').html('<tr><td colspan="4" class="text-center py-4 text-muted"><div class="spinner-border spinner-border-sm text-primary me-2"></div>Memuat riwayat karir...</td></tr>');
  new bootstrap.Modal(document.getElementById('modalRiwayatKarir')).show();
  loadAsnRiwayatList(asnItem.nip);
}

function loadAsnRiwayatList(nip) {
  const isEditor = AppState.user && (AppState.user.role === 'admin' || AppState.user.role === 'operator_opd');
  google.script.run
    .withSuccessHandler(function (res) {
      if (!res || !res.success) {
        $('#tbody-riwayat-karir').html('<tr><td colspan="4" class="text-center text-danger py-3">' + esc((res && res.message) || 'Gagal memuat riwayat.') + '</td></tr>');
        return;
      }
      const items = res.items || [];
      if (items.length === 0) {
        $('#tbody-riwayat-karir').html('<tr><td colspan="4" class="text-center text-muted py-4">Belum ada catatan riwayat karir / SK untuk pegawai ini.</td></tr>');
        return;
      }
      let html = '';
      items.forEach(function (r) {
        html += '<tr>'
          + '<td><span class="badge bg-primary-subtle text-primary border border-primary-subtle">' + esc(r.jenis_riwayat) + '</span></td>'
          + '<td class="small text-nowrap"><div><b>TMT:</b> ' + esc(r.tmt || '-') + '</div><div class="text-muted">SK: ' + esc(r.tanggal_sk || '-') + '</div></td>'
          + '<td class="small"><div class="fw-semibold font-monospace">' + esc(r.nomor_sk || 'Tanpa Nomor SK') + '</div><div>' + esc(r.uraian) + '</div><div class="text-muted" style="font-size:0.72rem;">Dicatat: ' + esc(r.dicatat_oleh || '-') + ' (' + esc(r.dicatat_pada || '-') + ')</div></td>'
          + (isEditor ? '<td class="text-center"><button type="button" class="btn btn-outline-danger btn-sm py-0 px-2 btn-delete-riwayat" data-id="' + esc(r.id_riwayat) + '"><i class="bi bi-trash"></i></button></td>' : '')
          + '</tr>';
      });
      $('#tbody-riwayat-karir').html(html);
    })
    .withFailureHandler(handleServerError)
    .getAsnRiwayat(AppState.token, nip);
}

const AsnModalPhotoController = {
  DEFAULT_HINT: 'Format JPG, PNG, atau WebP. Otomatis dikompresi maks. 400x400 px (< 150 KB) dan hanya tampil di sistem internal.',
  state: {
    mode: 'unchanged',
    existingFileId: '',
    existingNip: '',
    staged: null,
    loadSeq: 0
  },

  updatePreviewInitials: function (rawName) {
    const initials = typeof extractAsnInitials === 'function' ? extractAsnInitials(rawName) : 'ASN';
    $('#asn-photo-preview-initials').text(initials);
  },

  initForItem: function (item) {
    this.state.loadSeq++;
    const curSeq = this.state.loadSeq;
    const fotoId = (typeof AsnPhotoManager !== 'undefined' && item)
      ? AsnPhotoManager.getItemPhotoId(item)
      : '';
    this.state.mode = 'unchanged';
    this.state.existingFileId = fotoId;
    this.state.existingNip = String((item && item.nip) || '').trim();
    this.state.staged = null;

    $('#asn-photo-input').val('');
    this.updatePreviewInitials(item ? item.nama : ($('#asn-nama').val() || ''));

    const previewImg = $('#asn-photo-preview-img');
    const badge = $('#asn-photo-state-badge');
    const pickLbl = $('#lbl-asn-photo-pick');
    const removeBtn = $('#btn-asn-photo-remove');
    const feedback = $('#asn-photo-feedback');

    if (!fotoId) {
      previewImg.attr('src', '').addClass('d-none');
      pickLbl.text('Pilih Foto');
      removeBtn.addClass('d-none');
      badge.text('Opsional');
      feedback.text(this.DEFAULT_HINT).removeClass('text-danger text-success fw-semibold');
      return;
    }

    pickLbl.text('Ganti Foto');
    removeBtn.removeClass('d-none');
    badge.text('Tersimpan');

    const cachedUri = (typeof AsnPhotoManager !== 'undefined') ? AsnPhotoManager.getCached(fotoId) : '';
    if (cachedUri) {
      previewImg.attr('src', cachedUri).removeClass('d-none');
      feedback.text('Foto profil tersimpan di folder Google Drive privat pegawai.').removeClass('text-danger text-success fw-semibold');
      return;
    }

    previewImg.attr('src', '').addClass('d-none');
    feedback.text('Memuat pratinjau foto profil tersimpan...').removeClass('text-danger text-success fw-semibold');

    const self = this;
    if (typeof AsnPhotoManager !== 'undefined') {
      AsnPhotoManager.ensurePhotoByItem(item).then(function (uri) {
        if (self.state.loadSeq !== curSeq || self.state.mode !== 'unchanged') return;
        if (uri && uri.indexOf('data:image/') === 0) {
          previewImg.attr('src', uri).removeClass('d-none');
          feedback.text('Foto profil tersimpan di folder Google Drive privat pegawai.');
        } else {
          feedback.text('Pratinjau foto belum dapat dimuat. Anda tetap dapat mengganti atau menghapus foto.');
        }
      });
    }
  }
};

if (typeof window !== 'undefined') {
  window.AsnModalPhotoController = AsnModalPhotoController;
  window.initAsnModalPhotoState = function (item) {
    AsnModalPhotoController.initForItem(item);
  };
}

$(document).ready(function () {
  initDashboardSearch();

  $('#asn-nama').on('input', function () {
    AsnModalPhotoController.updatePreviewInitials($(this).val());
  });

  $('#btn-asn-photo-pick').on('click', function () {
    const inp = document.getElementById('asn-photo-input');
    if (inp) inp.click();
  });

  $('#asn-photo-input').on('change', async function (e) {
    const file = e.target.files && e.target.files[0];
    if (!file) return;

    const pickBtn = $('#btn-asn-photo-pick');
    const feedback = $('#asn-photo-feedback');
    pickBtn.prop('disabled', true);
    feedback.text('Mengompresi foto ke ukuran optimal (maks. 400x400 px)...').removeClass('text-danger text-success fw-semibold');

    try {
      const compressed = await AsnPhotoManager.compressImageFile(file);
      AsnModalPhotoController.state.loadSeq++;
      AsnModalPhotoController.state.mode = 'upload';
      AsnModalPhotoController.state.staged = compressed;

      $('#asn-photo-preview-img').attr('src', compressed.dataUrl).removeClass('d-none');
      $('#lbl-asn-photo-pick').text('Ganti Foto');
      $('#btn-asn-photo-remove').removeClass('d-none');
      $('#asn-photo-state-badge').text('Siap Disimpan');
      feedback
        .text('Siap diunggah saat Simpan Data: ' + compressed.width + 'x' + compressed.height + ' px (' + compressed.sizeKb + ' KB, JPEG).')
        .removeClass('text-danger')
        .addClass('text-success fw-semibold');
    } catch (err) {
      const msg = (err && err.message) ? err.message : 'Gagal memproses berkas foto.';
      feedback.text(msg).removeClass('text-success').addClass('text-danger fw-semibold');
      Swal.fire('Foto Tidak Valid', msg, 'warning');
    } finally {
      pickBtn.prop('disabled', false);
      e.target.value = '';
    }
  });

  $('#btn-asn-photo-remove').on('click', function () {
    AsnModalPhotoController.state.loadSeq++;
    AsnModalPhotoController.state.staged = null;
    $('#asn-photo-input').val('');
    $('#asn-photo-preview-img').attr('src', '').addClass('d-none');
    $('#btn-asn-photo-remove').addClass('d-none');
    $('#lbl-asn-photo-pick').text('Pilih Foto');

    if (AsnModalPhotoController.state.existingFileId) {
      AsnModalPhotoController.state.mode = 'delete';
      $('#asn-photo-state-badge').text('Akan Dihapus');
      $('#asn-photo-feedback')
        .text('Foto profil akan dihapus dari Google Drive saat Anda menekan Simpan Data.')
        .removeClass('text-danger text-success')
        .addClass('fw-semibold');
    } else {
      AsnModalPhotoController.state.mode = 'unchanged';
      $('#asn-photo-state-badge').text('Opsional');
      $('#asn-photo-feedback')
        .text(AsnModalPhotoController.DEFAULT_HINT)
        .removeClass('text-danger text-success fw-semibold');
    }
  });
  

  // --- EVENT LISTENER CETAK BIODATA ASN (FASE 2) ---
  $('#tbody-asn').on('click', '.btn-print-profile', function () {
    const id = $(this).data('id');
    const item = AppState.asnList.find(r => r.id_record === id);
    if (!item) return;
    generateAsnResumePdf(item);
  });

  $('#btn-modal-print-profile').on('click', function () {
    const id = $('#asn-id-record').val() || $('#asn-id').val();
    let baseItem = AppState.asnList.find(r => r.id_record === id);
    if (!baseItem) {
      const nip = $('#asn-nip').val();
      baseItem = AppState.asnList.find(r => r.nip === nip);
    }
    const item = Object.assign({}, baseItem || {
      id_record: id || 'REC-TEMP',
      custom_fields: {}
    }, {
      nip: $('#asn-nip').val() || (baseItem && baseItem.nip) || '',
      nama: $('#asn-nama').val() || (baseItem && baseItem.nama) || '',
      jabatan: $('#asn-jabatan').val() || (baseItem && baseItem.jabatan) || '',
      pangkat_golongan: $('#asn-golongan').val() || (baseItem && baseItem.pangkat_golongan) || '',
      eselon: $('#asn-eselon').val() || (baseItem && baseItem.eselon) || '',
      opd: $('#asn-opd').val() || (baseItem && baseItem.opd) || '',
      tipe_box: $('#asn-box').val() || (baseItem && baseItem.tipe_box) || '',
      pendidikan: $('#asn-pendidikan').val() || (baseItem && baseItem.pendidikan) || '',
      status_pegawai: $('#asn-status-pegawai').val() || (baseItem && baseItem.status_pegawai) || '',
      tgl_sk_cpns: $('#asn-tgl-cpns').val() || (baseItem && baseItem.tgl_sk_cpns) || '',
      tgl_sk_pns: $('#asn-tgl-pns').val() || (baseItem && baseItem.tgl_sk_pns) || ''
    });
    if (AsnModalPhotoController.state.mode === 'upload' && AsnModalPhotoController.state.staged) {
      item._stagedPhotoDataUrl = AsnModalPhotoController.state.staged.dataUrl;
    } else if (AsnModalPhotoController.state.mode === 'delete') {
      item._skipPhoto = true;
    }
    generateAsnResumePdf(item);
  });

        // --- EVENT LISTENER ALERT ENGINE (FASE 1) ---
  $('#btn-nav-alerts, #btn-open-alert-modal').on('click', function () {
    openAlertDetailsModal();
  });

  $('#alert-filter-type, #alert-filter-urgency, #alert-filter-opd').on('change', function () {
    renderAlertModalTable();
  });

  $('#btn-export-alerts-excel').on('click', function () {
    exportAlertsToExcel();
  });

  $('#btn-send-alert-email').on('click', function () {
    sendAlertEmailFromClient();
  });

  $('#tbody-alert-details').on('click', '.btn-alert-edit-asn', function () {
    const id = $(this).data('id');
    $('#modalAlertDetails').modal('hide');
    const item = AppState.asnList.find(r => r.id_record === id);
    if (!item) return;

    $('#modalAsnTitle').html('<i class="bi bi-pencil-square text-warning me-2"></i>Perbarui SK &amp; Kontrak Pegawai');
    $('#asn-id').val(item.id_record);
    $('#asn-nip').val(item.nip).prop('readonly', false);
    updateNipFeedback(item.nip);
    $('#asn-nama').val(item.nama);
    $('#asn-jabatan').val(item.jabatan);
    $('#asn-tgl-cpns').val(item.tgl_sk_cpns || '');
    $('#asn-tgl-pns').val(item.tgl_sk_pns || '');

    populateFormDropdowns(item);
    setTimeout(function() {
      new bootstrap.Modal(document.getElementById('modalAsn')).show();
    }, 350);
  });

  // 1. Panggil Logo Instansi & status layanan segera saat halaman dibuka
  loadBrandLogo();
  refreshPublicServiceStatusForLogin();

  // 2. Toggle lihat sandi login
  $('#toggle-pwd').on('click', function () {
    const input = $('#login-password');
    const isPwd = input.attr('type') === 'password';
    input.attr('type', isPwd ? 'text' : 'password');
    $(this).attr('aria-pressed', isPwd ? 'true' : 'false');
    $(this).find('i').toggleClass('bi-eye bi-eye-slash');
  });

  // 3. Validasi ketikan NIP hanya angka 18 digit + feedback real-time BKN
  $('#asn-nip').on('input', function () {
    this.value = this.value.replace(/\D/g, '').slice(0, 18);
    updateNipFeedback(this.value);
  });

  // 4. Pulihkan sesi bila masih aktif
  const savedToken = SafeStore.get('ASN_TOKEN');
  if (savedToken) {
    AppState.token = savedToken;
    loadAllApplicationData(true);
  }

  if (typeof window !== 'undefined' && window.GasNetworkMonitor && !window.GasNetworkMonitor.isOnline()) {
    if (typeof window.renderSpaNetworkBanner === 'function') window.renderSpaNetworkBanner(false);
  }

  // 5. Login Submit (Mendukung Login 1 Langkah & Verifikasi 2 Langkah TOTP Admin)
  const loginMfaState = {
    active: false,
    challengeToken: '',
    username: '',
    isRecoveryMode: false,
    transientPassword: ''
  };

  function showLoginMfaInlineError(msg) {
    if (!msg) {
      $('#login-mfa-alert').addClass('d-none');
      $('#login-mfa-alert-text').text('');
      return;
    }
    $('#login-mfa-alert-text').text(msg);
    $('#login-mfa-alert').removeClass('d-none');
  }

  function applyLoginMfaInputMode(useRecovery, autoFocus) {
    loginMfaState.isRecoveryMode = Boolean(useRecovery);
    showLoginMfaInlineError('');
    if (loginMfaState.isRecoveryMode) {
      $('#login-mfa-heading').text('Masukkan Kode Cadangan 2FA');
      $('#login-mfa-subtitle').html(
        'Masukkan salah satu kode cadangan 8 karakter untuk akun <strong class="font-monospace">' +
          esc('@' + (loginMfaState.username || 'admin')) +
          '</strong>.'
      );
      $('#mfa-input-totp-wrap').addClass('d-none');
      $('#mfa-input-recovery-wrap').removeClass('d-none');
      $('#btn-toggle-mfa-mode-label').text('Gunakan Kode Aplikasi Autentikator');
      if (autoFocus) {
        setTimeout(function () { $('#login-mfa-recovery').trigger('focus'); }, 60);
      }
    } else {
      $('#login-mfa-heading').text('Masukkan Kode Autentikator');
      $('#login-mfa-subtitle').html(
        'Buka aplikasi autentikator untuk akun <strong class="font-monospace">' +
          esc('@' + (loginMfaState.username || 'admin')) +
          '</strong> lalu masukkan kode 6 digit.'
      );
      $('#mfa-input-recovery-wrap').addClass('d-none');
      $('#mfa-input-totp-wrap').removeClass('d-none');
      $('#btn-toggle-mfa-mode-label').text('Gunakan Kode Cadangan');
      if (autoFocus) {
        setTimeout(function () { $('#login-mfa-totp').trigger('focus'); }, 60);
      }
    }
  }

  function resetLoginMfaState(focusSelector) {
    loginMfaState.active = false;
    loginMfaState.challengeToken = '';
    loginMfaState.username = '';
    loginMfaState.isRecoveryMode = false;
    loginMfaState.transientPassword = '';
    $('#login-mfa-totp').val('');
    $('#login-mfa-recovery').val('');
    $('#login-mfa-slow-hint').addClass('d-none');
    showLoginMfaInlineError('');
    $('#login-mfa-panel').addClass('d-none');
    $('#login-step1-header, #login-form, #login-public-shortcut').removeClass('d-none');
    if (focusSelector) {
      setTimeout(function () { $(focusSelector).trigger('focus'); }, 60);
    }
  }
  window.resetLoginMfaState = resetLoginMfaState;

  function enterLoginMfaStep(challengeToken, username, transientPwd) {
    loginMfaState.active = true;
    loginMfaState.challengeToken = String(challengeToken || '');
    loginMfaState.username = String(username || '');
    loginMfaState.transientPassword = String(transientPwd || '');
    $('#login-mfa-totp').val('');
    $('#login-mfa-recovery').val('');
    $('#login-step1-header, #login-form, #login-public-shortcut').addClass('d-none');
    $('#login-mfa-panel').removeClass('d-none');
    applyLoginMfaInputMode(false, true);
  }

  function finalizeAuthenticatedLogin(res, prefillPassword) {
    AppState.token = res.token;
    AppState.user = res.user;
    SafeStore.set('ASN_TOKEN', res.token);
    $('#login-password').val('');

    if (res.enforcedPasswordReset) {
      if (typeof window.openEnforcedPasswordModal === 'function') {
        window.openEnforcedPasswordModal(prefillPassword || '');
      }
      return;
    }

    loadAllApplicationData(false);

    if (res.usedRecoveryCode) {
      setTimeout(function () {
        Swal.fire({
          icon: 'info',
          title: 'Masuk dengan Kode Cadangan',
          text:
            'Kode cadangan tersebut telah dihapus otomatis. Sisa kode cadangan Anda saat ini: ' +
            Number(res.remainingRecoveryCodes || 0) +
            ' kode. Anda dapat membuat ulang kode cadangan melalui menu 2FA.',
          confirmButtonColor: getSwalTone('primary')
        });
      }, 900);
      return;
    }

    if (res.mustChangePassword) {
      setTimeout(() => {
        Swal.fire({
          icon: 'warning',
          title: 'Ganti Kata Sandi Bawaan',
          html: 'Akun Anda terdeteksi masih menggunakan <b>kata sandi bawaan</b> (<code>admin123</code> / <code>user123</code>).<br>Demi keamanan data ASN, silakan ubah kata sandi Anda sekarang.',
          confirmButtonText: '<i class="bi bi-key-fill me-1"></i> Buka Menu Ganti Sandi',
          confirmButtonColor: getSwalTone('primary'),
          allowOutsideClick: false
        }).then(() => {
          $('#btn-change-pwd').trigger('click');
        });
      }, 1200);
    }
  }

  $('#login-form').on('submit', function (e) {
    e.preventDefault();
    const username = $('#login-username').val().trim();
    const password = $('#login-password').val();

    const btn = $('#btn-login');
    btn.prop('disabled', true).html('<span class="spinner-border spinner-border-sm me-2"></span>Memverifikasi...');
    $('#login-slow-hint').addClass('d-none');

    google.script.run
      .withSuccessHandler(function (res) {
        $('#login-slow-hint').addClass('d-none');
        btn.prop('disabled', false).html('<i class="bi bi-box-arrow-in-right me-1" aria-hidden="true"></i> Masuk ke Sistem');
        if (!res.success) {
          if (res.code === 'SERVICE_DISABLED') {
            $('#login-password').val('');
            showOperatorMaintenanceScreen(
              res.serviceStatus || {
                operatorServiceEnabled: false,
                operatorMessage: res.message,
                estimatedRecovery: res.estimatedRecovery || ''
              },
              res.message
            );
            return;
          }
          Swal.fire({ icon: 'error', title: 'Gagal Masuk', text: res.message, confirmButtonColor: getSwalTone('primary') });
          return;
        }

        if (res.requireMfa && res.mfaChallengeToken) {
          $('#login-password').val('');
          enterLoginMfaStep(res.mfaChallengeToken, res.username || username, password);
          return;
        }

        finalizeAuthenticatedLogin(res, password);
      })
      .withFailureHandler(function (err) {
        $('#login-slow-hint').addClass('d-none');
        btn.prop('disabled', false).html('<i class="bi bi-box-arrow-in-right me-1" aria-hidden="true"></i> Masuk ke Sistem');
        if (err && err.isNetworkError) {
          Swal.fire({
            icon: 'warning',
            title: err.code === 'NETWORK_OFFLINE' ? 'Koneksi Internet Terputus' : 'Gangguan Koneksi ke Server',
            text: err.message || 'Gagal menghubungi server BKPSDM. Isian username dan sandi Anda tetap dipertahankan.',
            showCancelButton: typeof err.retryAction === 'function',
            confirmButtonColor: getSwalTone('primary'),
            confirmButtonText: typeof err.retryAction === 'function' ? '<i class="bi bi-arrow-clockwise me-1"></i> Coba Lagi' : 'Tutup',
            cancelButtonText: 'Tutup'
          }).then(function (r) {
            if (r.isConfirmed && typeof err.retryAction === 'function') {
              btn.prop('disabled', true).html('<span class="spinner-border spinner-border-sm me-2"></span>Mencoba Ulang...');
              err.retryAction();
            }
          });
          return;
        }
        Swal.fire('Kesalahan Sistem', err.message, 'error');
      })
      .loginUser(username, password);
  });

  $('#login-mfa-totp').on('input', function () {
    const clean = TotpUiHelper.normalizeOtpInput($(this).val(), false);
    if ($(this).val() !== clean) $(this).val(clean);
    showLoginMfaInlineError('');
  });

  $('#login-mfa-recovery').on('input', function () {
    const formatted = TotpUiHelper.formatRecoveryInputDisplay($(this).val());
    if ($(this).val() !== formatted) $(this).val(formatted);
    showLoginMfaInlineError('');
  });

  $('#btn-toggle-mfa-mode').on('click', function () {
    applyLoginMfaInputMode(!loginMfaState.isRecoveryMode, true);
  });

  $('#btn-back-to-login').on('click', function () {
    resetLoginMfaState('#login-password');
  });

  $('#login-mfa-form').on('submit', function (e) {
    e.preventDefault();
    if (!loginMfaState.active || !loginMfaState.challengeToken) {
      resetLoginMfaState('#login-password');
      return;
    }

    const isRec = Boolean(loginMfaState.isRecoveryMode);
    const rawVal = isRec ? $('#login-mfa-recovery').val() : $('#login-mfa-totp').val();
    const cleanCode = TotpUiHelper.normalizeOtpInput(rawVal, isRec);

    if (!isRec && cleanCode.length !== 6) {
      showLoginMfaInlineError('Masukkan tepat 6 digit angka dari aplikasi autentikator Anda.');
      $('#login-mfa-totp').trigger('focus');
      return;
    }
    if (isRec && cleanCode.length !== 8) {
      showLoginMfaInlineError('Masukkan kode cadangan 8 karakter (format XXXX-XXXX).');
      $('#login-mfa-recovery').trigger('focus');
      return;
    }

    showLoginMfaInlineError('');
    const btn = $('#btn-verify-mfa');
    btn.prop('disabled', true).html('<span class="spinner-border spinner-border-sm me-2"></span>Memverifikasi Kode...');
    $('#login-mfa-slow-hint').addClass('d-none');

    google.script.run
      .withSuccessHandler(function (res) {
        $('#login-mfa-slow-hint').addClass('d-none');
        btn.prop('disabled', false).html('<i class="bi bi-shield-check me-1" aria-hidden="true"></i> Verifikasi &amp; Masuk');

        if (!res || !res.success) {
          const errCode = (res && res.code) || '';
          const msg = (res && res.message) || 'Verifikasi kode 2FA gagal.';
          if (
            errCode === 'MFA_CHALLENGE_EXHAUSTED' ||
            errCode === 'MFA_CHALLENGE_EXPIRED' ||
            errCode === 'MFA_ACCOUNT_INACTIVE' ||
            errCode === 'MFA_NOT_CONFIGURED'
          ) {
            resetLoginMfaState('#login-password');
            Swal.fire({
              icon: 'warning',
              title: 'Verifikasi 2FA Dihentikan',
              text: msg,
              confirmButtonColor: getSwalTone('primary')
            });
            return;
          }
          showLoginMfaInlineError(msg);
          if (isRec) $('#login-mfa-recovery').trigger('focus').trigger('select');
          else $('#login-mfa-totp').trigger('focus').trigger('select');
          return;
        }

        const pwdSnapshot = loginMfaState.transientPassword;
        resetLoginMfaState('');
        finalizeAuthenticatedLogin(res, pwdSnapshot);
      })
      .withFailureHandler(function (err) {
        $('#login-mfa-slow-hint').addClass('d-none');
        btn.prop('disabled', false).html('<i class="bi bi-shield-check me-1" aria-hidden="true"></i> Verifikasi &amp; Masuk');
        if (err && err.isNetworkError) {
          Swal.fire({
            icon: 'warning',
            title: err.code === 'NETWORK_OFFLINE' ? 'Koneksi Internet Terputus' : 'Gangguan Koneksi ke Server',
            text: err.message || 'Gagal menghubungi server BKPSDM. Kode verifikasi Anda tetap aman di layar.',
            showCancelButton: typeof err.retryAction === 'function',
            confirmButtonColor: getSwalTone('primary'),
            confirmButtonText: typeof err.retryAction === 'function' ? '<i class="bi bi-arrow-clockwise me-1"></i> Coba Lagi' : 'Tutup',
            cancelButtonText: 'Tutup'
          }).then(function (r) {
            if (r.isConfirmed && typeof err.retryAction === 'function') {
              btn.prop('disabled', true).html('<span class="spinner-border spinner-border-sm me-2"></span>Mencoba Ulang...');
              err.retryAction();
            }
          });
          return;
        }
        showLoginMfaInlineError((err && err.message) || 'Terjadi kesalahan saat memverifikasi kode 2FA.');
      })
      .verifyAdminTotpLogin({
        mfaChallengeToken: loginMfaState.challengeToken,
        code: isRec ? TotpUiHelper.formatRecoveryInputDisplay(cleanCode) : cleanCode,
        isRecoveryCode: isRec
      });
  });

  // 6. Navigasi SPA & Sidebar Kiri Collapsible (Desktop + Mobile Drawer)
  function resizeActiveVisuals() {
    setTimeout(() => {
      if (AppState.dtInstance) {
        try { AppState.dtInstance.columns.adjust(); } catch (e) { }
      }
    }, 240);
  }

  function closeMobileSidebar(restoreFocus) {
    if ($('body').hasClass('sidebar-mobile-open')) {
      $('body').removeClass('sidebar-mobile-open');
      $('#btn-mobile-menu').attr('aria-expanded', 'false');
      if (restoreFocus) {
        $('#btn-mobile-menu').trigger('focus');
      }
    }
  }

  // Pulihkan preferensi lebar sidebar desktop
  if (SafeStore.get('ASN_SIDEBAR_COLLAPSED') === '1') {
    $('body').addClass('sidebar-collapsed');
    $('#btn-toggle-sidebar').attr('aria-expanded', 'false');
  }

  $('#btn-toggle-sidebar').on('click', function () {
    const willCollapse = !$('body').hasClass('sidebar-collapsed');
    $('body').toggleClass('sidebar-collapsed', willCollapse);
    $(this).attr('aria-expanded', willCollapse ? 'false' : 'true');
    SafeStore.set('ASN_SIDEBAR_COLLAPSED', willCollapse ? '1' : '0');
    resizeActiveVisuals();
  });

  $('#btn-mobile-menu').on('click', function () {
    $('body').addClass('sidebar-mobile-open');
    $(this).attr('aria-expanded', 'true');
    setTimeout(() => { $('#btn-close-sidebar').trigger('focus'); }, 50);
  });

  $('#btn-close-sidebar, #sidebar-backdrop').on('click', function () {
    closeMobileSidebar(true);
  });

  $(document).on('keydown', function (e) {
    if (e.key === 'Escape' && $('body').hasClass('sidebar-mobile-open')) {
      closeMobileSidebar(true);
    }
  });

  $('[data-view-brand="view-dashboard"]').on('click', function (e) {
    e.preventDefault();
    $('.nav-link[data-view="view-dashboard"]').trigger('click');
  });

  $('.nav-link[data-view]').on('click', function (e) {
    e.preventDefault();
    const target = $(this).data('view');
    const pageTitle = $(this).data('title') || $(this).find('.nav-label').text().trim() || 'Bank Data ASN';
    const pageSubtitle = $(this).data('subtitle') || 'Sistem Informasi Bank Data ASN Pemerintah Kabupaten Lebong';

    $('.nav-link[data-view]').removeClass('active').removeAttr('aria-current');
    $(this).addClass('active').attr('aria-current', 'page');
    $('.app-view').addClass('d-none');
    $('#' + target).removeClass('d-none');

    $('#topbar-view-title').text(pageTitle);
    $('#topbar-view-subtitle').text(pageSubtitle);

    if (window.innerWidth < 992) {
      closeMobileSidebar(false);
    }

    if (target === 'view-dashboard') {
      resizeActiveVisuals();
    }
    if (target === 'view-asn' && AppState.dtInstance) {
      AppState.dtInstance.columns.adjust();
    }
    if (target === 'view-logs') {
      loadActivityLogs();
      checkAutoBackupStatus();
      if (typeof loadLogArchiveStatus === 'function') loadLogArchiveStatus();
    }
  });

  // 6B. Toggle Mode Tema Gelap / Terang di Top Bar
  applyTheme(ThemeStore.get(), true);
  $('#btn-toggle-theme, #btn-maint-toggle-theme').on('click', function () {
    const current = document.documentElement.getAttribute('data-bs-theme') === 'dark' ? 'dark' : 'light';
    applyTheme(current === 'dark' ? 'light' : 'dark', false);
  });

  // 6C. Kontrol Status Layanan & Mode Pemeliharaan (Admin & Layar Pemberitahuan Operator)
  function openAdminServiceControlCard() {
    $('.nav-link[data-view="view-users"]').trigger('click');
    setTimeout(function () {
      const card = document.getElementById('card-service-status-control');
      if (card && typeof card.scrollIntoView === 'function') {
        card.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
      $('#switch-service-operator').trigger('focus');
    }, 80);
  }

  $('#btn-banner-manage-service, #btn-dash-open-service-control').on('click', openAdminServiceControlCard);

  $('#switch-service-operator').on('change', function () {
    updateServiceSwitchBadge('#badge-state-operator', $(this).is(':checked'));
  });

  $('#switch-service-public').on('change', function () {
    updateServiceSwitchBadge('#badge-state-public', $(this).is(':checked'));
  });

  $('#input-service-custom-msg').on('input', function () {
    const val = String($(this).val() || '');
    $('#service-msg-counter').text(val.length + '/400');
  });

  $('#btn-clear-service-notice').on('click', function () {
    $('#input-service-custom-msg').val('');
    $('#input-service-recovery').val('');
    $('#service-msg-counter').text('0/400');
  });

  function submitAdminServiceStatusUpdate(payload, confirmHtml) {
    const executeSave = function () {
      const saveBtn = $('#btn-save-service-status');
      const restoreBtn = $('#btn-restore-all-services');
      saveBtn.prop('disabled', true);
      restoreBtn.prop('disabled', true);
      showLoading('Menyimpan pengaturan status layanan...');

      google.script.run
        .withSuccessHandler(function (res) {
          hideLoading();
          saveBtn.prop('disabled', false);
          restoreBtn.prop('disabled', false);
          if (!res || !res.success) {
            Swal.fire('Gagal Menyimpan', (res && res.message) || 'Tidak dapat memperbarui status layanan.', 'error');
            return;
          }
          renderAdminServiceStatusUI(res.serviceStatus);
          applyLoginScreenServiceNotice(res.serviceStatus);
          Swal.fire({
            icon: 'success',
            title: 'Status Layanan Diperbarui',
            text: res.message || 'Pengaturan status layanan berhasil disimpan.',
            timer: 1900,
            showConfirmButton: false
          });
        })
        .withFailureHandler(function (err) {
          hideLoading();
          saveBtn.prop('disabled', false);
          restoreBtn.prop('disabled', false);
          handleServerError(err);
        })
        .updateServiceStatus(AppState.token, payload);
    };

    if (!confirmHtml) {
      executeSave();
      return;
    }

    Swal.fire({
      title: 'Aktifkan Mode Pemeliharaan?',
      html: confirmHtml,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: getSwalTone('primary'),
      cancelButtonColor: getSwalTone('cancel'),
      confirmButtonText: 'Ya, Terapkan',
      cancelButtonText: 'Batal'
    }).then(function (result) {
      if (result.isConfirmed) {
        executeSave();
      }
    });
  }

  $('#btn-save-service-status').on('click', function () {
    const opEnabled = $('#switch-service-operator').is(':checked');
    const pubEnabled = $('#switch-service-public').is(':checked');
    const customMessage = String($('#input-service-custom-msg').val() || '').trim();
    const estimatedRecovery = String($('#input-service-recovery').val() || '').trim();
    const payload = {
      operatorServiceEnabled: opEnabled,
      publicLookupEnabled: pubEnabled,
      customMessage: customMessage,
      estimatedRecovery: estimatedRecovery
    };

    const disabledTargets = [];
    if (!opEnabled) disabledTargets.push('<b>Layanan Operator OPD &amp; Viewer</b> (sesi aktif akan dihentikan)');
    if (!pubEnabled) disabledTargets.push('<b>Halaman Publik Cek Data ASN (cek-asn.html)</b>');

    if (disabledTargets.length > 0) {
      const html =
        '<div class="text-start small">' +
        '<p class="mb-2">Layanan berikut akan dinonaktifkan sementara:</p>' +
        '<ul class="mb-2 ps-3"><li>' + disabledTargets.join('</li><li>') + '</li></ul>' +
        '<p class="mb-0 text-muted">Akun <b>Administrator BKPSDM</b> tetap dapat masuk dan mengakses seluruh fitur secara normal.</p>' +
        '</div>';
      submitAdminServiceStatusUpdate(payload, html);
    } else {
      submitAdminServiceStatusUpdate(payload, '');
    }
  });

  $('#btn-restore-all-services').on('click', function () {
    const payload = {
      operatorServiceEnabled: true,
      publicLookupEnabled: true,
      customMessage: String($('#input-service-custom-msg').val() || '').trim(),
      estimatedRecovery: ''
    };
    submitAdminServiceStatusUpdate(payload, '');
  });

  $('#btn-maint-admin-login').on('click', function () {
    switchToLoginScreen();
    setTimeout(function () {
      $('#login-username').trigger('focus');
    }, 60);
  });

  $('#btn-maint-check-status').on('click', function () {
    const btn = $(this);
    const lbl = $('#btn-maint-check-label');
    btn.prop('disabled', true);
    lbl.text('Memeriksa...');

    google.script.run
      .withSuccessHandler(function (res) {
        btn.prop('disabled', false);
        if (res && res.operatorServiceEnabled !== false) {
          lbl.text('Periksa Status Layanan');
          switchToLoginScreen();
          Swal.fire({
            icon: 'success',
            title: 'Layanan Telah Aktif',
            text: 'Pemeliharaan telah selesai. Silakan masuk kembali menggunakan akun Anda.',
            timer: 2200,
            showConfirmButton: false
          });
          return;
        }
        showOperatorMaintenanceScreen(res, res && res.operatorMessage);
        lbl.text('Masih Dalam Pemeliharaan');
        setTimeout(function () {
          lbl.text('Periksa Status Layanan');
        }, 1800);
      })
      .withFailureHandler(function () {
        btn.prop('disabled', false);
        lbl.text('Periksa Status Layanan');
      })
      .getServiceStatus();
  });

  // 7. Refresh & Logout
  $('#btn-refresh').on('click', () => loadAllApplicationData(false));

  $('#btn-logout').on('click', function () {
    Swal.fire({
      title: 'Keluar dari Sistem?',
      text: 'Sesi Anda saat ini akan diakhiri.',
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: getSwalTone('danger'),
      customClass: { confirmButton: 'swal-tone-danger' },
      cancelButtonText: 'Batal',
      confirmButtonText: 'Ya, Keluar'
    }).then((result) => {
      if (result.isConfirmed) {
        showLoading('Mengakhiri sesi...');
        const tokenToClear = AppState.token;
        const keepLogo = SafeStore.get('ASN_LOGO_B64');
        const keepSidebar = SafeStore.get('ASN_SIDEBAR_COLLAPSED');
        const keepTheme = ThemeStore.get();
        if (typeof AsnPhotoManager !== 'undefined') AsnPhotoManager.clearAll();
        SafeStore.clear();
        if (keepLogo) SafeStore.set('ASN_LOGO_B64', keepLogo);
        if (keepSidebar) SafeStore.set('ASN_SIDEBAR_COLLAPSED', keepSidebar);
        if (keepTheme) ThemeStore.set(keepTheme);

        AppState.token = null;
        AppState.user = null;
        google.script.run
          .withSuccessHandler(switchToLoginScreen)
          .withFailureHandler(switchToLoginScreen)
          .logoutUser(tokenToClear);
      }
    });
  });

  // 8. Ekspor Excel, Cetak PDF, serta Impor Massal Excel/CSV
  $('#btn-export-excel').on('click', exportFilteredToExcel);

  // Event Listener Fase 5: E-Arsip Digital Google Drive
  $('#tbody-asn').on('click', '.btn-earsip-row', function() {
    const id = $(this).data('id');
    const nip = $(this).data('nip');
    const asnItem = (AppState.asnList || []).find(x => String(x.id_record) === String(id) || String(x.nip) === String(nip));
    if (asnItem) {
      openEArsipModal(asnItem);
    } else {
      Swal.fire('Data Tidak Ditemukan', 'Record ASN tidak ditemukan di memori.', 'error');
    }
  });

  $('#btn-modal-open-earsip').on('click', function() {
    const nip = $('#asn-nip').val();
    const asnItem = (AppState.asnList || []).find(x => String(x.nip) === String(nip));
    if (asnItem) {
      $('#modalAsn').modal('hide');
      openEArsipModal(asnItem);
    } else {
      Swal.fire('Data Belum Disimpan', 'Simpan data ASN terlebih dahulu sebelum mengelola E-Arsip.', 'info');
    }
  });

  $('#btn-refresh-earsip').on('click', function() {
    if (currentEArsipAsn && currentEArsipAsn.nip) {
      loadAsnArchiveFiles(currentEArsipAsn.nip);
    }
  });

  $('#form-upload-earsip').on('submit', handleEArsipUpload);

  $('#tbody-earsip-files').on('click', '.btn-delete-earsip', function() {
    const idArsip = $(this).data('id');
    const fileName = $(this).data('name');

    Swal.fire({
      title: 'Hapus Berkas Digital?',
      html: 'Anda yakin ingin menghapus berkas <b>' + esc(fileName) + '</b> dari Google Drive?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: getSwalTone('danger'),
      cancelButtonColor: getSwalTone('cancel'),
      customClass: { confirmButton: 'swal-tone-danger' },
      confirmButtonText: 'Ya, Hapus',
      cancelButtonText: 'Batal'
    }).then(result => {
      if (result.isConfirmed) {
        Swal.fire({
          title: 'Menghapus Berkas...',
          allowOutsideClick: false,
          didOpen: () => { Swal.showLoading(); }
        });

        google.script.run
          .withSuccessHandler(function(res) {
            if (res && res.success) {
              Swal.fire({
                icon: 'success',
                title: 'Terhapus',
                text: res.message,
                timer: 1800,
                showConfirmButton: false
              });
              if (currentEArsipAsn) loadAsnArchiveFiles(currentEArsipAsn.nip);
            } else {
              Swal.fire('Gagal', (res ? res.message : 'Gagal menghapus berkas.'), 'error');
            }
          })
          .withFailureHandler(function(err) {
            Swal.fire('Error', esc(err.message || err), 'error');
          })
          .deleteAsnDocument(AppState.token, idArsip);
      }
    });
  });


  // Event Listener Fase 4: Format SIASN BKN Export
  $('#btn-export-siasn-xlsx').on('click', function() {
    exportSiasnNominative('xlsx');
  });

  $('#btn-export-siasn-csv').on('click', function() {
    exportSiasnNominative('csv');
  });

  $('#btn-quick-export-siasn-xlsx').on('click', function() {
    $('#modalSiasnGuide').modal('hide');
    exportSiasnNominative('xlsx');
  });

  $('#btn-preview-siasn-format').on('click', function() {
    $('#modalSiasnGuide').modal('show');
  });

  $('#btn-export-pdf').on('click', exportFilteredToPdf);
  $('#btn-open-import').on('click', openImportAsnModal);
  $('#btn-download-template').on('click', downloadAsnImportTemplate);
  $('#import-file-input').on('change', handleImportFileSelect);
  $('#btn-process-import').on('click', executeBulkAsnImport);

  // 9. Filter Tabel ASN, Active Filter Chips & Dashboard Slicer
  function setAdvancedFilterExpanded(isExpanded) {
    const panel = $('#asn-advanced-filters');
    const btn = $('#btn-toggle-adv-filter');
    panel.toggleClass('d-none', !isExpanded);
    btn.attr('aria-expanded', isExpanded ? 'true' : 'false');
  }

  function renderActiveFilterChips() {
    const filterDefs = [
      { id: '#filter-opd', label: 'OPD', advanced: false },
      { id: '#filter-status', label: 'Status', advanced: false },
      { id: '#filter-golongan', label: 'Golongan', advanced: false },
      { id: '#filter-box', label: 'Box Talenta', advanced: false },
      { id: '#filter-verifikasi', label: 'Verifikasi', advanced: false },
      { id: '#filter-eselon', label: 'Eselon', advanced: true },
      { id: '#filter-pendidikan', label: 'Pendidikan', advanced: true },
      { id: '#filter-gender', label: 'Gender', advanced: true },
      { id: '#filter-mkg', label: 'MKG', advanced: true }
    ];

    const activeChips = [];
    let advCount = 0;

    filterDefs.forEach(def => {
      if (def.id === '#filter-box' && typeof NineBoxUiHelper !== 'undefined' && !NineBoxUiHelper.canRoleAccessNineBox()) {
        return;
      }
      const el = document.querySelector(def.id);
      if (!el) return;
      const val = el.value;
      if (!val) return;
      if (def.advanced) advCount++;
      const selectedOpt = el.options[el.selectedIndex];
      const textVal = selectedOpt ? selectedOpt.textContent.trim() : val;
      activeChips.push({ selector: def.id, label: def.label, display: textVal });
    });

    const advBadge = $('#adv-filter-count');
    if (advCount > 0) {
      advBadge.text(advCount).removeClass('d-none');
    } else {
      advBadge.text('0').addClass('d-none');
    }

    const bar = $('#asn-active-filter-chips');
    if (activeChips.length === 0) {
      bar.empty().addClass('d-none');
      return;
    }

    let chipsHtml = '<span class="small fw-semibold me-1" style="color: var(--ink-secondary);">Filter aktif:</span>';
    activeChips.forEach(chip => {
      chipsHtml += '<span class="filter-chip">'
        + '<span>' + esc(chip.label) + ': ' + esc(chip.display) + '</span>'
        + '<button type="button" class="filter-chip-remove" data-clear-filter="' + esc(chip.selector) + '" aria-label="Hapus filter ' + esc(chip.label) + '">'
        + '<i class="bi bi-x" aria-hidden="true"></i>'
        + '</button>'
        + '</span>';
    });
    if (activeChips.length >= 2) {
      chipsHtml += '<button type="button" class="btn btn-link btn-sm p-0 ms-1 text-decoration-none fw-semibold" id="btn-clear-all-chips" style="font-size: 0.76rem;">Hapus semua</button>';
    }
    bar.html(chipsHtml).removeClass('d-none');
  }
  window.renderActiveFilterChips = renderActiveFilterChips;

  $('#btn-toggle-adv-filter').on('click', function () {
    const isClosed = $('#asn-advanced-filters').hasClass('d-none');
    setAdvancedFilterExpanded(isClosed);
  });

  $('#asn-active-filter-chips').on('click', '.filter-chip-remove', function () {
    const selector = $(this).attr('data-clear-filter');
    if (selector) {
      $(selector).val('').trigger('change');
    }
  });

  $('#asn-active-filter-chips').on('click', '#btn-clear-all-chips', function () {
    $('#btn-reset-filter').trigger('click');
  });

  $('#filter-opd, #filter-golongan, #filter-eselon, #filter-box, #filter-verifikasi, #filter-pendidikan, #filter-status').on('change', function () {
    renderActiveFilterChips();
    if (AppState.dtInstance) AppState.dtInstance.draw();
  });

  $('#asn-status-pegawai').on('change', function () {
    updateFormSkLabels($(this).val());
  });

  $('#dash-filter-opd').on('change', function () {
    renderDashboard();
  });

  $('#btn-toggle-opd-mode').on('click', function () {
    const current = $(this).attr('data-mode') === 'all' ? 'all' : 'top';
    const next = current === 'top' ? 'all' : 'top';
    $(this).attr('data-mode', next).text(next === 'all' ? 'Top 8 OPD' : 'Lihat Semua');
    renderDashboard();
  });

  $('#btn-toggle-gol-mode').on('click', function () {
    const current = $(this).attr('data-mode') === 'detail' ? 'detail' : 'group';
    const next = current === 'group' ? 'detail' : 'group';
    $(this).attr('data-mode', next).text(next === 'detail' ? 'Per Rumpun' : 'Detail Golongan');
    renderDashboard();
  });

  $('#filter-gender, #filter-mkg').on('change', function () {
    renderActiveFilterChips();
    if (AppState.dtInstance) AppState.dtInstance.draw();
  });

  $('#btn-reset-filter').on('click', function () {
    $('#filter-opd, #filter-golongan, #filter-eselon, #filter-box, #filter-verifikasi, #filter-pendidikan, #filter-status, #filter-gender, #filter-mkg').val('');
    renderActiveFilterChips();
    if (AppState.dtInstance) AppState.dtInstance.search('').draw();
  });

  // 9B. Interaksi Bento KPI Dashboard & Shortcut Pencarian Topbar (Ctrl+K / /)
  function focusDashboardQuickSearch() {
    if ($('#app-section').hasClass('d-none')) return;
    if ($('#view-dashboard').hasClass('d-none')) {
      $('.nav-link[data-view="view-dashboard"]').trigger('click');
    }
    setTimeout(() => {
      const inp = document.getElementById('dash-search-nip');
      if (inp) {
        inp.focus();
        inp.select();
      }
    }, 40);
  }

  $('#btn-topbar-search').on('click', focusDashboardQuickSearch);

  $(document).on('keydown', function (e) {
    if ($('#app-section').hasClass('d-none')) return;
    const isCtrlK = (e.ctrlKey || e.metaKey) && String(e.key || '').toLowerCase() === 'k';
    if (isCtrlK) {
      e.preventDefault();
      focusDashboardQuickSearch();
      return;
    }
    const tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : '';
    const isEditable = tag === 'input' || tag === 'textarea' || tag === 'select' || (e.target && e.target.isContentEditable);
    if (e.key === '/' && !isEditable && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault();
      focusDashboardQuickSearch();
      return;
    }
    if (e.key === 'Escape' && document.activeElement && document.activeElement.id === 'dash-search-nip') {
      $('#dash-search-results').addClass('d-none');
    }
  });

  function handleDashboardKpiAction(action) {
    const selectedDashOpd = $('#dash-filter-opd').val() || '';
    if (action === 'pensiun') {
      const el = document.getElementById('panel-pensiun-card');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    if (action === 'box') {
      const el = document.getElementById('chart-box');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }

    // Aksi tabel: pindah ke Data ASN dan terapkan filter terkait
    $('#filter-opd, #filter-golongan, #filter-eselon, #filter-box, #filter-pendidikan, #filter-status, #filter-gender, #filter-mkg').val('');
    if (selectedDashOpd) {
      $('#filter-opd').val(selectedDashOpd);
    }

    const selectMatchingOption = (selector, keyword) => {
      const sel = document.querySelector(selector);
      if (!sel) return;
      const opts = Array.from(sel.options).map(o => o.value).filter(Boolean);
      const exact = opts.find(v => v.toUpperCase() === keyword.toUpperCase());
      const partial = exact || opts.find(v => v.toUpperCase().includes(keyword.toUpperCase()));
      if (partial) $(selector).val(partial);
    };

    if (action === 'pns') {
      selectMatchingOption('#filter-status', 'PNS');
    } else if (action === 'pppk') {
      selectMatchingOption('#filter-status', 'PPPK');
    } else if (action === 'struktural') {
      $('#filter-eselon').val('__STRUKTURAL__');
      setAdvancedFilterExpanded(true);
    }

    $('.nav-link[data-view="view-asn"]').trigger('click');
    renderActiveFilterChips();
    if (AppState.dtInstance) {
      AppState.dtInstance.search('').draw();
    }
  }

  $('#view-dashboard').on('click', '[data-kpi-action]', function () {
    handleDashboardKpiAction($(this).attr('data-kpi-action'));
  });

  $('#view-dashboard').on('keydown', '[data-kpi-action]', function (e) {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      handleDashboardKpiAction($(this).attr('data-kpi-action'));
    }
  });

  // Update Realtime MKG, KP, BUP & 9-Box di modal ASN saat parameter berubah
  $(
    '#asn-nip, #asn-jabatan, #asn-golongan, #asn-eselon, #asn-pendidikan, #asn-tgl-cpns, #asn-tgl-pns, #asn-status-pegawai, ' +
    '#asn-tmt-pangkat, #asn-tmt-jabatan, #asn-tmt-kgb, #asn-mkg-tahun, #asn-mkg-bulan, #asn-tahun-tunda-kgb, ' +
    '#asn-jenjang-jf, #asn-ak-kumulatif, #asn-predikat-kinerja, #asn-kinerja-2thn, #asn-tingkat-potensial, #asn-status-disiplin, #asn-gaji-pokok'
  ).on('input change', function () {
    updateRealtimeMkgDisplay();
  });

  // 10. CRUD Data ASN (Admin)
  $('#btn-add-asn').on('click', function () {
    $('#form-asn')[0].reset();
    $('#asn-id').val('');
    $('#asn-nip').prop('readonly', false);
    $('#modalAsnTitle').text('Tambah Data ASN Baru');
    updateNipFeedback('');
    populateFormDropdowns();
    new bootstrap.Modal(document.getElementById('modalAsn')).show();
  });

  $('#form-asn').on('submit', function (e) {
    e.preventDefault();

    const nipVal = $('#asn-nip').val().trim();
    const nipCheck = validateNipBkn(nipVal);
    if (!nipCheck.valid) {
      Swal.fire({
        icon: 'warning',
        title: 'Format NIP Tidak Valid',
        text: nipCheck.message,
        confirmButtonColor: getSwalTone('primary')
      });
      $('#asn-nip').focus();
      return;
    }

    const customPayload = {};
    $('#asn-custom-fields-container .input-custom-field').each(function () {
      const k = $(this).attr('data-cat-key');
      if (k) customPayload[k] = $(this).val() || '';
    });

    const isAdminSubmit = typeof NineBoxUiHelper !== 'undefined' && NineBoxUiHelper.canRoleEditNineBox();

    // Sertakan parameter teknis regulasi BKN & penilaian 9-Box
    customPayload.tmt_pangkat_terakhir = ($('#asn-tmt-pangkat').val() || '').trim();
    customPayload.tmt_jabatan_terakhir = ($('#asn-tmt-jabatan').val() || '').trim();
    customPayload.tmt_kgb_terakhir = ($('#asn-tmt-kgb').val() || '').trim();
    customPayload.mkg_tahun = ($('#asn-mkg-tahun').val() || '').trim();
    customPayload.mkg_bulan = ($('#asn-mkg-bulan').val() || '').trim();
    customPayload.tahun_tunda_kgb = ($('#asn-tahun-tunda-kgb').val() || '').trim();
    customPayload.jenjang_jf = ($('#asn-jenjang-jf').val() || '').trim();
    customPayload.angka_kredit_kumulatif = ($('#asn-ak-kumulatif').val() || '').trim();
    customPayload.predikat_kinerja = ($('#asn-predikat-kinerja').val() || '').trim();
    customPayload.kinerja_2thn_status = ($('#asn-kinerja-2thn').val() || '').trim();
    if (isAdminSubmit) {
      customPayload.tingkat_potensial = ($('#asn-tingkat-potensial').val() || '').trim();
    }
    customPayload.status_disiplin = ($('#asn-status-disiplin').val() || '').trim();
    customPayload.gaji_pokok_terakhir = ($('#asn-gaji-pokok').val() || '').trim();

    if (
      isAdminSubmit &&
      typeof BknRulesEngine !== 'undefined' &&
      customPayload.predikat_kinerja &&
      customPayload.tingkat_potensial
    ) {
      const nbSync = BknRulesEngine.evaluateNineBox(
        customPayload.predikat_kinerja,
        customPayload.tingkat_potensial,
        $('#asn-box').val()
      );
      if (nbSync.valid) {
        $('#asn-box').val(nbSync.canonicalLabel);
      }
    }

    const payload = {
      id_record: $('#asn-id').val(),
      nip: $('#asn-nip').val().trim(),
      nama: $('#asn-nama').val().trim(),
      jabatan: $('#asn-jabatan').val().trim(),
      opd: $('#asn-opd').val(),
      pangkat_golongan: $('#asn-golongan').val(),
      eselon: $('#asn-eselon').val(),
      tipe_box: isAdminSubmit ? ($('#asn-box').val() || '') : '',
      pendidikan: $('#asn-pendidikan').val() || '',
      status_pegawai: $('#asn-status-pegawai').val() || '',
      tgl_sk_cpns: $('#asn-tgl-cpns').val() || '',
      tgl_sk_pns: $('#asn-tgl-pns').val() || '',
      custom_fields: customPayload
    };

    const btn = $('#btn-save-asn');
    const photoActionMode = AsnModalPhotoController.state.mode;
    const stagedPhoto = AsnModalPhotoController.state.staged;
    const prevPhotoFileId = AsnModalPhotoController.state.existingFileId;
    btn.prop('disabled', true).html('<span class="spinner-border spinner-border-sm me-1"></span>Menyimpan...');

    const finishAsnSaveSuccess = function (msg) {
      btn.prop('disabled', false).html('<i class="bi bi-check2-circle me-1"></i> Simpan Data');
      const modalInst = bootstrap.Modal.getInstance(document.getElementById('modalAsn'));
      if (modalInst) modalInst.hide();
      Swal.fire({ icon: 'success', title: 'Berhasil', text: msg, timer: 1600, showConfirmButton: false });
      loadAllApplicationData(false);
    };

    const finishAsnSaveWithPhotoWarning = function (warnText) {
      btn.prop('disabled', false).html('<i class="bi bi-check2-circle me-1"></i> Simpan Data');
      const modalInst = bootstrap.Modal.getInstance(document.getElementById('modalAsn'));
      if (modalInst) modalInst.hide();
      loadAllApplicationData(false);
      Swal.fire({
        icon: 'warning',
        title: 'Data Tersimpan (Foto Belum Berhasil)',
        text: warnText
      });
    };

    google.script.run
      .withSuccessHandler(function (res) {
        if (!res.success) {
          btn.prop('disabled', false).html('<i class="bi bi-check2-circle me-1"></i> Simpan Data');
          Swal.fire('Validasi Gagal', res.message, 'warning');
          return;
        }

        if (photoActionMode === 'upload' && stagedPhoto) {
          btn.html('<span class="spinner-border spinner-border-sm me-1"></span>Mengunggah foto...');
          google.script.run
            .withSuccessHandler(function (pRes) {
              if (pRes && pRes.success) {
                if (prevPhotoFileId && typeof AsnPhotoManager !== 'undefined') {
                  AsnPhotoManager.removeCached(prevPhotoFileId);
                }
                if (pRes.foto_file_id && pRes.dataUrl && typeof AsnPhotoManager !== 'undefined') {
                  AsnPhotoManager.putCached(pRes.foto_file_id, pRes.dataUrl);
                }
                finishAsnSaveSuccess(res.message + ' Foto profil berhasil disimpan.');
              } else {
                finishAsnSaveWithPhotoWarning((pRes && pRes.message) || 'Data ASN tersimpan, namun foto profil gagal diunggah.');
              }
            })
            .withFailureHandler(function (pErr) {
              finishAsnSaveWithPhotoWarning('Data ASN tersimpan, namun foto profil gagal diunggah: ' + (pErr && pErr.message ? pErr.message : String(pErr)));
            })
            .uploadAsnPhoto(AppState.token, {
              nip: payload.nip,
              fileName: stagedPhoto.fileName,
              fileMime: stagedPhoto.mime,
              fileBase64: stagedPhoto.base64
            });
          return;
        }

        if (photoActionMode === 'delete' && prevPhotoFileId) {
          btn.html('<span class="spinner-border spinner-border-sm me-1"></span>Menghapus foto...');
          google.script.run
            .withSuccessHandler(function (dRes) {
              if (dRes && dRes.success) {
                if (typeof AsnPhotoManager !== 'undefined') {
                  AsnPhotoManager.removeCached(prevPhotoFileId);
                }
                finishAsnSaveSuccess(res.message + ' Foto profil berhasil dihapus.');
              } else {
                finishAsnSaveWithPhotoWarning((dRes && dRes.message) || 'Data ASN tersimpan, namun foto profil gagal dihapus.');
              }
            })
            .withFailureHandler(function (dErr) {
              finishAsnSaveWithPhotoWarning('Data ASN tersimpan, namun foto profil gagal dihapus: ' + (dErr && dErr.message ? dErr.message : String(dErr)));
            })
            .deleteAsnPhoto(AppState.token, payload.nip);
          return;
        }

        finishAsnSaveSuccess(res.message);
      })
      .withFailureHandler(function (err) {
        btn.prop('disabled', false).html('<i class="bi bi-check2-circle me-1"></i> Simpan Data');
        handleServerError(err);
      })
      .saveAsnData(AppState.token, payload);
  });

  $('#tbody-asn').on('click', '.btn-edit-row', function () {
    const id = $(this).data('id');
    const item = AppState.asnList.find(r => r.id_record === id);
    if (!item) return;

    $('#modalAsnTitle').text('Perbarui Data ASN');
    $('#asn-id').val(item.id_record);
    $('#asn-nip').val(item.nip);
    updateNipFeedback(item.nip);
    $('#asn-nama').val(item.nama);
    $('#asn-jabatan').val(item.jabatan);
    $('#asn-tgl-cpns').val(item.tgl_sk_cpns || '');
    $('#asn-tgl-pns').val(item.tgl_sk_pns || '');

    populateFormDropdowns(item);
    new bootstrap.Modal(document.getElementById('modalAsn')).show();
  });

  $('#tbody-asn').on('click', '.btn-delete-row', function () {
    const id = $(this).data('id');
    const item = AppState.asnList.find(r => r.id_record === id);
    if (!item) return;

    Swal.fire({
      title: 'Hapus Data ASN?',
      html: `Data atas nama <b>${esc(item.nama)}</b> (NIP: ${esc(item.nip)}) akan dihapus permanen dari Spreadsheet.`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: getSwalTone('danger'),
      customClass: { confirmButton: 'swal-tone-danger' },
      cancelButtonText: 'Batal',
      confirmButtonText: 'Ya, Hapus Permanen'
    }).then((result) => {
      if (result.isConfirmed) {
        showLoading('Menghapus data...');
        google.script.run
          .withSuccessHandler(function (res) {
            hideLoading();
            if (!res.success) {
              Swal.fire('Gagal', res.message, 'error');
              return;
            }
            Swal.fire({ icon: 'success', title: 'Terhapus', text: res.message, timer: 1500, showConfirmButton: false });
            loadAllApplicationData(false);
          })
          .withFailureHandler(handleServerError)
          .deleteAsnData(AppState.token, id);
      }
    });
  });

  // 10B. Multiple Delete - Checkbox handlers
  $('#table-asn').on('change', '#cb-select-all-asn', function () {
    var isChecked = this.checked;
    $('#table-asn tbody .cb-row-asn').each(function () {
      this.checked = isChecked;
    });
    updateBulkDeleteState();
  });

  $('#table-asn').on('change', '.cb-row-asn', function () {
    var total = $('#table-asn tbody .cb-row-asn').length;
    var checked = $('#table-asn tbody .cb-row-asn:checked').length;
    $('#cb-select-all-asn').prop('checked', total > 0 && checked === total);
    updateBulkDeleteState();
  });

  $('#btn-bulk-delete').on('click', function () {
    var selectedIds = [];
    $('#table-asn tbody .cb-row-asn:checked').each(function () {
      selectedIds.push($(this).val());
    });
    if (selectedIds.length === 0) return;

    Swal.fire({
      title: 'Hapus ' + selectedIds.length + ' Data ASN?',
      html: '<b>' + selectedIds.length + '</b> data yang dipilih akan dihapus permanen dari Spreadsheet.<br><small class="text-danger">Tindakan ini tidak dapat dibatalkan!</small>',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: getSwalTone('danger'),
      customClass: { confirmButton: 'swal-tone-danger' },
      cancelButtonText: 'Batal',
      confirmButtonText: 'Ya, Hapus Semua (' + selectedIds.length + ')'
    }).then(function (result) {
      if (result.isConfirmed) {
        showLoading('Menghapus ' + selectedIds.length + ' data...');
        google.script.run
          .withSuccessHandler(function (res) {
            hideLoading();
            if (!res.success) {
              Swal.fire('Gagal', res.message, 'error');
              return;
            }
            Swal.fire({ icon: 'success', title: 'Terhapus', text: res.message, timer: 2000, showConfirmButton: false });
            loadAllApplicationData(false);
          })
          .withFailureHandler(handleServerError)
          .bulkDeleteAsnData(AppState.token, selectedIds);
      }
    });
  });

  // 11. Ganti Password Mandiri & Mode Wajib Ganti Sandi (Semua Pengguna)
  function setOwnPasswordModalEnforced(isEnforced) {
    AppState.enforcedPasswordChange = Boolean(isEnforced);
    $('#own-pwd-enforced-banner').toggleClass('d-none', !isEnforced);
    $('#btn-own-pwd-logout').toggleClass('d-none', !isEnforced);
    $('#btn-own-pwd-close-x, #btn-own-pwd-cancel').toggleClass('d-none', isEnforced);
    const isAdm = Boolean(AppState.user && AppState.user.role === 'admin');
    $('#own-pwd-2fa-shortcut').toggleClass('d-none', Boolean(isEnforced) || !isAdm);
  }

  function openEnforcedPasswordModal(prefillOldPwd) {
    const modalEl = document.getElementById('modalOwnPassword');
    if (!modalEl) return;
    $('#form-own-password')[0].reset();
    if (prefillOldPwd) $('#own-old-pwd').val(prefillOldPwd);
    setOwnPasswordModalEnforced(true);
    const existing = bootstrap.Modal.getInstance(modalEl);
    if (existing) existing.dispose();
    const modalInst = new bootstrap.Modal(modalEl, { backdrop: 'static', keyboard: false });
    modalInst.show();
    setTimeout(function () {
      if (prefillOldPwd) $('#own-new-pwd').trigger('focus');
      else $('#own-old-pwd').trigger('focus');
    }, 150);
  }
  window.openEnforcedPasswordModal = openEnforcedPasswordModal;

  $('#btn-change-pwd').on('click', function () {
    const modalEl = document.getElementById('modalOwnPassword');
    $('#form-own-password')[0].reset();
    setOwnPasswordModalEnforced(false);
    const existing = bootstrap.Modal.getInstance(modalEl);
    if (existing) existing.dispose();
    new bootstrap.Modal(modalEl, { backdrop: true, keyboard: true }).show();
  });

  $('#btn-own-pwd-logout').on('click', function () {
    const tok = AppState.token;
    setOwnPasswordModalEnforced(false);
    const inst = bootstrap.Modal.getInstance(document.getElementById('modalOwnPassword'));
    if (inst) inst.hide();
    SafeStore.set('ASN_TOKEN', '');
    AppState.token = null;
    AppState.user = null;
    switchToLoginScreen();
    if (tok && typeof google !== 'undefined' && google.script && google.script.run) {
      google.script.run.withFailureHandler(function () {}).logoutUser(tok);
    }
  });

  $('#form-own-password').on('submit', function (e) {
    e.preventDefault();
    const oldPwd = $('#own-old-pwd').val();
    const newPwd = $('#own-new-pwd').val();
    const confirmPwd = $('#own-confirm-pwd').val();

    if (newPwd !== confirmPwd) {
      Swal.fire('Konfirmasi Tidak Cocok', 'Ketikan konfirmasi password baru tidak sama.', 'warning');
      return;
    }
    if (newPwd === oldPwd) {
      Swal.fire('Kata Sandi Sama', 'Kata sandi baru wajib berbeda dari kata sandi saat ini/sementara.', 'warning');
      return;
    }

    const wasEnforced = Boolean(AppState.enforcedPasswordChange);
    const btn = $('#btn-save-own-pwd');
    btn.prop('disabled', true).html('<span class="spinner-border spinner-border-sm me-1"></span>Memproses...');

    google.script.run
      .withSuccessHandler(function (res) {
        btn.prop('disabled', false).html('<i class="bi bi-shield-check me-1" aria-hidden="true"></i> Perbarui Password');
        if (!res.success) {
          Swal.fire('Gagal', res.message, 'warning');
          return;
        }
        setOwnPasswordModalEnforced(false);
        const modalEl = document.getElementById('modalOwnPassword');
        const inst = bootstrap.Modal.getInstance(modalEl);
        if (inst) {
          inst.hide();
        }
        Swal.fire({ icon: 'success', title: 'Sandi Diperbarui', text: res.message, timer: 1600, showConfirmButton: false });
        if (wasEnforced) {
          loadAllApplicationData(false);
        }
      })
      .withFailureHandler(function (err) {
        btn.prop('disabled', false).html('<i class="bi bi-shield-check me-1" aria-hidden="true"></i> Perbarui Password');
        handleServerError(err);
      })
      .changeOwnPassword(AppState.token, oldPwd, newPwd);
  });

  // 11B. Pengaturan Keamanan 2FA Autentikator (Khusus Admin BKPSDM)
  const adminTotpModalState = {
    setupToken: '',
    secretBase32: '',
    otpauthUri: '',
    oneTimeCodes: [],
    lastStatus: null
  };

  function setAdminTotpView(stateName) {
    const states = ['loading', 'error', 'inactive', 'setup', 'recovery-once', 'active'];
    for (let i = 0; i < states.length; i++) {
      $('#totp-state-' + states[i]).toggleClass('d-none', states[i] !== stateName);
    }
  }

  function clearAdminTotpSensitiveDom() {
    adminTotpModalState.setupToken = '';
    adminTotpModalState.secretBase32 = '';
    adminTotpModalState.otpauthUri = '';
    adminTotpModalState.oneTimeCodes = [];
    if (typeof TotpUiHelper !== 'undefined' && typeof TotpUiHelper.clearSensitiveDom === 'function') {
      TotpUiHelper.clearSensitiveDom();
    }
  }
  window.clearAdminTotpSensitiveDom = clearAdminTotpSensitiveDom;

  function renderActiveTotpStatusCard(statusObj) {
    const st = statusObj || {};
    adminTotpModalState.lastStatus = st;
    const rem = Number(st.remainingRecoveryCodes || 0);
    $('#totp-active-since').text(st.activatedAt || '-');
    $('#totp-remaining-count').text(rem + ' dari 8 kode');
    $('#totp-low-recovery-alert').toggleClass('d-none', rem > 2);
    $('#totp-panel-regenerate, #totp-panel-disable').addClass('d-none');
    $('#btn-show-regen-panel, #btn-show-disable-panel').attr('aria-expanded', 'false');
    setAdminTotpView('active');
  }

  function renderOneTimeRecoveryCodesView(codes, nextStatusObj) {
    const list = Array.isArray(codes) ? codes.slice() : [];
    adminTotpModalState.oneTimeCodes = list;
    adminTotpModalState.lastStatus = nextStatusObj || adminTotpModalState.lastStatus;
    const html = list
      .map(function (c, i) {
        return (
          '<div class="recovery-code-item">' +
          '<span class="recovery-code-idx">' + (i + 1) + '.</span>' +
          '<span class="recovery-code-val">' + esc(c) + '</span>' +
          '</div>'
        );
      })
      .join('');
    $('#totp-recovery-codes-grid').html(html);
    setAdminTotpView('recovery-once');
  }

  function fetchAndRenderAdminTotpStatus() {
    clearAdminTotpSensitiveDom();
    setAdminTotpView('loading');
    google.script.run
      .withSuccessHandler(function (res) {
        if (!res || !res.success) {
          $('#totp-error-msg').text((res && res.message) || 'Gagal memuat status 2FA.');
          setAdminTotpView('error');
          return;
        }
        if (res.enabled) {
          renderActiveTotpStatusCard(res);
        } else {
          setAdminTotpView('inactive');
        }
      })
      .withFailureHandler(function (err) {
        $('#totp-error-msg').text((err && err.message) || 'Gagal terhubung ke server BKPSDM.');
        setAdminTotpView('error');
      })
      .getAdminTotpStatus(AppState.token);
  }

  function openAdminTotpModal() {
    if (!AppState.user || AppState.user.role !== 'admin') return;
    if (typeof closeMobileSidebar === 'function') {
      closeMobileSidebar(false);
    }
    const modalEl = document.getElementById('modalAdminTotp');
    if (!modalEl) return;
    const existing = bootstrap.Modal.getInstance(modalEl);
    const inst = existing || new bootstrap.Modal(modalEl, { backdrop: true, keyboard: true });
    inst.show();
    fetchAndRenderAdminTotpStatus();
  }

  $('#btn-open-admin-2fa').on('click', function () {
    openAdminTotpModal();
  });

  $('#btn-shortcut-admin-2fa').on('click', function () {
    const pwdModalEl = document.getElementById('modalOwnPassword');
    const pwdInst = pwdModalEl ? bootstrap.Modal.getInstance(pwdModalEl) : null;
    if (pwdInst) pwdInst.hide();
    setTimeout(function () { openAdminTotpModal(); }, 180);
  });

  $('#modalAdminTotp').on('hidden.bs.modal', function () {
    clearAdminTotpSensitiveDom();
  });

  $('#btn-retry-totp-status').on('click', function () {
    fetchAndRenderAdminTotpStatus();
  });

  $('#btn-begin-totp-setup').on('click', function () {
    const btn = $(this);
    btn.prop('disabled', true).html('<span class="spinner-border spinner-border-sm me-1"></span>Menyiapkan Kunci...');
    google.script.run
      .withSuccessHandler(function (res) {
        hideLoading();
        btn.prop('disabled', false).html('<i class="bi bi-qr-code-scan me-1" aria-hidden="true"></i> Mulai Aktifkan 2FA');
        if (!res || !res.success) {
          Swal.fire({ icon: 'warning', title: 'Penyiapan Gagal', text: (res && res.message) || 'Tidak dapat memulai penyiapan 2FA.', confirmButtonColor: getSwalTone('primary') });
          return;
        }
        adminTotpModalState.setupToken = String(res.setupToken || '');
        adminTotpModalState.secretBase32 = String(res.secretBase32 || '');
        adminTotpModalState.otpauthUri = String(res.otpauthUri || '');

        $('#totp-manual-secret').text(TotpUiHelper.formatSecretForDisplay(res.secretBase32));
        $('#totp-setup-confirm-code').val('');
        setAdminTotpView('setup');

        const canvas = document.getElementById('totp-qr-canvas');
        const qrOk = TotpUiHelper.renderOtpAuthQrToCanvas(canvas, res.otpauthUri);
        if (!qrOk) {
          Swal.fire({
            icon: 'info',
            title: 'Gunakan Kode Rahasia Manual',
            text: 'QR Code lokal tidak dapat digambar pada peramban ini. Salin kode rahasia Base32 secara manual ke aplikasi autentikator Anda.',
            confirmButtonColor: getSwalTone('primary')
          });
        }
        setTimeout(function () { $('#totp-setup-confirm-code').trigger('focus'); }, 120);
      })
      .withFailureHandler(function (err) {
        btn.prop('disabled', false).html('<i class="bi bi-qr-code-scan me-1" aria-hidden="true"></i> Mulai Aktifkan 2FA');
        handleServerError(err);
      })
      .beginAdminTotpSetup(AppState.token);
  });

  $('#btn-copy-totp-secret').on('click', function () {
    const rawSecret = adminTotpModalState.secretBase32;
    if (!rawSecret) return;
    const btn = $(this);
    TotpUiHelper.copyTextCompat(rawSecret).then(function (copied) {
      if (copied) {
        btn.html('<i class="bi bi-check2 me-1" aria-hidden="true"></i> Tersalin');
        setTimeout(function () {
          btn.html('<i class="bi bi-clipboard me-1" aria-hidden="true"></i> Salin Kode Rahasia');
        }, 1800);
      } else {
        Swal.fire('Salin Manual', 'Sorot dan salin teks kode rahasia pada kotak di bawah.', 'info');
      }
    });
  });

  $('#btn-cancel-totp-setup').on('click', function () {
    clearAdminTotpSensitiveDom();
    setAdminTotpView('inactive');
  });

  $('#totp-setup-confirm-code, #totp-regen-code').on('input', function () {
    const clean = TotpUiHelper.normalizeOtpInput($(this).val(), false);
    if ($(this).val() !== clean) $(this).val(clean);
  });

  $('#form-confirm-totp-setup').on('submit', function (e) {
    e.preventDefault();
    const code = TotpUiHelper.normalizeOtpInput($('#totp-setup-confirm-code').val(), false);
    if (code.length !== 6) {
      Swal.fire({ icon: 'warning', title: 'Kode Belum Lengkap', text: 'Masukkan 6 digit angka dari aplikasi autentikator Anda.', confirmButtonColor: getSwalTone('primary') });
      return;
    }
    const btn = $('#btn-submit-totp-setup');
    btn.prop('disabled', true).html('<span class="spinner-border spinner-border-sm me-1"></span>Mengaktifkan...');

    google.script.run
      .withSuccessHandler(function (res) {
        hideLoading();
        btn.prop('disabled', false).html('<i class="bi bi-check2-circle me-1" aria-hidden="true"></i> Verifikasi &amp; Aktifkan');
        if (!res || !res.success) {
          Swal.fire({ icon: 'warning', title: 'Verifikasi Gagal', text: (res && res.message) || 'Kode 6 digit tidak sesuai.', confirmButtonColor: getSwalTone('primary') });
          return;
        }
        adminTotpModalState.setupToken = '';
        adminTotpModalState.secretBase32 = '';
        adminTotpModalState.otpauthUri = '';
        renderOneTimeRecoveryCodesView(res.recoveryCodes || [], {
          enabled: true,
          activatedAt: res.activatedAt || '',
          updatedAt: res.updatedAt || '',
          remainingRecoveryCodes: Number(res.remainingRecoveryCodes || 8)
        });
      })
      .withFailureHandler(function (err) {
        btn.prop('disabled', false).html('<i class="bi bi-check2-circle me-1" aria-hidden="true"></i> Verifikasi &amp; Aktifkan');
        handleServerError(err);
      })
      .confirmAdminTotpSetup(AppState.token, {
        setupToken: adminTotpModalState.setupToken,
        code: code
      });
  });

  $('#btn-copy-all-recovery').on('click', function () {
    const codes = adminTotpModalState.oneTimeCodes || [];
    if (!codes.length) return;
    const uname = (AppState.user && AppState.user.username) || 'admin';
    const ts = (adminTotpModalState.lastStatus && (adminTotpModalState.lastStatus.updatedAt || adminTotpModalState.lastStatus.activatedAt)) || '';
    const txt = TotpUiHelper.buildRecoveryCodesTxtContent(uname, codes, ts);
    const btn = $(this);
    TotpUiHelper.copyTextCompat(txt).then(function (ok) {
      if (ok) {
        btn.html('<i class="bi bi-check2-all me-1" aria-hidden="true"></i> Tersalin');
        setTimeout(function () {
          btn.html('<i class="bi bi-clipboard-check me-1" aria-hidden="true"></i> Salin Semua');
        }, 1800);
      }
    });
  });

  $('#btn-download-recovery-txt').on('click', function () {
    const codes = adminTotpModalState.oneTimeCodes || [];
    if (!codes.length) return;
    const uname = String((AppState.user && AppState.user.username) || 'admin').replace(/[^a-zA-Z0-9_-]/g, '');
    const ts = (adminTotpModalState.lastStatus && (adminTotpModalState.lastStatus.updatedAt || adminTotpModalState.lastStatus.activatedAt)) || '';
    const txt = TotpUiHelper.buildRecoveryCodesTxtContent(uname, codes, ts);
    const blob = new Blob([txt], { type: 'text/plain;charset=utf-8' });
    saveBlobCompat(blob, 'BKPSDM_Lebong_Recovery_Codes_' + uname + '_' + buildTimestampSlug() + '.txt');
  });

  $('#btn-finish-recovery-view').on('click', function () {
    const nextStatus = adminTotpModalState.lastStatus || {
      enabled: true,
      activatedAt: '-',
      remainingRecoveryCodes: 8
    };
    clearAdminTotpSensitiveDom();
    renderActiveTotpStatusCard(nextStatus);
  });

  $('#btn-show-regen-panel').on('click', function () {
    const isHidden = $('#totp-panel-regenerate').hasClass('d-none');
    $('#totp-panel-disable').addClass('d-none');
    $('#btn-show-disable-panel').attr('aria-expanded', 'false');
    $('#totp-panel-regenerate').toggleClass('d-none', !isHidden);
    $(this).attr('aria-expanded', isHidden ? 'true' : 'false');
    if (isHidden) {
      $('#form-regen-recovery')[0].reset();
      setTimeout(function () { $('#totp-regen-password').trigger('focus'); }, 80);
    }
  });

  $('#btn-cancel-regen-panel').on('click', function () {
    $('#totp-panel-regenerate').addClass('d-none');
    $('#btn-show-regen-panel').attr('aria-expanded', 'false');
    $('#form-regen-recovery')[0].reset();
  });

  $('#form-regen-recovery').on('submit', function (e) {
    e.preventDefault();
    const pwd = $('#totp-regen-password').val();
    const code = TotpUiHelper.normalizeOtpInput($('#totp-regen-code').val(), false);
    if (!pwd || code.length !== 6) {
      Swal.fire({ icon: 'warning', title: 'Data Belum Lengkap', text: 'Masukkan kata sandi saat ini dan 6 digit kode aplikasi autentikator.', confirmButtonColor: getSwalTone('primary') });
      return;
    }
    const btn = $('#btn-submit-regen-recovery');
    btn.prop('disabled', true).html('<span class="spinner-border spinner-border-sm me-1"></span>Memproses...');

    google.script.run
      .withSuccessHandler(function (res) {
        hideLoading();
        btn.prop('disabled', false).html('<i class="bi bi-key-fill me-1" aria-hidden="true"></i> Terbitkan 8 Kode Baru');
        if (!res || !res.success) {
          Swal.fire({ icon: 'warning', title: 'Gagal Menerbitkan Kode', text: (res && res.message) || 'Verifikasi gagal.', confirmButtonColor: getSwalTone('primary') });
          return;
        }
        $('#form-regen-recovery')[0].reset();
        const prevActivated = (adminTotpModalState.lastStatus && adminTotpModalState.lastStatus.activatedAt) || '-';
        renderOneTimeRecoveryCodesView(res.recoveryCodes || [], {
          enabled: true,
          activatedAt: prevActivated,
          updatedAt: res.updatedAt || prevActivated,
          remainingRecoveryCodes: Number(res.remainingRecoveryCodes || 8)
        });
      })
      .withFailureHandler(function (err) {
        btn.prop('disabled', false).html('<i class="bi bi-key-fill me-1" aria-hidden="true"></i> Terbitkan 8 Kode Baru');
        handleServerError(err);
      })
      .regenerateAdminRecoveryCodes(AppState.token, {
        currentPassword: pwd,
        code: code
      });
  });

  $('#btn-show-disable-panel').on('click', function () {
    const isHidden = $('#totp-panel-disable').hasClass('d-none');
    $('#totp-panel-regenerate').addClass('d-none');
    $('#btn-show-regen-panel').attr('aria-expanded', 'false');
    $('#totp-panel-disable').toggleClass('d-none', !isHidden);
    $(this).attr('aria-expanded', isHidden ? 'true' : 'false');
    if (isHidden) {
      $('#form-disable-totp')[0].reset();
      setTimeout(function () { $('#totp-disable-password').trigger('focus'); }, 80);
    }
  });

  $('#btn-cancel-disable-panel').on('click', function () {
    $('#totp-panel-disable').addClass('d-none');
    $('#btn-show-disable-panel').attr('aria-expanded', 'false');
    $('#form-disable-totp')[0].reset();
  });

  $('#form-disable-totp').on('submit', function (e) {
    e.preventDefault();
    const pwd = $('#totp-disable-password').val();
    const rawCode = String($('#totp-disable-code').val() || '').trim();
    if (!pwd || !rawCode) {
      Swal.fire({ icon: 'warning', title: 'Data Belum Lengkap', text: 'Masukkan kata sandi saat ini serta kode TOTP 6 digit atau kode cadangan.', confirmButtonColor: getSwalTone('primary') });
      return;
    }
    const btn = $('#btn-submit-disable-totp');
    btn.prop('disabled', true).html('<span class="spinner-border spinner-border-sm me-1"></span>Menonaktifkan...');

    google.script.run
      .withSuccessHandler(function (res) {
        hideLoading();
        btn.prop('disabled', false).html('<i class="bi bi-shield-slash me-1" aria-hidden="true"></i> Konfirmasi Nonaktifkan');
        if (!res || !res.success) {
          Swal.fire({ icon: 'warning', title: 'Gagal Menonaktifkan 2FA', text: (res && res.message) || 'Verifikasi gagal.', confirmButtonColor: getSwalTone('primary') });
          return;
        }
        clearAdminTotpSensitiveDom();
        setAdminTotpView('inactive');
        Swal.fire({
          icon: 'success',
          title: '2FA Dinonaktifkan',
          text: res.message || 'Autentikasi 2 Faktor telah dinonaktifkan.',
          timer: 1800,
          showConfirmButton: false
        });
      })
      .withFailureHandler(function (err) {
        btn.prop('disabled', false).html('<i class="bi bi-shield-slash me-1" aria-hidden="true"></i> Konfirmasi Nonaktifkan');
        handleServerError(err);
      })
      .disableAdminTotp(AppState.token, {
        currentPassword: pwd,
        code: rawCode
      });
  });

  // 12. Manajemen Akun Pengguna & Reset Password (Admin — Multi-OPD Eksklusif)
  function updateSelectedOpdCounter() {
    const cnt = $('#usr-opd-checklist input[type="checkbox"]:checked').length;
    $('#usr-opd-count').text(cnt + ' OPD dipilih');
  }

  function populateUserOpdChecklist(selectedRaw, editingUserId) {
    const opds = (AppState.master && AppState.master.opd) || [];
    const selectedSet = {};
    parseOpdAccessList(selectedRaw).forEach(o => { selectedSet[o.toLowerCase()] = true; });

    // Petakan OPD yang sedang dipegang oleh operator aktif lain (aturan eksklusif 1 OPD = 1 Operator)
    const heldByOther = {};
    (AppState.usersList || []).forEach(u => {
      if (editingUserId && u.id_user === editingUserId) return;
      if (u.role !== 'operator_opd' || String(u.status_aktif || '').toLowerCase() !== 'aktif') return;
      parseOpdAccessList(u.opd_list || u.opd_akses).forEach(o => {
        heldByOther[o.toLowerCase()] = u.nama_lengkap || u.username;
      });
    });

    if (opds.length === 0) {
      $('#usr-opd-checklist').html('<div class="small text-muted py-2 text-center">Belum ada daftar OPD di Master Data.</div>');
      updateSelectedOpdCounter();
      return;
    }

    let html = '';
    opds.forEach((o, idx) => {
      const k = o.toLowerCase();
      const isChecked = Boolean(selectedSet[k]);
      const holder = heldByOther[k];
      const isLocked = Boolean(holder && !isChecked);
      const cid = 'chk-usr-opd-' + idx;
      html += `<div class="form-check py-1 border-bottom border-light-subtle usr-opd-item" data-opd-text="${esc(k)}">
        <input class="form-check-input usr-opd-cb" type="checkbox" value="${esc(o)}" id="${cid}" ${isChecked ? 'checked' : ''} ${isLocked ? 'disabled' : ''}>
        <label class="form-check-label small ${isLocked ? 'text-muted' : ''}" for="${cid}">
          ${esc(o)}
          ${holder ? `<span class="badge bg-secondary bg-opacity-10 text-secondary ms-1">Dipegang: ${esc(holder)}</span>` : ''}
        </label>
      </div>`;
    });
    $('#usr-opd-checklist').html(html);
    $('#usr-opd-search').val('');
    updateSelectedOpdCounter();
  }

  function syncUserOpdFieldVisibility() {
    const isOp = $('#usr-role').val() === 'operator_opd';
    $('#usr-opd-wrapper').toggleClass('d-none', !isOp);
  }

  $('#usr-role').on('change', syncUserOpdFieldVisibility);
  $('#usr-opd-checklist').on('change', '.usr-opd-cb', updateSelectedOpdCounter);
  $('#usr-opd-search').on('input', function () {
    const q = $(this).val().trim().toLowerCase();
    $('#usr-opd-checklist .usr-opd-item').each(function () {
      const text = String($(this).data('opd-text') || '');
      $(this).toggleClass('d-none', Boolean(q && !text.includes(q)));
    });
  });

  function openAddUserModal(preselectOpd) {
    $('#form-user-account')[0].reset();
    $('#usr-id').val('');
    populateUserOpdChecklist(preselectOpd ? [preselectOpd] : [], '');
    $('#usr-role').val(preselectOpd ? 'operator_opd' : 'user').prop('disabled', false);
    syncUserOpdFieldVisibility();
    $('#usr-status').val('Aktif').prop('disabled', false);
    $('#usr-password').prop('required', true);
    $('#usr-pwd-label').html('Password Awal <span class="text-danger">*</span>');
    $('#usr-pwd-hint').text('Wajib diisi minimal 6 karakter.');
    $('#usr-must-change-wrap').removeClass('d-none');
    $('#usr-must-change-pwd').prop('checked', false).prop('disabled', false);
    $('#modalUserTitle').text(preselectOpd ? 'Tugaskan Operator OPD Baru' : 'Tambah Pengguna Baru');
    new bootstrap.Modal(document.getElementById('modalUserAccount')).show();
  }

  function openEditUserModal(id) {
    const u = (AppState.usersList || []).find(item => item.id_user === id);
    if (!u) return;

    const isSelf = AppState.user && (u.username.toLowerCase() === AppState.user.username.toLowerCase());

    $('#form-user-account')[0].reset();
    $('#usr-id').val(u.id_user);
    $('#usr-username').val(u.username);
    $('#usr-nama').val(u.nama_lengkap);
    populateUserOpdChecklist(u.opd_list || u.opd_akses || '', u.id_user);
    $('#usr-role').val(u.role).prop('disabled', isSelf);
    syncUserOpdFieldVisibility();
    $('#usr-status').val(u.status_aktif).prop('disabled', isSelf);
    $('#usr-password').prop('required', false).val('');
    $('#usr-pwd-label').text('Reset Password (Opsional)');
    $('#usr-pwd-hint').text('Kosongkan jika tidak ingin mengubah password pengguna ini.');
    $('#usr-must-change-wrap').toggleClass('d-none', isSelf);
    $('#usr-must-change-pwd').prop('checked', !isSelf && Boolean(u.must_change_password)).prop('disabled', isSelf);
    $('#modalUserTitle').text('Edit Akun / Reset Password Pengguna');
    new bootstrap.Modal(document.getElementById('modalUserAccount')).show();
  }

  $('#usr-password').on('input', function () {
    const hasVal = String($(this).val() || '').length > 0;
    const isSelf = AppState.user && ($('#usr-username').val().trim().toLowerCase() === AppState.user.username.toLowerCase());
    if (hasVal && !isSelf) {
      $('#usr-must-change-pwd').prop('checked', true);
    }
  });

  $('#btn-add-user').on('click', function () { openAddUserModal(''); });

  $('#tbody-users').on('click', '.btn-edit-user', function () {
    openEditUserModal($(this).data('id'));
  });

  $('#tbody-users').on('click', '.btn-reset-temp-pwd', function () {
    const id = $(this).data('id');
    const u = (AppState.usersList || []).find(item => item.id_user === id);
    if (!u) return;

    Swal.fire({
      title: 'Reset Sandi Sementara?',
      html: '<p class="small mb-2">Sistem akan membuat <strong>Kata Sandi Sementara</strong> baru untuk akun <code>@' + esc(u.username) + '</code> (' + esc(u.nama_lengkap) + ').</p>' +
        '<p class="small text-muted mb-0">Sesi aktif lama akun tersebut akan langsung dicabut dan pengguna wajib membuat sandi baru saat masuk kembali.</p>',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: getSwalTone('primary'),
      confirmButtonText: '<i class="bi bi-key-fill me-1"></i> Buat Sandi Sementara',
      cancelButtonText: 'Batal'
    }).then(function (r) {
      if (!r.isConfirmed) return;
      showLoading('Membuat kata sandi sementara...');
      google.script.run
        .withSuccessHandler(function (res) {
          hideLoading();
          if (!res || !res.success) {
            Swal.fire('Gagal', (res && res.message) || 'Gagal mereset kata sandi.', 'warning');
            return;
          }
          Swal.fire({
            icon: 'success',
            title: 'Sandi Sementara Siap Disalin',
            html:
              '<p class="small mb-2">Berikan sandi berikut kepada <strong>' + esc(res.nama_lengkap || res.username) + '</strong> (<code>@' + esc(res.username) + '</code>):</p>' +
              '<div class="temp-pwd-box my-2" id="swal-temp-pwd-val">' + esc(res.tempPassword) + '</div>' +
              '<div class="d-grid gap-2 mt-2">' +
                '<button type="button" class="btn btn-outline-primary btn-sm fw-semibold btn-touch-44" id="btn-copy-temp-pwd">' +
                  '<i class="bi bi-clipboard me-1"></i> Salin Sandi Sementara' +
                '</button>' +
              '</div>' +
              '<p class="small text-danger fw-semibold mt-2 mb-0">Hanya ditampilkan 1 kali! Sandi ini tidak tersimpan plaintext di database maupun log.</p>',
            confirmButtonText: 'Selesai',
            confirmButtonColor: getSwalTone('primary'),
            allowOutsideClick: false,
            didOpen: function () {
              const copyBtn = document.getElementById('btn-copy-temp-pwd');
              if (!copyBtn) return;
              copyBtn.addEventListener('click', function () {
                const pwd = res.tempPassword || '';
                const markCopied = function () {
                  copyBtn.innerHTML = '<i class="bi bi-check-lg me-1"></i> Sandi Disalin ke Papan Klip';
                  copyBtn.classList.remove('btn-outline-primary');
                  copyBtn.classList.add('btn-success');
                };
                if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
                  navigator.clipboard.writeText(pwd).then(markCopied).catch(function () {
                    const ta = document.createElement('textarea');
                    ta.value = pwd;
                    ta.style.position = 'fixed';
                    ta.style.opacity = '0';
                    document.body.appendChild(ta);
                    ta.select();
                    try { document.execCommand('copy'); markCopied(); } catch (e) {}
                    document.body.removeChild(ta);
                  });
                } else {
                  const ta = document.createElement('textarea');
                  ta.value = pwd;
                  ta.style.position = 'fixed';
                  ta.style.opacity = '0';
                  document.body.appendChild(ta);
                  ta.select();
                  try { document.execCommand('copy'); markCopied(); } catch (e) {}
                  document.body.removeChild(ta);
                }
              });
            }
          }).then(function () {
            loadAllApplicationData(false);
          });
        })
        .withFailureHandler(handleServerError)
        .resetUserPasswordTemp(AppState.token, id);
    });
  });

  $('#form-user-account').on('submit', function (e) {
    e.preventDefault();
    const selectedOpds = [];
    if ($('#usr-role').val() === 'operator_opd') {
      $('#usr-opd-checklist .usr-opd-cb:checked').each(function () {
        selectedOpds.push($(this).val());
      });
      if (selectedOpds.length === 0) {
        Swal.fire('Validasi Gagal', 'Untuk peran Operator OPD, pilih minimal 1 unit kerja (OPD).', 'warning');
        return;
      }
    }
    const payload = {
      id_user: $('#usr-id').val(),
      username: $('#usr-username').val().trim(),
      nama_lengkap: $('#usr-nama').val().trim(),
      role: $('#usr-role').val(),
      opd_akses: selectedOpds.join(' || '),
      opd_list: selectedOpds,
      status_aktif: $('#usr-status').val(),
      password: $('#usr-password').val(),
      must_change_password: $('#usr-must-change-pwd').is(':checked')
    };

    const btn = $('#btn-save-user');
    btn.prop('disabled', true).html('<span class="spinner-border spinner-border-sm me-1"></span>Menyimpan...');

    google.script.run
      .withSuccessHandler(function (res) {
        btn.prop('disabled', false).html('<i class="bi bi-check2-circle me-1"></i> Simpan Akun');
        if (!res.success) {
          Swal.fire('Validasi Gagal', res.message, 'warning');
          return;
        }
        bootstrap.Modal.getInstance(document.getElementById('modalUserAccount')).hide();
        Swal.fire({ icon: 'success', title: 'Tersimpan', text: res.message, timer: 1600, showConfirmButton: false });
        loadAllApplicationData(false);
      })
      .withFailureHandler(function (err) {
        btn.prop('disabled', false).html('<i class="bi bi-check2-circle me-1"></i> Simpan Akun');
        handleServerError(err);
      })
      .saveUserAccount(AppState.token, payload);
  });

  $('#tbody-users').on('click', '.btn-delete-user', function () {
    const id = $(this).data('id');
    const u = AppState.usersList.find(item => item.id_user === id);
    if (!u) return;

    Swal.fire({
      title: 'Hapus Akun Pengguna?',
      html: `Akun <b>${esc(u.username)}</b> (${esc(u.nama_lengkap)}) tidak akan bisa login lagi.`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: getSwalTone('danger'),
      customClass: { confirmButton: 'swal-tone-danger' },
      cancelButtonText: 'Batal',
      confirmButtonText: 'Ya, Hapus Akun'
    }).then((r) => {
      if (r.isConfirmed) {
        showLoading('Menghapus akun...');
        google.script.run
          .withSuccessHandler(function (res) {
            hideLoading();
            if (!res.success) {
              Swal.fire('Ditolak', res.message, 'warning');
              return;
            }
            Swal.fire({ icon: 'success', title: 'Terhapus', text: res.message, timer: 1500, showConfirmButton: false });
            loadAllApplicationData(false);
          })
          .withFailureHandler(handleServerError)
          .deleteUserAccount(AppState.token, id);
      }
    });
  });

  // 13. Tambah Kategori Master Referensi Baru (Khusus Admin)
  $('#btn-open-add-category').on('click', function () {
    $('#form-add-category')[0].reset();
    new bootstrap.Modal(document.getElementById('modalAddMasterCategory')).show();
  });

  $('#form-add-category').on('submit', function (e) {
    e.preventDefault();
    const title = $('#cat-title-input').val().trim();
    const icon = $('#cat-icon-select').val() || 'bi-folder2';

    if (!title) {
      Swal.fire('Input Kosong', 'Silakan ketik judul kategori referensi baru.', 'info');
      return;
    }

    const btn = $('#btn-save-category');
    btn.prop('disabled', true).html('<span class="spinner-border spinner-border-sm me-1"></span>Membuat...');

    google.script.run
      .withSuccessHandler(function (res) {
        btn.prop('disabled', false).html('<i class="bi bi-check2-circle me-1"></i> Buat Kategori Sekarang');
        if (!res || !res.success) {
          Swal.fire('Gagal', (res && res.message) ? res.message : 'Gagal membuat kategori baru.', 'warning');
          return;
        }
        bootstrap.Modal.getInstance(document.getElementById('modalAddMasterCategory')).hide();
        Swal.fire({ icon: 'success', title: 'Kategori Berhasil Dibuat', text: res.message, timer: 1600, showConfirmButton: false });
        if (res.master) {
          AppState.master = res.master;
          renderMasterRefSection();
        } else {
          loadAllApplicationData(false);
        }
      })
      .withFailureHandler(function (err) {
        btn.prop('disabled', false).html('<i class="bi bi-check2-circle me-1"></i> Buat Kategori Sekarang');
        handleServerError(err);
      })
      .addMasterCategory(AppState.token, title, icon);
  });

  // 14. Event Listener Audit Trail (Log Aktivitas), Pencadangan & Arsip Rotasi Log
  $('#btn-refresh-logs').on('click', function () {
    loadActivityLogs(false);
    checkAutoBackupStatus();
    if (typeof loadLogArchiveStatus === 'function') loadLogArchiveStatus();
  });
  $('#btn-export-logs').on('click', exportActivityLogsToExcel);
  $('#btn-toggle-auto-backup').on('click', handleToggleAutoBackup);
  $('#btn-backup-now').on('click', handleManualBackup);
  $('#filter-log-search').on('input', renderActivityLogs);
  $('#filter-log-action').on('change', renderActivityLogs);

  // 15. Event Listener Auto Alert Email, Trash (Soft Delete & Multi-Select) & Riwayat Karir
  $('#btn-toggle-auto-alert').on('click', handleToggleAutoAlertEmail);
  $('#btn-open-trash').on('click', function () { openTrashModal(false); });
  $('#btn-refresh-trash').on('click', function () { openTrashModal(true); });

  $('#trash-search-input').on('input', function () {
    TrashModalState.query = $(this).val() || '';
    resetTrashSelectionState();
    renderTrashTableRows();
  });

  $('#modalTrashAsn').on('hidden.bs.modal', function () {
    TrashModalState.query = '';
    $('#trash-search-input').val('');
    resetTrashSelectionState();
  });

  $('#cb-select-all-trash').on('change', function () {
    const nextIds = TrashMultiSelect.toggleSelectAllVisible(
      TrashModalState.visibleItems,
      TrashModalState.selectedIds,
      this.checked
    );
    TrashModalState.selectedIds = new Set(nextIds);
    updateTrashSelectionUI();
  });

  $('#tbody-trash-asn').on('change', '.cb-row-trash', function () {
    const id = String($(this).val() || '');
    if (!id) return;
    if (this.checked) TrashModalState.selectedIds.add(id);
    else TrashModalState.selectedIds.delete(id);
    updateTrashSelectionUI();
  });

  $('#tbody-trash-asn').on('click', '.btn-restore-trash', function () {
    const id = $(this).data('id');
    const nama = $(this).data('nama');
    showLoading('Memulihkan data ' + nama + '...');
    google.script.run
      .withSuccessHandler(function (res) {
        hideLoading();
        if (res && res.success) {
          Swal.fire({ icon: 'success', title: 'Dipulihkan', text: res.message, timer: 1600, showConfirmButton: false });
          openTrashModal(true);
          loadAllApplicationData(false);
        } else {
          Swal.fire('Gagal', (res && res.message) || 'Tidak dapat memulihkan data.', 'warning');
        }
      })
      .withFailureHandler(handleServerError)
      .restoreAsnFromTrash(AppState.token, id);
  });

  $('#btn-bulk-restore-trash').on('click', function () {
    const selectedIds = Array.from(TrashModalState.selectedIds);
    if (selectedIds.length === 0) return;

    Swal.fire({
      title: 'Pulihkan ' + selectedIds.length + ' Data ASN?',
      html: 'Sebanyak <b>' + selectedIds.length + '</b> data terpilih akan dikembalikan ke <code>Data_ASN</code>.<br><small class="text-muted">NIP yang sudah terdaftar aktif atau ganda dalam pilihan akan dilewati otomatis dengan mempertahankan snapshot terbaru.</small>',
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: getSwalTone('primary'),
      confirmButtonText: 'Ya, Pulihkan (' + selectedIds.length + ')',
      cancelButtonText: 'Batal',
    }).then(function (r) {
      if (!r.isConfirmed) return;
      showLoading('Memulihkan ' + selectedIds.length + ' data ASN...');
      google.script.run
        .withSuccessHandler(function (res) {
          hideLoading();
          if (!res) {
            Swal.fire('Gagal', 'Respons server tidak valid.', 'error');
            return;
          }
          const skipped = Array.isArray(res.skippedItems) ? res.skippedItems : [];
          let extraHtml = '<p class="mb-2">' + esc(res.message || '') + '</p>';
          if (skipped.length > 0) {
            extraHtml += '<div class="text-start small border rounded p-2" style="max-height: 150px; overflow-y: auto;">'
              + '<div class="fw-bold mb-1">Dilewati (' + skipped.length + '):</div><ul class="mb-0 ps-3">';
            skipped.slice(0, 10).forEach(function (sk) {
              extraHtml += '<li><code>' + esc(sk.nip) + '</code> ' + esc(sk.nama) + ' (' + esc(sk.reason) + ')</li>';
            });
            extraHtml += '</ul></div>';
          }
          Swal.fire({
            icon: res.success ? (skipped.length > 0 ? 'info' : 'success') : 'warning',
            title: res.success ? 'Pemulihan Massal Selesai' : 'Pemulihan Dibatalkan / Dilewati',
            html: extraHtml,
          });
          openTrashModal(true);
          if (res.restoredCount > 0) {
            loadAllApplicationData(false);
          }
        })
        .withFailureHandler(handleServerError)
        .bulkRestoreAsnFromTrash(AppState.token, selectedIds);
    });
  });

  $('#tbody-trash-asn').on('click', '.btn-purge-trash', function () {
    const id = $(this).data('id');
    const nama = $(this).data('nama');
    Swal.fire({
      title: 'Hapus Permanen?',
      html: 'Data <b>' + esc(nama) + '</b> akan dihapus permanen dari Tempat Sampah dan tidak bisa dikembalikan.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: getSwalTone('danger'),
      confirmButtonText: 'Ya, Hapus Permanen',
      cancelButtonText: 'Batal'
    }).then(function (r) {
      if (!r.isConfirmed) return;
      showLoading('Menghapus permanen...');
      google.script.run
        .withSuccessHandler(function (res) {
          hideLoading();
          if (res && res.success) {
            openTrashModal(true);
          } else {
            Swal.fire('Gagal', (res && res.message) || 'Gagal menghapus.', 'error');
          }
        })
        .withFailureHandler(handleServerError)
        .permanentDeleteTrashAsn(AppState.token, id);
    });
  });

  $('#btn-bulk-purge-trash').on('click', function () {
    const selectedIds = Array.from(TrashModalState.selectedIds);
    if (selectedIds.length === 0) return;

    Swal.fire({
      title: 'Hapus Permanen ' + selectedIds.length + ' Data?',
      html: 'Sebanyak <b>' + selectedIds.length + '</b> data terpilih akan dihapus permanen dari <code>Trash_ASN</code> dan <b>tidak dapat dikembalikan</b>.<br><br>Ketik kata <code>HAPUS</code> untuk melanjutkan:',
      icon: 'warning',
      input: 'text',
      inputPlaceholder: 'Ketik HAPUS',
      inputAttributes: {
        autocapitalize: 'characters',
        autocomplete: 'off',
        'aria-label': 'Ketik HAPUS untuk konfirmasi hapus permanen massal',
      },
      showCancelButton: true,
      confirmButtonColor: getSwalTone('danger'),
      customClass: { confirmButton: 'swal-tone-danger' },
      confirmButtonText: 'Hapus Permanen (' + selectedIds.length + ')',
      cancelButtonText: 'Batal',
      inputValidator: function (value) {
        if (String(value || '').trim().toUpperCase() !== 'HAPUS') {
          return 'Ketik tepat kata HAPUS untuk mengonfirmasi penghapusan permanen.';
        }
        return undefined;
      },
      didOpen: function () {
        const inp = typeof Swal !== 'undefined' && typeof Swal.getInput === 'function' ? Swal.getInput() : null;
        if (inp) setTimeout(function () { inp.focus(); }, 20);
      },
    }).then(function (r) {
      if (!r.isConfirmed) return;
      showLoading('Menghapus permanen ' + selectedIds.length + ' data...');
      google.script.run
        .withSuccessHandler(function (res) {
          hideLoading();
          if (res && res.success) {
            Swal.fire({ icon: 'success', title: 'Dihapus Permanen', text: res.message, timer: 1800, showConfirmButton: false });
            openTrashModal(true);
          } else {
            Swal.fire('Gagal', (res && res.message) || 'Gagal menghapus permanen massal.', 'error');
          }
        })
        .withFailureHandler(handleServerError)
        .bulkPermanentDeleteTrashAsn(AppState.token, selectedIds);
    });
  });

  $('#tbody-asn').on('click', '.btn-riwayat-row', function () {
    const id = $(this).data('id');
    const nip = $(this).data('nip');
    const item = (AppState.asnList || []).find(x => String(x.id_record) === String(id) || String(x.nip) === String(nip));
    if (item) openRiwayatModal(item);
  });

  $('#btn-modal-open-riwayat').on('click', function () {
    const nip = $('#asn-nip').val();
    const item = (AppState.asnList || []).find(x => String(x.nip) === String(nip));
    if (item) {
      $('#modalAsn').modal('hide');
      openRiwayatModal(item);
    } else {
      Swal.fire('Data Belum Disimpan', 'Simpan data ASN terlebih dahulu sebelum mencatat riwayat karir.', 'info');
    }
  });

  $('#btn-dash-modal-open-riwayat').on('click', function () {
    if (typeof currentDashProfileAsn !== 'undefined' && currentDashProfileAsn) {
      $('#modalDashboardAsnProfile').modal('hide');
      openRiwayatModal(currentDashProfileAsn);
    }
  });

  $('#form-riwayat-karir').on('submit', function (e) {
    e.preventDefault();
    if (!currentRiwayatAsn) return;
    const btn = $('#btn-save-riwayat');
    btn.prop('disabled', true).html('<span class="spinner-border spinner-border-sm me-1"></span>Menyimpan...');
    google.script.run
      .withSuccessHandler(function (res) {
        btn.prop('disabled', false).html('<i class="bi bi-check2-circle me-1"></i> Simpan Catatan Riwayat');
        if (res && res.success) {
          $('#form-riwayat-karir')[0].reset();
          $('#rwy-sync-profile').prop('checked', true);
          loadAsnRiwayatList(currentRiwayatAsn.nip);
          if (res.profileSynced) {
            loadAllApplicationData(true);
          }
        } else {
          Swal.fire('Gagal', (res && res.message) || 'Gagal menyimpan riwayat.', 'warning');
        }
      })
      .withFailureHandler(function (err) {
        btn.prop('disabled', false).html('<i class="bi bi-check2-circle me-1"></i> Simpan Catatan Riwayat');
        handleServerError(err);
      })
      .saveAsnRiwayat(AppState.token, {
        nip: currentRiwayatAsn.nip,
        nama_pegawai: currentRiwayatAsn.nama,
        jenis_riwayat: $('#rwy-jenis').val(),
        nomor_sk: $('#rwy-nomor-sk').val().trim(),
        tanggal_sk: $('#rwy-tgl-sk').val(),
        tmt: $('#rwy-tmt').val(),
        uraian: $('#rwy-uraian').val().trim(),
        golongan_sk: ($('#rwy-golongan-sk').val() || '').trim(),
        mkg_tahun_sk: ($('#rwy-mkg-tahun-sk').val() || '').trim(),
        mkg_bulan_sk: ($('#rwy-mkg-bulan-sk').val() || '').trim(),
        sync_to_profile: $('#rwy-sync-profile').is(':checked')
      });
  });

  $('#tbody-riwayat-karir').on('click', '.btn-delete-riwayat', function () {
    const idRwy = $(this).data('id');
    google.script.run
      .withSuccessHandler(function (res) {
        if (res && res.success && currentRiwayatAsn) {
          loadAsnRiwayatList(currentRiwayatAsn.nip);
        } else {
          Swal.fire('Gagal', (res && res.message) || 'Gagal menghapus riwayat.', 'error');
        }
      })
      .withFailureHandler(handleServerError)
      .deleteAsnRiwayat(AppState.token, idRwy);
  });

  // 18. Event Listener Modal Pemetaan Operator OPD (Admin) & Banner Impor Operator OPD
  $('#btn-open-opd-mapping').on('click', function () {
    currentOpdMapFilter = 'all';
    $('.btn-opd-map-filter').removeClass('active btn-primary').addClass('btn-outline-secondary');
    $('.btn-opd-map-filter[data-filter="all"]').addClass('active btn-primary').removeClass('btn-outline-secondary');
    $('#opd-map-search').val('');
    renderOpdMappingModal('all', '');
    new bootstrap.Modal(document.getElementById('modalOpdMapping')).show();
  });

  $('.btn-opd-map-filter').on('click', function () {
    const f = $(this).data('filter');
    $('.btn-opd-map-filter').removeClass('active btn-primary').addClass('btn-outline-secondary');
    $(this).addClass('active btn-primary').removeClass('btn-outline-secondary');
    renderOpdMappingModal(f);
  });

  $('#opd-map-search').on('input', function () {
    renderOpdMappingModal(currentOpdMapFilter, $(this).val());
  });

  $('#tbody-opd-mapping').on('click', '.btn-opd-map-action', function () {
    const mode = $(this).data('mode');
    const userId = $(this).data('user-id');
    const opd = $(this).data('opd');
    const mapInst = bootstrap.Modal.getInstance(document.getElementById('modalOpdMapping'));
    if (mapInst) mapInst.hide();
    setTimeout(function () {
      if (mode === 'edit' && userId) {
        openEditUserModal(userId);
      } else {
        openAddUserModal(opd);
      }
    }, 220);
  });

  $('#modalImportAsn').on('show.bs.modal', function () {
    const isOp = AppState.user && AppState.user.role === 'operator_opd';
    const opList = isOp ? parseOpdAccessList(AppState.user.opd_list || AppState.user.opd_akses) : [];
    $('#import-opd-scope-banner').toggleClass('d-none', !isOp);
    if (isOp) {
      $('#import-opd-scope-list').text(opList.join(', ') || '-');
    }
  });

  // 19. Event Listener Dashboard Operasional Khusus Operator OPD (v2.6)
  $('#btn-op-quick-add').on('click', function () {
    $('#btn-add-asn').trigger('click');
  });

  $('#btn-op-quick-import').on('click', function () {
    $('#btn-open-import').trigger('click');
  });

  $('#btn-op-quick-table').on('click', function () {
    $('[data-view="view-asn"]').first().trigger('click');
  });

  $('#btn-toggle-op-analytics').on('click', function () {
    const btn = $(this);
    const isShown = btn.attr('data-shown') === '1';
    if (isShown) {
      $('#dash-executive-workspace').addClass('d-none');
      btn.attr('data-shown', '0').html('<i class="bi bi-bar-chart-line me-1"></i> Tampilkan Grafik Analitik');
    } else {
      $('#dash-executive-workspace').removeClass('d-none');
      btn.attr('data-shown', '1').html('<i class="bi bi-eye-slash me-1"></i> Sembunyikan Grafik Analitik');
      renderDashboard();
    }
  });

  $('.btn-op-inc-filter').on('click', function () {
    const f = $(this).data('filter');
    $('.btn-op-inc-filter').removeClass('active btn-primary').addClass('btn-outline-secondary');
    $(this).addClass('active btn-primary').removeClass('btn-outline-secondary');
    renderOperatorIncompleteTable(f);
  });

  $('.btn-op-due-filter').on('click', function () {
    const f = $(this).data('filter');
    $('.btn-op-due-filter').removeClass('active btn-primary').addClass('btn-outline-secondary');
    $(this).addClass('active btn-primary').removeClass('btn-outline-secondary');
    renderOperatorDueTable(f);
  });

  $('#tbody-op-incomplete').on('click', '.btn-op-edit-asn', function () {
    const id = $(this).data('id');
    const item = (AppState.asnList || []).find(a => a.id_record === id);
    if (!item) return;
    $('#modalAsnTitle').text('Lengkapi Data ASN');
    $('#asn-id').val(item.id_record);
    $('#asn-nip').val(item.nip).prop('readonly', false);
    if (typeof updateNipFeedback === 'function') updateNipFeedback(item.nip);
    $('#asn-nama').val(item.nama);
    $('#asn-jabatan').val(item.jabatan);
    $('#asn-tgl-cpns').val(item.tgl_sk_cpns || '');
    $('#asn-tgl-pns').val(item.tgl_sk_pns || '');
    populateFormDropdowns(item);
    new bootstrap.Modal(document.getElementById('modalAsn')).show();
  });

  $('#dash-operator-workspace').on('click', '.btn-op-open-earsip', function () {
    const id = $(this).data('id');
    const item = (AppState.asnList || []).find(a => a.id_record === id);
    if (item && typeof openEArsipModal === 'function') openEArsipModal(item);
  });

  $('#dash-operator-workspace').on('click', '.btn-op-open-riwayat', function () {
    const id = $(this).data('id');
    const item = (AppState.asnList || []).find(a => a.id_record === id);
    if (item && typeof openRiwayatModal === 'function') openRiwayatModal(item);
  });

  // =========================================================================
  // 16. PILAR 2: CONTROLLER VERIFIKASI DATA (OPD vs BKPSDM)
  // =========================================================================
  function updateFilterVerifyBanner() {
    const isAdmin = AppState.user && AppState.user.role === 'admin';
    const bar = $('#asn-filter-verify-bar');
    if (!bar.length) return;
    const isPendingFilter = $('#filter-verifikasi').val() === 'Perlu Verifikasi';
    if (!isAdmin || !isPendingFilter || !AppState.dtInstance) {
      bar.addClass('d-none');
      return;
    }
    const filteredRows = (typeof getCurrentlyFilteredAsnRows === 'function') ? getCurrentlyFilteredAsnRows() : [];
    const pendingCount = filteredRows.filter(function (item) {
      return typeof GovernanceUiHelper !== 'undefined' &&
        GovernanceUiHelper.normalizeVerificationStatus(item.verifikasi_status) === 'Perlu Verifikasi';
    }).length;
    $('#filter-verify-pending-count').text(pendingCount);
    bar.toggleClass('d-none', pendingCount === 0);
  }
  window.updateFilterVerifyBanner = updateFilterVerifyBanner;

  function verifySingleAsnWithPrompt(idRecord) {
    if (!AppState.user || AppState.user.role !== 'admin') return;
    const item = (AppState.asnList || []).find(function (a) { return a.id_record === idRecord; });
    const nama = item ? item.nama : idRecord;
    Swal.fire({
      title: 'Verifikasi Data ASN',
      html: '<p class="small mb-2">Konfirmasi verifikasi BKPSDM untuk <strong>' + esc(nama) + '</strong>.</p>',
      input: 'text',
      inputLabel: 'Catatan Verifikasi (Opsional)',
      inputPlaceholder: 'Contoh: Sesuai berkas E-Arsip terbaru',
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: getSwalTone('primary'),
      confirmButtonText: 'Tandai Terverifikasi',
      cancelButtonText: 'Batal'
    }).then(function (r) {
      if (!r.isConfirmed) return;
      showLoading('Memverifikasi data ASN...');
      google.script.run
        .withSuccessHandler(function (res) {
          hideLoading();
          if (res && res.success) {
            Swal.fire({ icon: 'success', title: 'Terverifikasi', text: res.message, timer: 1600, showConfirmButton: false });
            loadAllApplicationData(false);
          } else {
            Swal.fire('Gagal', (res && res.message) || 'Verifikasi gagal diproses.', 'warning');
          }
        })
        .withFailureHandler(handleServerError)
        .verifyAsnRecord(AppState.token, idRecord, String(r.value || '').trim());
    });
  }
  window.verifySingleAsnWithPrompt = verifySingleAsnWithPrompt;

  function executeBulkVerifyIds(ids, titleText) {
    if (!AppState.user || AppState.user.role !== 'admin' || !Array.isArray(ids) || ids.length === 0) return;
    Swal.fire({
      title: titleText || ('Verifikasi ' + ids.length + ' Data ASN?'),
      html: '<p class="small mb-2">Sebanyak <strong>' + ids.length + '</strong> baris data akan ditandai <strong>Terverifikasi BKPSDM</strong>.</p>',
      input: 'text',
      inputLabel: 'Catatan Verifikasi Massal (Opsional)',
      inputPlaceholder: 'Contoh: Verifikasi berkala BKPSDM',
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: getSwalTone('primary'),
      confirmButtonText: 'Ya, Verifikasi (' + ids.length + ')',
      cancelButtonText: 'Batal'
    }).then(function (r) {
      if (!r.isConfirmed) return;
      showLoading('Memverifikasi ' + ids.length + ' data ASN...');
      google.script.run
        .withSuccessHandler(function (res) {
          hideLoading();
          if (res && res.success) {
            Swal.fire({ icon: 'success', title: 'Verifikasi Selesai', text: res.message, timer: 1800, showConfirmButton: false });
            loadAllApplicationData(false);
          } else {
            Swal.fire('Gagal', (res && res.message) || 'Verifikasi massal gagal diproses.', 'warning');
          }
        })
        .withFailureHandler(handleServerError)
        .bulkVerifyAsnRecords(AppState.token, ids, String(r.value || '').trim());
    });
  }

  $('#table-asn').on('click', '.btn-verify-row', function () {
    const id = $(this).data('id');
    if (id) verifySingleAsnWithPrompt(id);
  });

  $('#btn-bulk-verify').on('click', function () {
    const ids = [];
    $('#table-asn tbody .cb-row-asn:checked').each(function () {
      const v = $(this).val();
      if (v) ids.push(v);
    });
    executeBulkVerifyIds(ids, 'Verifikasi ' + ids.length + ' Baris Terpilih?');
  });

  $('#btn-verify-all-filtered').on('click', function () {
    const rows = (typeof getCurrentlyFilteredAsnRows === 'function') ? getCurrentlyFilteredAsnRows() : [];
    const pendingIds = rows.filter(function (item) {
      return typeof GovernanceUiHelper !== 'undefined' &&
        GovernanceUiHelper.normalizeVerificationStatus(item.verifikasi_status) === 'Perlu Verifikasi';
    }).map(function (item) { return item.id_record; }).filter(Boolean);
    executeBulkVerifyIds(pendingIds, 'Verifikasi ' + pendingIds.length + ' Data Hasil Filter?');
  });

  $('#btn-open-pending-verif').on('click', function () {
    $('.nav-link[data-view="view-asn"]').first().trigger('click');
    $('#filter-verifikasi').val('Perlu Verifikasi').trigger('change');
  });

  // =========================================================================
  // 17. PILAR 1: CONTROLLER MUTASI / PINDAH OPD ANTAR UNIT KERJA
  // =========================================================================
  let cachedMutasiItems = [];

  function renderMutasiQueueTable() {
    const tbody = $('#tbody-mutasi-opd');
    if (!tbody.length) return;
    const search = ($('#mutasi-filter-search').val() || '').toLowerCase().trim();
    const statusFilter = $('#mutasi-filter-status').val() || '';
    const isAdmin = AppState.user && AppState.user.role === 'admin';
    const isOp = AppState.user && AppState.user.role === 'operator_opd';

    const summary = typeof GovernanceUiHelper !== 'undefined'
      ? GovernanceUiHelper.computeMutasiQueueSummary(cachedMutasiItems)
      : { menunggu: 0 };
    AppState.mutasiPendingCount = summary.menunggu;
    $('#mutasi-tab-pending-count').text(summary.menunggu);
    $('#kpi-mutasi-pending-count').text(summary.menunggu);
    if (summary.menunggu > 0) {
      $('#badge-op-mutasi-pending').text(summary.menunggu).removeClass('d-none');
    } else {
      $('#badge-op-mutasi-pending').text('0').addClass('d-none');
    }

    const filtered = cachedMutasiItems.filter(function (m) {
      if (statusFilter && String(m.status || '') !== statusFilter) return false;
      if (search) {
        const blob = [m.id_mutasi, m.nip, m.nama_pegawai, m.opd_asal, m.opd_tujuan, m.jabatan_baru, m.nomor_sk]
          .join(' ').toLowerCase();
        if (!blob.includes(search)) return false;
      }
      return true;
    });

    if (filtered.length === 0) {
      tbody.html('<tr><td colspan="6" class="text-center text-muted py-4">Belum ada data usulan mutasi yang sesuai filter.</td></tr>');
      return;
    }

    let html = '';
    filtered.forEach(function (m) {
      const badgeHtml = typeof GovernanceUiHelper !== 'undefined'
        ? GovernanceUiHelper.formatMutasiStatusBadgeHtml(m.status)
        : esc(m.status || '-');
      const skParts = [];
      if (m.nomor_sk) skParts.push('SK: ' + esc(m.nomor_sk));
      if (m.tmt_mutasi) skParts.push('TMT: ' + esc(m.tmt_mutasi));
      const notesHtml = [
        skParts.length > 0 ? '<div class="fw-semibold">' + skParts.join(' | ') + '</div>' : '',
        m.catatan_pengusul ? '<div class="text-muted">Pengusul (' + esc(m.diusulkan_oleh || '-') + '): ' + esc(m.catatan_pengusul) + '</div>' : '',
        m.catatan_verifikator ? '<div class="text-muted">BKPSDM (' + esc(m.diproses_oleh || '-') + '): ' + esc(m.catatan_verifikator) + '</div>' : ''
      ].filter(Boolean).join('') || '<span class="text-muted">-</span>';

      let actionsHtml = '<span class="text-muted small">-</span>';
      if (m.status === 'Menunggu') {
        if (isAdmin) {
          actionsHtml = '<div class="d-flex flex-wrap justify-content-center gap-1">' +
            '<button type="button" class="btn btn-success btn-sm py-0 px-2 btn-approve-mutasi" data-id="' + esc(m.id_mutasi) + '" title="Setujui dan jalankan mutasi"><i class="bi bi-check-lg me-1"></i>Setujui</button>' +
            '<button type="button" class="btn btn-outline-danger btn-sm py-0 px-2 btn-reject-mutasi" data-id="' + esc(m.id_mutasi) + '" title="Tolak usulan mutasi"><i class="bi bi-x-lg me-1"></i>Tolak</button>' +
          '</div>';
        } else if (isOp) {
          actionsHtml = '<button type="button" class="btn btn-outline-secondary btn-sm py-0 px-2 btn-cancel-mutasi" data-id="' + esc(m.id_mutasi) + '"><i class="bi bi-slash-circle me-1"></i>Batalkan</button>';
        }
      }

      html += '<tr>' +
        '<td><div class="fw-semibold">' + esc(m.tanggal_usulan || '-') + '</div><div class="font-monospace text-muted" style="font-size:0.72rem;">' + esc(m.id_mutasi) + '</div></td>' +
        '<td><div class="fw-semibold">' + esc(m.nama_pegawai || '-') + '</div><div class="font-monospace text-muted" style="font-size:0.74rem;">' + esc(m.nip || '-') + '</div></td>' +
        '<td><div><span class="text-muted">Dari:</span> ' + esc(m.opd_asal || '-') + '</div><div class="fw-semibold text-primary"><span class="text-muted fw-normal">Ke:</span> ' + esc(m.opd_tujuan || '-') + '</div>' + (m.jabatan_baru ? '<div class="text-muted" style="font-size:0.74rem;">Jabatan baru: ' + esc(m.jabatan_baru) + '</div>' : '') + '</td>' +
        '<td style="max-width:260px;">' + notesHtml + '</td>' +
        '<td>' + badgeHtml + '</td>' +
        '<td class="text-center text-nowrap">' + actionsHtml + '</td>' +
      '</tr>';
    });
    tbody.html(html);
  }

  function loadMutasiOpdList(silent) {
    if (!silent) {
      $('#tbody-mutasi-opd').html('<tr><td colspan="6" class="text-center text-muted py-4">Memuat daftar mutasi OPD...</td></tr>');
    }
    google.script.run
      .withSuccessHandler(function (res) {
        if (res && res.success) {
          cachedMutasiItems = Array.isArray(res.items) ? res.items : [];
          AppState.mutasiList = cachedMutasiItems;
          renderMutasiQueueTable();
        } else {
          $('#tbody-mutasi-opd').html('<tr><td colspan="6" class="text-center text-danger py-4">' + esc((res && res.message) || 'Gagal memuat daftar mutasi.') + '</td></tr>');
        }
      })
      .withFailureHandler(function (err) {
        $('#tbody-mutasi-opd').html('<tr><td colspan="6" class="text-center text-danger py-4">' + esc(err.message || err) + '</td></tr>');
      })
      .getMutasiList(AppState.token, {});
  }

  function populateMutasiForm(presetItem) {
    const isAdmin = AppState.user && AppState.user.role === 'admin';
    const isOp = AppState.user && AppState.user.role === 'operator_opd';
    const opdScopeList = isOp ? parseOpdAccessList(AppState.user.opd_list || AppState.user.opd_akses).map(function (s) { return s.toLowerCase(); }) : [];

    const allowedAsn = (AppState.asnList || []).filter(function (a) {
      if (!isOp) return true;
      return opdScopeList.includes(String(a.opd || '').trim().toLowerCase());
    }).slice().sort(function (a, b) {
      return String(a.nama || '').localeCompare(String(b.nama || ''), 'id');
    });

    let pegHtml = '<option value="">-- Pilih Pegawai --</option>';
    allowedAsn.forEach(function (a) {
      pegHtml += '<option value="' + esc(a.nip) + '" data-opd="' + esc(a.opd || '') + '">' + esc(a.nama || '-') + ' (' + esc(a.nip) + ' - ' + esc(a.opd || '-') + ')</option>';
    });
    $('#mutasi-select-pegawai').html(pegHtml);

    if (isAdmin) {
      $('#mutasi-tab-form-label').text('Mutasi Langsung Admin');
      $('#mutasi-form-role-note').text('Admin BKPSDM mengeksekusi mutasi langsung: OPD di Data ASN langsung berpindah, ditandai Terverifikasi, dan tercatat ke Riwayat Karir.');
      $('#btn-submit-mutasi-label').text('Eksekusi Mutasi Langsung');
      $('#mutasi-catatan-label').text('Catatan Verifikator / Dasar Mutasi');
    } else {
      $('#mutasi-tab-form-label').text('Ajukan Usulan Mutasi');
      $('#mutasi-form-role-note').text('Operator OPD mengajukan usulan mutasi keluar untuk pegawai pada OPD kewenangannya. Data ASN baru diperbarui setelah disetujui Admin BKPSDM.');
      $('#btn-submit-mutasi-label').text('Kirim Usulan Mutasi');
      $('#mutasi-catatan-label').text('Catatan / Alasan Pengusul');
    }

    $('#form-mutasi-opd')[0].reset();
    $('#mutasi-opd-asal').val('');
    if (presetItem && presetItem.nip) {
      $('#mutasi-select-pegawai').val(presetItem.nip);
    }
    syncMutasiTargetOpdOptions();
  }

  function syncMutasiTargetOpdOptions() {
    const selectedNip = $('#mutasi-select-pegawai').val();
    const item = (AppState.asnList || []).find(function (a) { return String(a.nip) === String(selectedNip); });
    const currentOpd = item ? String(item.opd || '').trim() : '';
    $('#mutasi-opd-asal').val(currentOpd);

    const allOpds = (AppState.master && Array.isArray(AppState.master.opd)) ? AppState.master.opd : [];
    let optHtml = '<option value="">-- Pilih OPD Tujuan --</option>';
    allOpds.forEach(function (opd) {
      if (currentOpd && String(opd).trim().toLowerCase() === currentOpd.toLowerCase()) return;
      optHtml += '<option value="' + esc(opd) + '">' + esc(opd) + '</option>';
    });
    $('#mutasi-opd-tujuan').html(optHtml);
  }

  function openMutasiOpdModal(tabMode, presetItem) {
    if (!AppState.user || (AppState.user.role !== 'admin' && AppState.user.role !== 'operator_opd')) return;
    populateMutasiForm(presetItem || null);
    const modalEl = document.getElementById('modalMutasiOpd');
    const modalInst = bootstrap.Modal.getOrCreateInstance(modalEl);
    modalInst.show();
    if (tabMode === 'form') {
      const tabBtn = document.getElementById('tab-mutasi-form');
      if (tabBtn) bootstrap.Tab.getOrCreateInstance(tabBtn).show();
    } else {
      const tabBtn = document.getElementById('tab-mutasi-queue');
      if (tabBtn) bootstrap.Tab.getOrCreateInstance(tabBtn).show();
    }
    loadMutasiOpdList(false);
  }
  window.openMutasiOpdModal = openMutasiOpdModal;

  $('#btn-open-mutasi, #btn-dash-open-mutasi, #btn-op-quick-mutasi').on('click', function () {
    openMutasiOpdModal('queue', null);
  });

  $('#btn-form-asn-goto-mutasi').on('click', function () {
    const idRecord = $('#asn-id').val();
    const item = (AppState.asnList || []).find(function (a) { return a.id_record === idRecord; });
    const asnModalInst = bootstrap.Modal.getInstance(document.getElementById('modalAsn'));
    if (asnModalInst) asnModalInst.hide();
    openMutasiOpdModal('form', item || null);
  });

  $('#btn-mutasi-cancel-form').on('click', function () {
    const tabBtn = document.getElementById('tab-mutasi-queue');
    if (tabBtn) bootstrap.Tab.getOrCreateInstance(tabBtn).show();
  });

  $('#modalMutasiOpd').on('hide.bs.modal', function () {
    if (document.activeElement && this.contains(document.activeElement) && typeof document.activeElement.blur === 'function') {
      document.activeElement.blur();
    }
  });

  $('#mutasi-select-pegawai').on('change', syncMutasiTargetOpdOptions);
  $('#mutasi-filter-search').on('input', renderMutasiQueueTable);
  $('#mutasi-filter-status').on('change', renderMutasiQueueTable);
  $('#btn-refresh-mutasi-queue').on('click', function () { loadMutasiOpdList(false); });

  $('#form-mutasi-opd').on('submit', function (e) {
    e.preventDefault();
    const nip = ($('#mutasi-select-pegawai').val() || '').trim();
    const opdTujuan = ($('#mutasi-opd-tujuan').val() || '').trim();
    if (!nip || !opdTujuan) {
      Swal.fire('Data Belum Lengkap', 'Pilih pegawai ASN dan OPD tujuan terlebih dahulu.', 'warning');
      return;
    }
    const isAdmin = AppState.user && AppState.user.role === 'admin';
    const catatanVal = ($('#mutasi-catatan').val() || '').trim();
    const payload = {
      nip: nip,
      opd_tujuan: opdTujuan,
      jabatan_baru: ($('#mutasi-jabatan-baru').val() || '').trim(),
      nomor_sk: ($('#mutasi-nomor-sk').val() || '').trim(),
      tanggal_sk: ($('#mutasi-tanggal-sk').val() || '').trim(),
      tmt_mutasi: ($('#mutasi-tmt').val() || '').trim()
    };
    if (isAdmin) payload.catatan_verifikator = catatanVal;
    else payload.catatan_pengusul = catatanVal;

    showLoading(isAdmin ? 'Mengeksekusi mutasi langsung...' : 'Mengirim usulan mutasi...');
    const runner = google.script.run
      .withSuccessHandler(function (res) {
        hideLoading();
        if (res && res.success) {
          Swal.fire({ icon: 'success', title: isAdmin ? 'Mutasi Selesai' : 'Usulan Terkirim', text: res.message, timer: 1800, showConfirmButton: false });
          $('#form-mutasi-opd')[0].reset();
          const tabBtn = document.getElementById('tab-mutasi-queue');
          if (tabBtn) bootstrap.Tab.getOrCreateInstance(tabBtn).show();
          loadMutasiOpdList(false);
          if (isAdmin) loadAllApplicationData(false);
        } else {
          Swal.fire('Gagal', (res && res.message) || 'Permintaan mutasi tidak dapat diproses.', 'warning');
        }
      })
      .withFailureHandler(handleServerError);

    if (isAdmin) runner.executeDirectMutasi(AppState.token, payload);
    else runner.submitMutasiProposal(AppState.token, payload);
  });

  $('#tbody-mutasi-opd').on('click', '.btn-approve-mutasi', function () {
    const idMutasi = $(this).data('id');
    const target = cachedMutasiItems.find(function (m) { return m.id_mutasi === idMutasi; });
    if (!target) return;
    Swal.fire({
      title: 'Setujui Usulan Mutasi?',
      html: '<p class="small mb-2"><strong>' + esc(target.nama_pegawai) + '</strong> akan dipindahkan dari <strong>' + esc(target.opd_asal) + '</strong> ke <strong>' + esc(target.opd_tujuan) + '</strong> dan dicatat ke Riwayat Karir.</p>',
      input: 'text',
      inputLabel: 'Catatan Verifikator BKPSDM (Opsional)',
      inputPlaceholder: 'Contoh: Disetujui sesuai SK Mutasi',
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: getSwalTone('primary'),
      confirmButtonText: 'Setujui & Jalankan Mutasi',
      cancelButtonText: 'Batal'
    }).then(function (r) {
      if (!r.isConfirmed) return;
      showLoading('Memproses persetujuan mutasi...');
      google.script.run
        .withSuccessHandler(function (res) {
          hideLoading();
          if (res && res.success) {
            Swal.fire({ icon: 'success', title: 'Mutasi Disetujui', text: res.message, timer: 1800, showConfirmButton: false });
            loadMutasiOpdList(false);
            loadAllApplicationData(false);
          } else {
            Swal.fire('Gagal', (res && res.message) || 'Persetujuan gagal diproses.', 'warning');
          }
        })
        .withFailureHandler(handleServerError)
        .processMutasiProposal(AppState.token, {
          id_mutasi: idMutasi,
          decision: 'approve',
          catatan_verifikator: String(r.value || '').trim()
        });
    });
  });

  $('#tbody-mutasi-opd').on('click', '.btn-reject-mutasi', function () {
    const idMutasi = $(this).data('id');
    const target = cachedMutasiItems.find(function (m) { return m.id_mutasi === idMutasi; });
    if (!target) return;
    Swal.fire({
      title: 'Tolak Usulan Mutasi?',
      html: '<p class="small mb-2">Tuliskan alasan penolakan untuk usulan mutasi <strong>' + esc(target.nama_pegawai) + '</strong>.</p>',
      input: 'text',
      inputLabel: 'Catatan Alasan Penolakan (Wajib)',
      inputPlaceholder: 'Contoh: Berkas SK mutasi belum dilampirkan',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: getSwalTone('danger'),
      confirmButtonText: 'Tolak Usulan',
      cancelButtonText: 'Batal',
      inputValidator: function (val) {
        if (!String(val || '').trim()) return 'Catatan alasan penolakan wajib diisi.';
      }
    }).then(function (r) {
      if (!r.isConfirmed) return;
      showLoading('Menyimpan penolakan usulan...');
      google.script.run
        .withSuccessHandler(function (res) {
          hideLoading();
          if (res && res.success) {
            Swal.fire({ icon: 'info', title: 'Usulan Ditolak', text: res.message, timer: 1700, showConfirmButton: false });
            loadMutasiOpdList(false);
          } else {
            Swal.fire('Gagal', (res && res.message) || 'Penolakan gagal disimpan.', 'warning');
          }
        })
        .withFailureHandler(handleServerError)
        .processMutasiProposal(AppState.token, {
          id_mutasi: idMutasi,
          decision: 'reject',
          catatan_verifikator: String(r.value || '').trim()
        });
    });
  });

  $('#tbody-mutasi-opd').on('click', '.btn-cancel-mutasi', function () {
    const idMutasi = $(this).data('id');
    if (!idMutasi) return;
    Swal.fire({
      title: 'Batalkan Usulan Mutasi?',
      text: 'Usulan mutasi yang dibatalkan tidak akan diproses oleh BKPSDM.',
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: getSwalTone('danger'),
      confirmButtonText: 'Ya, Batalkan',
      cancelButtonText: 'Kembali'
    }).then(function (r) {
      if (!r.isConfirmed) return;
      showLoading('Membatalkan usulan mutasi...');
      google.script.run
        .withSuccessHandler(function (res) {
          hideLoading();
          if (res && res.success) {
            Swal.fire({ icon: 'success', title: 'Dibatalkan', text: res.message, timer: 1500, showConfirmButton: false });
            loadMutasiOpdList(false);
          } else {
            Swal.fire('Gagal', (res && res.message) || 'Usulan gagal dibatalkan.', 'warning');
          }
        })
        .withFailureHandler(handleServerError)
        .cancelMutasiProposal(AppState.token, idMutasi);
    });
  });

  // =========================================================================
  // 18. PILAR 3: CONTROLLER ARSIP & ROTASI OTOMATIS LOG_AKTIVITAS
  // =========================================================================
  function renderLogArchiveStatus(status) {
    if (!status || !status.success) return;
    AppState.logArchiveStatus = status;
    const badge = $('#log-archive-status-badge');
    if (status.isEnabled) {
      badge.text('Aktif (Minggu 02:00 WIB)')
        .removeClass('badge-mutasi-cancelled bg-secondary-subtle text-secondary bg-success-subtle text-success border')
        .addClass('badge-verif badge-verif-verified');
    } else {
      badge.text('Nonaktif (Manual)')
        .removeClass('badge-verif-verified bg-success-subtle text-success bg-secondary-subtle text-secondary border')
        .addClass('badge-mutasi badge-mutasi-cancelled');
    }
    $('#log-archive-active-rows').text(Number(status.activeRowCount || 0).toLocaleString('id-ID'));
    $('#log-archive-retention-text').text(
      Number(status.retentionDays || 180) + ' hari / maks. ' + Number(status.maxActiveRows || 5000).toLocaleString('id-ID') + ' baris'
    );
    const lastEl = $('#log-archive-last-run');
    if (status.lastArchivedAt) {
      lastEl.text(
        'Rotasi terakhir: ' + status.lastArchivedAt + ' oleh ' + (status.lastArchivedBy || 'Sistem') +
        ' (' + Number(status.lastArchivedCount || 0) + ' baris diarsipkan ke ' + (status.folderName || 'Backup_Bank_Data_ASN') + ')'
      ).removeClass('d-none');
    } else {
      lastEl.addClass('d-none');
    }
  }

  function loadLogArchiveStatus() {
    if (!AppState.user || AppState.user.role !== 'admin') return;
    google.script.run
      .withSuccessHandler(function (res) {
        if (res && res.success) renderLogArchiveStatus(res);
      })
      .withFailureHandler(function (err) {
        console.warn('Gagal memeriksa status arsip log:', err);
      })
      .getLogArchiveStatus(AppState.token);
  }
  window.loadLogArchiveStatus = loadLogArchiveStatus;

  $('#btn-dash-open-log-archive').on('click', function () {
    $('.nav-link[data-view="view-logs"]').first().trigger('click');
    setTimeout(function () {
      const card = document.getElementById('card-log-archive-control');
      if (card && typeof card.scrollIntoView === 'function') {
        card.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 80);
  });

  $('#btn-archive-logs-now').on('click', function () {
    const cur = AppState.logArchiveStatus || { retentionDays: 180, maxActiveRows: 5000 };
    Swal.fire({
      title: 'Arsipkan Log Aktivitas Lama?',
      html: '<p class="small mb-2">Log lebih tua dari <strong>' + Number(cur.retentionDays || 180) + ' hari</strong> atau melebihi <strong>' + Number(cur.maxActiveRows || 5000).toLocaleString('id-ID') + ' baris aktif</strong> akan dipindahkan ke file arsip tahunan di Google Drive <code>Backup_Bank_Data_ASN</code>.</p>',
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: getSwalTone('primary'),
      confirmButtonText: 'Ya, Arsipkan Sekarang',
      cancelButtonText: 'Batal'
    }).then(function (r) {
      if (!r.isConfirmed) return;
      showLoading('Mengarsipkan log aktivitas lama ke Drive...');
      google.script.run
        .withSuccessHandler(function (res) {
          hideLoading();
          if (res && res.success) {
            Swal.fire({ icon: 'success', title: 'Rotasi Log Selesai', text: res.message });
            loadActivityLogs(false);
            loadLogArchiveStatus();
          } else {
            Swal.fire('Gagal', (res && res.message) || 'Rotasi log tidak berhasil.', 'warning');
          }
        })
        .withFailureHandler(handleServerError)
        .archiveActivityLogsNow(AppState.token, {
          retentionDays: cur.retentionDays || 180,
          maxActiveRows: cur.maxActiveRows || 5000
        });
    });
  });

  $('#btn-config-auto-log-archive').on('click', function () {
    const cur = AppState.logArchiveStatus || { isEnabled: false, retentionDays: 180, maxActiveRows: 5000 };
    Swal.fire({
      title: 'Jadwal & Retensi Arsip Log',
      html:
        '<div class="text-start">' +
          '<div class="form-check form-switch mb-3">' +
            '<input class="form-check-input" type="checkbox" id="swal-log-arch-enabled" ' + (cur.isEnabled ? 'checked' : '') + '>' +
            '<label class="form-check-label small fw-semibold" for="swal-log-arch-enabled">Aktifkan Rotasi Otomatis Mingguan (Setiap Minggu pukul 02:00 WIB)</label>' +
          '</div>' +
          '<div class="mb-2">' +
            '<label for="swal-log-retention-days" class="form-label small fw-semibold mb-1">Batas Usia Log Aktif (Hari)</label>' +
            '<input type="number" id="swal-log-retention-days" class="form-control form-control-sm" min="7" max="3650" value="' + Number(cur.retentionDays || 180) + '">' +
          '</div>' +
          '<div>' +
            '<label for="swal-log-max-rows" class="form-label small fw-semibold mb-1">Batas Maksimum Baris Aktif</label>' +
            '<input type="number" id="swal-log-max-rows" class="form-control form-control-sm" min="100" max="50000" value="' + Number(cur.maxActiveRows || 5000) + '">' +
          '</div>' +
        '</div>',
      showCancelButton: true,
      confirmButtonColor: getSwalTone('primary'),
      confirmButtonText: 'Simpan Pengaturan',
      cancelButtonText: 'Batal',
      preConfirm: function () {
        const isEnabled = !!document.getElementById('swal-log-arch-enabled').checked;
        const retentionDays = parseInt(document.getElementById('swal-log-retention-days').value, 10) || 180;
        const maxActiveRows = parseInt(document.getElementById('swal-log-max-rows').value, 10) || 5000;
        return { isEnabled: isEnabled, retentionDays: retentionDays, maxActiveRows: maxActiveRows };
      }
    }).then(function (r) {
      if (!r.isConfirmed || !r.value) return;
      showLoading('Menyimpan konfigurasi arsip log...');
      google.script.run
        .withSuccessHandler(function (res) {
          hideLoading();
          if (res && res.success) {
            Swal.fire({ icon: 'success', title: 'Pengaturan Disimpan', text: res.message, timer: 1700, showConfirmButton: false });
            renderLogArchiveStatus(res);
          } else {
            Swal.fire('Gagal', (res && res.message) || 'Konfigurasi gagal disimpan.', 'warning');
          }
        })
        .withFailureHandler(handleServerError)
        .toggleAutoLogArchive(AppState.token, r.value.isEnabled, {
          retentionDays: r.value.retentionDays,
          maxActiveRows: r.value.maxActiveRows
        });
    });
  });

  // =========================================================================
  // 19. PILAR 1 PRIORITAS MENENGAH: CONTROLLER LAPORAN NOMINATIF RESMI BKPSDM
  // =========================================================================
  let activeOfficialReportType = 'duk';

  function getActiveSignatoryDefaults() {
    const fallback = (typeof OfficialReports !== 'undefined' && OfficialReports.DEFAULT_SIGNATORY)
      ? OfficialReports.DEFAULT_SIGNATORY
      : {
          kota: 'Tubei',
          jabatan_baris: 'KEPALA BKPSDM KABUPATEN LEBONG',
          nama_pejabat: 'A. ROPIK, S.Sos',
          pangkat_pejabat: '',
          nip_pejabat: '197905262011011001'
        };
    return Object.assign({}, fallback, AppState.reportSignatory || {});
  }

  function fillReportSignatoryInputs(sig) {
    const s = sig || getActiveSignatoryDefaults();
    $('#report-sig-kota').val(s.kota || 'Tubei');
    $('#report-sig-jabatan').val(s.jabatan_baris || 'KEPALA BKPSDM KABUPATEN LEBONG');
    $('#report-sig-nama').val(s.nama_pejabat || 'A. ROPIK, S.Sos');
    $('#report-sig-pangkat').val(s.pangkat_pejabat || '');
    $('#report-sig-nip').val(s.nip_pejabat || '197905262011011001');
  }

  function syncOfficialReportTypeCards() {
    $('.report-type-card').each(function () {
      const isAct = $(this).data('report-type') === activeOfficialReportType;
      $(this).toggleClass('is-active', isAct).attr('aria-pressed', isAct ? 'true' : 'false');
    });
    $('.report-ctx-panel').addClass('d-none');
    $('#report-opt-' + activeOfficialReportType).removeClass('d-none');
  }

  function buildOfficialReportSelection() {
    if (typeof OfficialReports === 'undefined') {
      return { dataset: [], scopeLabel: '-', periodLabel: '-' };
    }
    const selectedOpd = $('#report-scope-opd').val() || '';
    const scopedRows = OfficialReports.filterAsnByReportScope(AppState.asnList || [], AppState.user, selectedOpd);
    const isOp = AppState.user && AppState.user.role === 'operator_opd';
    const opdList = isOp ? parseOpdAccessList(AppState.user.opd_list || AppState.user.opd_akses) : [];
    const scopeLabel = selectedOpd
      ? selectedOpd
      : (isOp ? (opdList.join(', ') || 'Unit Kerja Binaan') : 'Seluruh OPD Pemerintah Kabupaten Lebong');

    let dataset = [];
    let periodLabel = '-';
    if (activeOfficialReportType === 'duk') {
      dataset = OfficialReports.buildDukDataset(scopedRows, {
        includeCpns: $('#report-duk-include-cpns').is(':checked')
      });
      periodLabel = 'DUK PNS';
    } else if (activeOfficialReportType === 'kgb') {
      const yr = $('#report-kgb-year').val();
      const mo = $('#report-kgb-month').val();
      dataset = OfficialReports.buildKgbNominativeDataset(scopedRows, { year: yr, monthFilter: mo });
      periodLabel = ($('#report-kgb-month option:selected').text() || 'Semua Bulan') + ' ' + yr;
    } else if (activeOfficialReportType === 'kp') {
      const yr = $('#report-kp-year').val();
      const mo = $('#report-kp-month').val();
      dataset = OfficialReports.buildKpNominativeDataset(scopedRows, { year: yr, monthFilter: mo });
      periodLabel = ($('#report-kp-month option:selected').text() || 'Semua Periode') + ' ' + yr;
    } else {
      const sy = $('#report-bup-start-year').val();
      const ey = $('#report-bup-end-year').val();
      dataset = OfficialReports.buildBupNominativeDataset(scopedRows, { startYear: sy, endYear: ey });
      periodLabel = sy === ey ? ('Tahun ' + sy) : (sy + ' s.d. ' + ey);
    }

    return { dataset: dataset, scopeLabel: scopeLabel, periodLabel: periodLabel };
  }

  function refreshOfficialReportPreview() {
    const res = buildOfficialReportSelection();
    const count = res.dataset.length;
    const badge = $('#report-preview-badge');
    if (count > 0) {
      badge.text('Siap dicetak: ' + count + ' pegawai')
        .removeClass('badge-verif-pending')
        .addClass('badge-verif-verified');
    } else {
      badge.text('Tidak ada pegawai sesuai kriteria filter')
        .removeClass('badge-verif-verified')
        .addClass('badge-verif-pending');
    }
    return res;
  }

  function openOfficialReportsModal(defaultType) {
    if (!AppState.user) return;
    activeOfficialReportType = defaultType || 'duk';

    // Isi dropdown tahun kontekstual
    const curY = new Date().getFullYear();
    let yrOpts = '';
    for (let y = curY - 1; y <= curY + 5; y++) {
      yrOpts += '<option value="' + y + '"' + (y === curY ? ' selected' : '') + '>' + y + '</option>';
    }
    $('#report-kgb-year, #report-kp-year').html(yrOpts);

    let bupOpts = '';
    for (let y = curY - 1; y <= curY + 10; y++) {
      bupOpts += '<option value="' + y + '">' + y + '</option>';
    }
    $('#report-bup-start-year, #report-bup-end-year').html(bupOpts);
    $('#report-bup-start-year').val(String(curY));
    $('#report-bup-end-year').val(String(curY + 2));

    // Isi dropdown cakupan OPD dengan penegakan RBAC
    const isOp = AppState.user.role === 'operator_opd';
    const opdScopeList = isOp ? parseOpdAccessList(AppState.user.opd_list || AppState.user.opd_akses) : [];
    const allOpds = (AppState.master && Array.isArray(AppState.master.opd)) ? AppState.master.opd : [];
    const sourceOpds = isOp ? opdScopeList : allOpds;

    let opdHtml = '';
    if (isOp && opdScopeList.length === 1) {
      opdHtml = '<option value="' + esc(opdScopeList[0]) + '" selected>' + esc(opdScopeList[0]) + '</option>';
      $('#report-scope-opd').html(opdHtml).prop('disabled', true);
      $('#report-opd-lock-hint').removeClass('d-none');
    } else {
      opdHtml = '<option value="">' + (isOp ? 'Seluruh OPD Binaan (' + opdScopeList.length + ' Unit Kerja)' : 'Seluruh OPD Pemerintah Kabupaten Lebong') + '</option>';
      sourceOpds.forEach(function (opd) {
        opdHtml += '<option value="' + esc(opd) + '">' + esc(opd) + '</option>';
      });
      $('#report-scope-opd').html(opdHtml).prop('disabled', false);
      $('#report-opd-lock-hint').toggleClass('d-none', !isOp);
    }

    const todayIso = new Date().toISOString().slice(0, 10);
    $('#report-sig-date').val(todayIso);
    fillReportSignatoryInputs(getActiveSignatoryDefaults());
    syncOfficialReportTypeCards();
    refreshOfficialReportPreview();

    bootstrap.Modal.getOrCreateInstance(document.getElementById('modalOfficialReport')).show();
  }

  $('#btn-open-official-reports, #btn-op-quick-reports, #btn-dash-open-reports').on('click', function () {
    openOfficialReportsModal('duk');
  });

  $('.report-type-card').on('click', function () {
    activeOfficialReportType = $(this).data('report-type') || 'duk';
    syncOfficialReportTypeCards();
    refreshOfficialReportPreview();
  });

  $('#report-scope-opd, #report-duk-include-cpns, #report-kgb-year, #report-kgb-month, #report-kp-year, #report-kp-month, #report-bup-start-year, #report-bup-end-year').on('change', function () {
    if (this.id === 'report-bup-start-year' || this.id === 'report-bup-end-year') {
      const s = parseInt($('#report-bup-start-year').val(), 10);
      const e = parseInt($('#report-bup-end-year').val(), 10);
      if (e < s) $('#report-bup-end-year').val(String(s));
    }
    refreshOfficialReportPreview();
  });

  $('#btn-report-reset-signatory').on('click', function () {
    fillReportSignatoryInputs(getActiveSignatoryDefaults());
  });

  $('#btn-report-save-signatory').on('click', function () {
    if (!AppState.user || AppState.user.role !== 'admin') return;
    const payload = {
      kota: $('#report-sig-kota').val().trim(),
      jabatan_baris: $('#report-sig-jabatan').val().trim(),
      nama_pejabat: $('#report-sig-nama').val().trim(),
      pangkat_pejabat: $('#report-sig-pangkat').val().trim(),
      nip_pejabat: $('#report-sig-nip').val().trim()
    };
    if (!payload.nama_pejabat || !payload.nip_pejabat) {
      Swal.fire('Data Belum Lengkap', 'Nama pejabat dan NIP penanda tangan wajib diisi.', 'warning');
      return;
    }
    showLoading('Menyimpan konfigurasi pejabat penanda tangan...');
    google.script.run
      .withSuccessHandler(function (res) {
        hideLoading();
        if (res && res.success) {
          AppState.reportSignatory = res.reportSignatory || payload;
          fillReportSignatoryInputs(AppState.reportSignatory);
          Swal.fire({ icon: 'success', title: 'Tersimpan', text: res.message, timer: 1600, showConfirmButton: false });
        } else {
          Swal.fire('Gagal', (res && res.message) || 'Konfigurasi gagal disimpan.', 'warning');
        }
      })
      .withFailureHandler(handleServerError)
      .saveReportSignatoryConfig(AppState.token, payload);
  });

  $('#btn-generate-official-pdf').on('click', function () {
    if (typeof OfficialReports === 'undefined') {
      Swal.fire('Modul Belum Siap', 'Modul laporan resmi belum selesai dimuat.', 'error');
      return;
    }
    const sel = refreshOfficialReportPreview();
    if (!sel.dataset || sel.dataset.length === 0) {
      Swal.fire('Data Kosong', 'Tidak ada pegawai yang memenuhi kriteria filter laporan ini.', 'info');
      return;
    }
    const out = OfficialReports.generateOfficialReportPdf({
      reportType: activeOfficialReportType,
      orientation: $('#report-orientation').val() || 'landscape',
      dataset: sel.dataset,
      scopeLabel: sel.scopeLabel,
      periodLabel: sel.periodLabel,
      logoBase64: $('#server-logo-data').val() || '',
      printDateIso: $('#report-sig-date').val() || new Date().toISOString().slice(0, 10),
      signatory: {
        kota: $('#report-sig-kota').val().trim(),
        jabatan_baris: $('#report-sig-jabatan').val().trim(),
        nama_pejabat: $('#report-sig-nama').val().trim(),
        pangkat_pejabat: $('#report-sig-pangkat').val().trim(),
        nip_pejabat: $('#report-sig-nip').val().trim()
      }
    });
    if (out && out.success) {
      Swal.fire({
        toast: true,
        position: 'top-end',
        icon: 'success',
        title: 'PDF Laporan Resmi diunduh (' + out.count + ' pegawai)',
        showConfirmButton: false,
        timer: 2600
      });
    } else {
      Swal.fire('Gagal Membuat PDF', (out && out.message) || 'Terjadi kesalahan.', 'error');
    }
  });

  $('#modalOfficialReport').on('hide.bs.modal', function () {
    if (document.activeElement && this.contains(document.activeElement) && typeof document.activeElement.blur === 'function') {
      document.activeElement.blur();
    }
  });
});
