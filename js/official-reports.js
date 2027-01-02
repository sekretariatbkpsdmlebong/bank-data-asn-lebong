/**
 * ============================================================================
 * OFFICIAL-REPORTS.JS — MESIN 4 LAPORAN NOMINATIF RESMI BKPSDM KAB. LEBONG
 * ============================================================================
 * Mendukung DUK PNS (PP 15/1979), Proyeksi KGB, Proyeksi KP (12 Periode
 * PerBKN 4/2025), dan Proyeksi Pensiun BUP berbasis SSOT BknRulesEngine.
 */
(function (globalScope) {
  "use strict";

  var DEFAULT_SIGNATORY = {
    kota: "Tubei",
    jabatan_baris: "KEPALA BKPSDM KABUPATEN LEBONG",
    nama_pejabat: "A. ROPIK, S.Sos",
    pangkat_pejabat: "",
    nip_pejabat: "197905262011011001"
  };

  var MONTH_NAMES_ID = [
    "Januari", "Februari", "Maret", "April", "Mei", "Juni",
    "Juli", "Agustus", "September", "Oktober", "November", "Desember"
  ];

  function parseIsoDateKey_(raw) {
    var s = String(raw == null ? "" : raw).trim();
    if (!s || s === "-") return "";
    if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
    if (/^\d{4}\/\d{1,2}\/\d{1,2}/.test(s)) {
      var p1 = s.split("/");
      return p1[0] + "-" + String(p1[1]).padStart(2, "0") + "-" + String(p1[2]).padStart(2, "0");
    }
    if (/^\d{1,2}[-/]\d{1,2}[-/]\d{4}$/.test(s)) {
      var p2 = s.split(/[-/]/);
      return p2[2] + "-" + String(p2[1]).padStart(2, "0") + "-" + String(p2[0]).padStart(2, "0");
    }
    return "";
  }

  function isPppkRow_(item) {
    var st = String((item && item.status_pegawai) || "").toUpperCase();
    if (st.indexOf("PPPK") !== -1) return true;
    var gol = String((item && item.pangkat_golongan) || "").toUpperCase();
    if (gol.indexOf("GOLONGAN") !== -1 && gol.indexOf("/") === -1) return true;
    return false;
  }

  function isCpnsRow_(item) {
    var st = String((item && item.status_pegawai) || "").toUpperCase().trim();
    return st === "CPNS" || st.indexOf("CALON PNS") !== -1;
  }

  function getEducationWeight_(pendidikan) {
    var p = String(pendidikan || "").toUpperCase();
    if (p.indexOf("S-3") !== -1 || p.indexOf("S3") !== -1 || p.indexOf("DOKTOR") !== -1) return 9;
    if (p.indexOf("S-2") !== -1 || p.indexOf("S2") !== -1 || p.indexOf("MAGISTER") !== -1 || p.indexOf("SPESIALIS") !== -1) return 8;
    if (p.indexOf("S-1") !== -1 || p.indexOf("S1") !== -1 || p.indexOf("D-IV") !== -1 || p.indexOf("D4") !== -1 || p.indexOf("SARJANA") !== -1 || p.indexOf("PROFESI") !== -1) return 7;
    if (p.indexOf("D-III") !== -1 || p.indexOf("D3") !== -1 || p.indexOf("DIPLOMA III") !== -1) return 6;
    if (p.indexOf("D-II") !== -1 || p.indexOf("D2") !== -1) return 5;
    if (p.indexOf("D-I") !== -1 || p.indexOf("D1") !== -1) return 4;
    if (p.indexOf("SMA") !== -1 || p.indexOf("SMK") !== -1 || p.indexOf("SLTA") !== -1 || p.indexOf("MA") !== -1) return 3;
    if (p.indexOf("SMP") !== -1 || p.indexOf("SLTP") !== -1) return 2;
    if (p.indexOf("SD") !== -1) return 1;
    return 0;
  }

  function getPositionWeight_(eselon, jabatan) {
    var es = String(eselon || "").toUpperCase().trim();
    var jab = String(jabatan || "").toUpperCase();
    var esScores = {
      "I.A": 900, "I.B": 880,
      "II.A": 800, "II.B": 780,
      "III.A": 700, "III.B": 680,
      "IV.A": 600, "IV.B": 580,
      "V.A": 500, "V.B": 480
    };
    var keys = Object.keys(esScores);
    for (var i = 0; i < keys.length; i++) {
      if (es.indexOf(keys[i]) === 0 || es.indexOf("ESELON " + keys[i]) !== -1) {
        return esScores[keys[i]];
      }
    }
    if (jab.indexOf("UTAMA") !== -1 || jab.indexOf("PROFESOR") !== -1) return 450;
    if (jab.indexOf("MADYA") !== -1) return 430;
    if (jab.indexOf("MUDA") !== -1) return 410;
    if (jab.indexOf("PERTAMA") !== -1 || es.indexOf("JFT") !== -1) return 390;
    if (jab.indexOf("PENYELIA") !== -1) return 350;
    if (jab.indexOf("MAHIR") !== -1 || jab.indexOf("LANJUTAN") !== -1) return 330;
    if (jab.indexOf("TERAMPIL") !== -1) return 310;
    if (jab.indexOf("PEMULA") !== -1) return 290;
    return 200;
  }

  function getEffectiveTmtPangkat_(item) {
    var cf = (item && item.custom_fields) || {};
    var direct = parseIsoDateKey_(cf.tmt_pangkat_terakhir);
    if (direct) return direct;
    var skPns = parseIsoDateKey_(item && item.tgl_sk_pns);
    if (skPns) return skPns;
    var skCpns = parseIsoDateKey_(item && item.tgl_sk_cpns);
    if (skCpns) return skCpns;
    var digits = String((item && item.nip) || "").replace(/\D/g, "");
    if (digits.length >= 14) {
      return digits.slice(8, 12) + "-" + digits.slice(12, 14) + "-01";
    }
    return "9999-99-99";
  }

  function getBirthDateKey_(item) {
    var digits = String((item && item.nip) || "").replace(/\D/g, "");
    if (digits.length >= 8) {
      return digits.slice(0, 4) + "-" + digits.slice(4, 6) + "-" + digits.slice(6, 8);
    }
    return "9999-99-99";
  }

  function getRankOrder_(item) {
    if (globalScope.BknRulesEngine && typeof globalScope.BknRulesEngine.parseGolonganInfo === "function") {
      var info = globalScope.BknRulesEngine.parseGolonganInfo(item && item.pangkat_golongan, item && item.status_pegawai);
      if (info && info.valid && typeof info.rankOrder === "number") {
        return info.rankOrder;
      }
    }
    var m = String((item && item.pangkat_golongan) || "").toUpperCase().match(/(IV|III|II|I)\s*\/\s*([A-E])/);
    if (!m) return -1;
    var order = ["I/A", "I/B", "I/C", "I/D", "II/A", "II/B", "II/C", "II/D", "III/A", "III/B", "III/C", "III/D", "IV/A", "IV/B", "IV/C", "IV/D", "IV/E"];
    return order.indexOf(m[1] + "/" + m[2]);
  }

  function parseAllowedOpds_(user) {
    if (!user) return [];
    if (typeof globalScope.parseOpdAccessList === "function") {
      return globalScope.parseOpdAccessList(user.opd_list || user.opd_akses);
    }
    if (Array.isArray(user.opd_list)) return user.opd_list.filter(Boolean);
    return String(user.opd_akses || "").split("||").map(function (s) { return s.trim(); }).filter(Boolean);
  }

  /**
   * Menyaring daftar ASN berdasarkan cakupan RBAC pengguna dan filter OPD pilihan.
   * Operator OPD tidak dapat melampaui OPD kewenangannya meskipun memilih OPD lain.
   */
  function filterAsnByReportScope(asnList, user, selectedOpd) {
    var list = Array.isArray(asnList) ? asnList : [];
    var chosen = String(selectedOpd || "").trim();
    var chosenLow = chosen.toLowerCase();
    var isOp = Boolean(user && String(user.role || "").toLowerCase() === "operator_opd");

    if (isOp) {
      var allowed = parseAllowedOpds_(user).map(function (o) { return o.toLowerCase(); });
      if (allowed.length === 0) return [];
      var restrictSingle = chosenLow && allowed.indexOf(chosenLow) !== -1;
      return list.filter(function (item) {
        var opdLow = String((item && item.opd) || "").trim().toLowerCase();
        if (!opdLow || allowed.indexOf(opdLow) === -1) return false;
        return restrictSingle ? opdLow === chosenLow : true;
      });
    }

    if (!chosenLow) return list.slice();
    return list.filter(function (item) {
      return String((item && item.opd) || "").trim().toLowerCase() === chosenLow;
    });
  }

  function matchesMonthFilter_(isoDate, monthFilter) {
    if (!isoDate || isoDate.length < 7) return false;
    var mf = String(monthFilter == null ? "ALL" : monthFilter).trim().toUpperCase();
    if (!mf || mf === "ALL") return true;
    var m = parseInt(isoDate.slice(5, 7), 10);
    if (isNaN(m)) return false;
    if (mf === "SEM1") return m >= 1 && m <= 6;
    if (mf === "SEM2") return m >= 7 && m <= 12;
    return m === parseInt(mf, 10);
  }

  function formatIsoHumanId_(isoDate) {
    var s = parseIsoDateKey_(isoDate);
    if (!s) return "-";
    var parts = s.split("-");
    var y = parts[0];
    var mIdx = parseInt(parts[1], 10) - 1;
    var d = parseInt(parts[2], 10);
    return d + " " + (MONTH_NAMES_ID[mIdx] || parts[1]) + " " + y;
  }

  function sortNominativeEntries_(entries, dateKeyProp) {
    entries.sort(function (a, b) {
      var cmpDate = String(a[dateKeyProp] || "").localeCompare(String(b[dateKeyProp] || ""));
      if (cmpDate !== 0) return cmpDate;
      var cmpOpd = String((a.item && a.item.opd) || "").localeCompare(String((b.item && b.item.opd) || ""), "id");
      if (cmpOpd !== 0) return cmpOpd;
      var cmpRank = (b.rankOrder || -1) - (a.rankOrder || -1);
      if (cmpRank !== 0) return cmpRank;
      return String((a.item && a.item.nama) || "").localeCompare(String((b.item && b.item.nama) || ""), "id");
    });
    return entries;
  }

  /**
   * 1. Daftar Urut Kepangkatan (DUK) PNS sesuai kaidah PP No. 15 Tahun 1979
   */
  function buildDukDataset(asnList, opts) {
    var list = Array.isArray(asnList) ? asnList : [];
    var cfg = opts || {};
    var includeCpns = cfg.includeCpns !== false;
    var refDate = cfg.refDate instanceof Date ? cfg.refDate : new Date();
    var hasEngine = Boolean(globalScope.BknRulesEngine && typeof globalScope.BknRulesEngine.calculateKgbProjection === "function");

    var rows = [];
    for (var i = 0; i < list.length; i++) {
      var item = list[i];
      if (!item || isPppkRow_(item)) continue;
      var isCpns = isCpnsRow_(item);
      if (isCpns && !includeCpns) continue;

      var cf = item.custom_fields || {};
      var kgb = hasEngine ? globalScope.BknRulesEngine.calculateKgbProjection(item, refDate) : { years: 0, months: 0, text: "-" };
      var mkgMonths = ((Number(kgb.years) || 0) * 12) + (Number(kgb.months) || 0);

      rows.push({
        item: item,
        rankOrder: getRankOrder_(item),
        statusWeight: isCpns ? 0 : 1,
        tmtPangkatKey: getEffectiveTmtPangkat_(item),
        posWeight: getPositionWeight_(item.eselon, item.jabatan),
        tmtJabatanKey: parseIsoDateKey_(cf.tmt_jabatan_terakhir) || "9999-99-99",
        mkgMonths: mkgMonths,
        mkgText: kgb.text || "-",
        eduWeight: getEducationWeight_(item.pendidikan),
        birthKey: getBirthDateKey_(item),
        nipKey: String(item.nip || "").replace(/\D/g, "")
      });
    }

    rows.sort(function (a, b) {
      if (b.rankOrder !== a.rankOrder) return b.rankOrder - a.rankOrder;
      if (b.statusWeight !== a.statusWeight) return b.statusWeight - a.statusWeight;
      var cmpPkt = a.tmtPangkatKey.localeCompare(b.tmtPangkatKey);
      if (cmpPkt !== 0) return cmpPkt;
      if (b.posWeight !== a.posWeight) return b.posWeight - a.posWeight;
      var cmpJab = a.tmtJabatanKey.localeCompare(b.tmtJabatanKey);
      if (cmpJab !== 0) return cmpJab;
      if (b.mkgMonths !== a.mkgMonths) return b.mkgMonths - a.mkgMonths;
      if (b.eduWeight !== a.eduWeight) return b.eduWeight - a.eduWeight;
      var cmpBirth = a.birthKey.localeCompare(b.birthKey);
      if (cmpBirth !== 0) return cmpBirth;
      return a.nipKey.localeCompare(b.nipKey);
    });

    return rows;
  }

  /**
   * 2. Daftar Nominatif Proyeksi Kenaikan Gaji Berkala (KGB)
   */
  function buildKgbNominativeDataset(asnList, opts) {
    var list = Array.isArray(asnList) ? asnList : [];
    var cfg = opts || {};
    var targetYear = cfg.year ? String(cfg.year).trim() : "";
    var monthFilter = cfg.monthFilter || "ALL";
    var refDate = cfg.refDate instanceof Date ? cfg.refDate : new Date();
    if (!globalScope.BknRulesEngine || typeof globalScope.BknRulesEngine.calculateKgbProjection !== "function") {
      return [];
    }

    var out = [];
    for (var i = 0; i < list.length; i++) {
      var item = list[i];
      if (!item) continue;
      var kgb = globalScope.BknRulesEngine.calculateKgbProjection(item, refDate);
      if (!kgb || kgb.isMaxMkg || !kgb.nextKgbIso) continue;
      if (targetYear && kgb.nextKgbIso.slice(0, 4) !== targetYear) continue;
      if (!matchesMonthFilter_(kgb.nextKgbIso, monthFilter)) continue;

      out.push({
        item: item,
        rankOrder: getRankOrder_(item),
        nextKgbIso: kgb.nextKgbIso,
        nextKgbDate: kgb.nextKgbDate || formatIsoHumanId_(kgb.nextKgbIso),
        mkgText: kgb.text || "-",
        nextMkgYears: kgb.nextMkgYears,
        spkgbDeadlineText: kgb.spkgbDeadlineText || formatIsoHumanId_(kgb.spkgbDeadlineIso),
        isEstimated: Boolean(kgb.isEstimated),
        notes: Array.isArray(kgb.notes) ? kgb.notes.slice() : []
      });
    }

    return sortNominativeEntries_(out, "nextKgbIso");
  }

  /**
   * 3. Daftar Nominatif Proyeksi Kenaikan Pangkat (KP - 12 Periode PerBKN 4/2025)
   */
  function buildKpNominativeDataset(asnList, opts) {
    var list = Array.isArray(asnList) ? asnList : [];
    var cfg = opts || {};
    var targetYear = cfg.year ? String(cfg.year).trim() : "";
    var monthFilter = cfg.monthFilter || "ALL";
    var refDate = cfg.refDate instanceof Date ? cfg.refDate : new Date();
    if (!globalScope.BknRulesEngine || typeof globalScope.BknRulesEngine.calculateKpEligibility !== "function") {
      return [];
    }

    var out = [];
    for (var i = 0; i < list.length; i++) {
      var item = list[i];
      if (!item || isPppkRow_(item)) continue;
      var kp = globalScope.BknRulesEngine.calculateKpEligibility(item, refDate);
      if (!kp || !kp.applicable || kp.isPeakRank || !kp.nextKpIso) continue;
      if (targetYear && kp.nextKpIso.slice(0, 4) !== targetYear) continue;
      if (!matchesMonthFilter_(kp.nextKpIso, monthFilter)) continue;

      out.push({
        item: item,
        rankOrder: getRankOrder_(item),
        tmtPangkatLama: getEffectiveTmtPangkat_(item),
        nextKpIso: kp.nextKpIso,
        nextKpText: kp.nextKpText || formatIsoHumanId_(kp.nextKpIso),
        nextGolongan: kp.nextGolongan || "-",
        kpMode: kp.kpMode || "reguler",
        siasnWindowText: kp.siasnWindow ? kp.siasnWindow.windowText : "-",
        isEstimated: Boolean(kp.isEstimated),
        notes: Array.isArray(kp.notes) ? kp.notes.slice() : []
      });
    }

    return sortNominativeEntries_(out, "nextKpIso");
  }

  /**
   * 4. Daftar Nominatif Proyeksi Pensiun BUP (Mengecualikan PPPK)
   */
  function buildBupNominativeDataset(asnList, opts) {
    var list = Array.isArray(asnList) ? asnList : [];
    var cfg = opts || {};
    var curYear = new Date().getFullYear();
    var startYear = parseInt(cfg.startYear || curYear, 10);
    var endYear = parseInt(cfg.endYear || (curYear + 2), 10);
    if (endYear < startYear) endYear = startYear;
    var refDate = cfg.refDate instanceof Date ? cfg.refDate : new Date();
    if (!globalScope.BknRulesEngine || typeof globalScope.BknRulesEngine.calculatePensiunProjection !== "function") {
      return [];
    }

    var out = [];
    for (var i = 0; i < list.length; i++) {
      var item = list[i];
      if (!item || isPppkRow_(item)) continue;
      var pen = globalScope.BknRulesEngine.calculatePensiunProjection(item, refDate);
      if (!pen || !pen.applicable || pen.isPppk || !pen.tmtPensiunIso) continue;
      var tmtY = parseInt(pen.tmtPensiunIso.slice(0, 4), 10);
      if (isNaN(tmtY) || tmtY < startYear || tmtY > endYear) continue;

      out.push({
        item: item,
        rankOrder: getRankOrder_(item),
        birthIso: getBirthDateKey_(item),
        bupAge: pen.bupAge,
        tmtPensiunIso: pen.tmtPensiunIso,
        tmtPensiunText: pen.tmtPensiunText || formatIsoHumanId_(pen.tmtPensiunIso),
        sopStage: pen.sopStage || "Aktif",
        kpPengabdianEligible: Boolean(pen.kpPengabdianEligible),
        dpcpStartText: pen.dpcpStartText || "-"
      });
    }

    return sortNominativeEntries_(out, "tmtPensiunIso");
  }

  function formatKpModeLabel_(mode) {
    var m = String(mode || "");
    if (m === "struktural_bawah_jenjang") return "Struktural (Bawah Jenjang)";
    if (m === "struktural_standar") return "Struktural";
    if (m === "fungsional") return "Fungsional (AK Konversi)";
    if (m === "penyesuaian_ijazah") return "Penyesuaian Ijazah";
    return "Reguler";
  }

  function drawOfficialLetterhead_(doc, pageW, logoBase64, titleText, subtitleText) {
    var hasLogo = false;
    if (logoBase64 && String(logoBase64).indexOf("data:image") === 0) {
      try {
        var fmt = (logoBase64.indexOf("image/jpeg") !== -1 || logoBase64.indexOf("image/jpg") !== -1) ? "JPEG" : "PNG";
        doc.addImage(logoBase64, fmt, 14, 7.5, 16.5, 19.5);
        hasLogo = true;
      } catch (e) {
        hasLogo = false;
      }
    }

    var centerX = hasLogo ? ((14 + 16.5 + (pageW - 14)) / 2) : (pageW / 2);
    doc.setTextColor(15, 23, 42);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12.5);
    doc.text("PEMERINTAH KABUPATEN LEBONG", centerX, 12.5, { align: "center" });
    doc.setFontSize(11);
    doc.text("BADAN KEPEGAWAIAN DAN PENGEMBANGAN SUMBER DAYA MANUSIA", centerX, 17.5, { align: "center" });
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.text("Jln. Raya Komplek Perkantoran Jalur Dua, Tubei, Kabupaten Lebong, Bengkulu", centerX, 22, { align: "center" });

    doc.setDrawColor(30, 41, 59);
    doc.setLineWidth(0.85);
    doc.line(14, 27.5, pageW - 14, 27.5);
    doc.setLineWidth(0.25);
    doc.line(14, 28.5, pageW - 14, 28.5);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(10.5);
    doc.text(titleText, pageW / 2, 34.5, { align: "center" });
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.2);
    doc.text(subtitleText, pageW / 2, 39, { align: "center" });
  }

  function drawOfficialSignatureBlock_(doc, signatory, printDateIso) {
    var pageW = doc.internal.pageSize.getWidth();
    var pageH = doc.internal.pageSize.getHeight();
    var startY = (doc.lastAutoTable && doc.lastAutoTable.finalY ? doc.lastAutoTable.finalY : 50) + 9;
    if (startY > pageH - 44) {
      doc.addPage();
      startY = 22;
    }

    var sig = Object.assign({}, DEFAULT_SIGNATORY, signatory || {});
    var signCenterX = pageW - 56;
    var tglText = printDateIso ? formatIsoHumanId_(printDateIso) : formatIsoHumanId_(new Date().toISOString().slice(0, 10));

    doc.setTextColor(15, 23, 42);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.8);
    doc.text((sig.kota || "Tubei") + ", " + tglText, signCenterX, startY, { align: "center" });
    doc.setFont("helvetica", "bold");
    doc.text(sig.jabatan_baris || DEFAULT_SIGNATORY.jabatan_baris, signCenterX, startY + 5, { align: "center" });

    var nameY = startY + 25;
    doc.text(sig.nama_pejabat || DEFAULT_SIGNATORY.nama_pejabat, signCenterX, nameY, { align: "center" });
    var nameW = Math.min(72, Math.max(36, doc.getTextWidth(sig.nama_pejabat || DEFAULT_SIGNATORY.nama_pejabat) + 4));
    doc.setLineWidth(0.3);
    doc.line(signCenterX - nameW / 2, nameY + 1, signCenterX + nameW / 2, nameY + 1);

    var nextLineY = nameY + 5;
    doc.setFont("helvetica", "normal");
    if (sig.pangkat_pejabat) {
      doc.text(sig.pangkat_pejabat, signCenterX, nextLineY, { align: "center" });
      nextLineY += 4.3;
    }
    doc.text("NIP. " + (sig.nip_pejabat || DEFAULT_SIGNATORY.nip_pejabat), signCenterX, nextLineY, { align: "center" });
  }

  /**
   * Merender & mengunduh PDF Laporan Resmi BKPSDM via jsPDF + autoTable
   */
  function generateOfficialReportPdf(opts) {
    var cfg = opts || {};
    var type = cfg.reportType || "duk";
    var orientation = cfg.orientation === "portrait" ? "portrait" : "landscape";
    var rows = Array.isArray(cfg.dataset) ? cfg.dataset : [];
    if (rows.length === 0) {
      return { success: false, message: "Tidak ada data pegawai yang memenuhi kriteria laporan saat ini." };
    }
    if (!globalScope.jspdf || !globalScope.jspdf.jsPDF) {
      return { success: false, message: "Library jsPDF belum termuat." };
    }

    var jsPDF = globalScope.jspdf.jsPDF;
    var doc = new jsPDF({ orientation: orientation, unit: "mm", format: "a4" });
    var pageW = doc.internal.pageSize.getWidth();
    var scopeLabel = cfg.scopeLabel || "Pemerintah Kabupaten Lebong";

    var title = "";
    var subtitle = "";
    var head = [];
    var body = [];

    if (type === "duk") {
      title = "DAFTAR URUT KEPANGKATAN (DUK) PEGAWAI NEGERI SIPIL";
      subtitle = "Unit Kerja: " + scopeLabel + " | Sesuai Kaidah PP No. 15 Tahun 1979 | Total: " + rows.length + " Pegawai";
      head = [["No", "Nama Pegawai / NIP", "Pangkat / Gol. & TMT", "Jabatan / Eselon", "MKG", "Pendidikan", "Tgl Lahir", "Unit Kerja", "Status"]];
      body = rows.map(function (r, idx) {
        var it = r.item || {};
        return [
          idx + 1,
          (it.nama || "-") + "\nNIP. " + (it.nip || "-"),
          (it.pangkat_golongan || "-") + "\nTMT: " + (r.tmtPangkatKey !== "9999-99-99" ? r.tmtPangkatKey : "-"),
          (it.jabatan || "-") + "\n(" + (it.eselon || "-") + ")",
          r.mkgText || "-",
          it.pendidikan || "-",
          r.birthKey !== "9999-99-99" ? r.birthKey : "-",
          it.opd || "-",
          it.status_pegawai || "PNS"
        ];
      });
    } else if (type === "kgb") {
      title = "DAFTAR NOMINATIF PROYEKSI KENAIKAN GAJI BERKALA (KGB)";
      subtitle = "Unit Kerja: " + scopeLabel + " | Periode: " + (cfg.periodLabel || "-") + " | Total: " + rows.length + " Pegawai";
      head = [["No", "Nama Pegawai / NIP", "Status", "Pangkat / Gol.", "Jabatan & OPD", "MKG Lama", "MKG Baru", "TMT KGB Berikutnya", "Batas SPKGB (H-2 Bln)"]];
      body = rows.map(function (r, idx) {
        var it = r.item || {};
        return [
          idx + 1,
          (it.nama || "-") + "\nNIP. " + (it.nip || "-"),
          it.status_pegawai || "PNS",
          it.pangkat_golongan || "-",
          (it.jabatan || "-") + "\n" + (it.opd || "-"),
          r.mkgText || "-",
          r.nextMkgYears != null ? (r.nextMkgYears + " Thn") : "-",
          r.nextKgbDate + (r.isEstimated ? "\n(Estimasi)" : ""),
          r.spkgbDeadlineText || "-"
        ];
      });
    } else if (type === "kp") {
      title = "DAFTAR NOMINATIF PROYEKSI KENAIKAN PANGKAT (12 PERIODE PERBKN 4/2025)";
      subtitle = "Unit Kerja: " + scopeLabel + " | Periode: " + (cfg.periodLabel || "-") + " | Total: " + rows.length + " PNS";
      head = [["No", "Nama Pegawai / NIP", "Jabatan & OPD", "Gol. Lama & TMT", "Proyeksi Gol. Baru", "Skema KP", "TMT KP", "Jendela SIASN", "Catatan"]];
      body = rows.map(function (r, idx) {
        var it = r.item || {};
        return [
          idx + 1,
          (it.nama || "-") + "\nNIP. " + (it.nip || "-"),
          (it.jabatan || "-") + "\n" + (it.opd || "-"),
          (it.pangkat_golongan || "-") + "\nTMT: " + (r.tmtPangkatLama !== "9999-99-99" ? r.tmtPangkatLama : "-"),
          r.nextGolongan || "-",
          formatKpModeLabel_(r.kpMode),
          r.nextKpText + (r.isEstimated ? "\n(Estimasi)" : ""),
          r.siasnWindowText || "-",
          (r.notes && r.notes.length ? r.notes.join("; ") : "-")
        ];
      });
    } else {
      title = "DAFTAR NOMINATIF PROYEKSI PENSIUN BATAS USIA PENSIUN (BUP)";
      subtitle = "Unit Kerja: " + scopeLabel + " | Rentang Tahun: " + (cfg.periodLabel || "-") + " | Total: " + rows.length + " PNS";
      head = [["No", "Nama Pegawai / NIP", "Tgl Lahir", "Jabatan & Eselon", "Pangkat / Gol.", "Unit Kerja (OPD)", "BUP", "TMT Pensiun", "Tahap SOP / KP Pengabdian"]];
      body = rows.map(function (r, idx) {
        var it = r.item || {};
        return [
          idx + 1,
          (it.nama || "-") + "\nNIP. " + (it.nip || "-"),
          r.birthIso !== "9999-99-99" ? r.birthIso : "-",
          (it.jabatan || "-") + "\n(" + (it.eselon || "-") + ")",
          it.pangkat_golongan || "-",
          it.opd || "-",
          (r.bupAge || "-") + " Thn",
          r.tmtPensiunText || "-",
          (r.sopStage || "Aktif") + (r.kpPengabdianEligible ? "\n(Layak KP Pengabdian)" : "")
        ];
      });
    }

    drawOfficialLetterhead_(doc, pageW, cfg.logoBase64 || "", title, subtitle);

    doc.autoTable({
      startY: 42.5,
      head: head,
      body: body,
      theme: "grid",
      showHead: "everyPage",
      styles: {
        fontSize: orientation === "portrait" ? 6.6 : 7.4,
        cellPadding: orientation === "portrait" ? 1.3 : 1.7,
        valign: "middle",
        textColor: [15, 23, 42]
      },
      headStyles: {
        fillColor: [15, 92, 86],
        textColor: 255,
        fontStyle: "bold",
        halign: "center"
      },
      columnStyles: {
        0: { halign: "center", cellWidth: 8 }
      },
      didDrawPage: function (data) {
        var pageCount = doc.internal.getNumberOfPages();
        doc.setFont("helvetica", "normal");
        doc.setFontSize(7.5);
        doc.setTextColor(100, 116, 139);
        doc.text(
          "Sistem Informasi Bank Data ASN - BKPSDM Kabupaten Lebong | Halaman " + data.pageNumber + " dari " + pageCount,
          pageW / 2,
          doc.internal.pageSize.getHeight() - 7,
          { align: "center" }
        );
      }
    });

    drawOfficialSignatureBlock_(doc, cfg.signatory, cfg.printDateIso);

    var slug = String(type || "laporan").toUpperCase();
    var fileName = "Laporan_" + slug + "_BKPSDM_Lebong_" + new Date().toISOString().slice(0, 10) + ".pdf";
    var blob = doc.output("blob");
    if (typeof globalScope.saveBlobCompat === "function") {
      globalScope.saveBlobCompat(blob, fileName);
    } else {
      doc.save(fileName);
    }
    return { success: true, fileName: fileName, count: rows.length };
  }

  globalScope.OfficialReports = {
    DEFAULT_SIGNATORY: DEFAULT_SIGNATORY,
    filterAsnByReportScope: filterAsnByReportScope,
    buildDukDataset: buildDukDataset,
    buildKgbNominativeDataset: buildKgbNominativeDataset,
    buildKpNominativeDataset: buildKpNominativeDataset,
    buildBupNominativeDataset: buildBupNominativeDataset,
    generateOfficialReportPdf: generateOfficialReportPdf
  };
})(typeof window !== "undefined" ? window : globalThis);
