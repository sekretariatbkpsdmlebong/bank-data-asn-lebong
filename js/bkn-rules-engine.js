/**
 * AUTO-GENERATED FROM doc/*.md BY scripts/sync_bkn_rules.js - DO NOT EDIT MANUALLY.
 * Single Source of Truth: doc/9box.md, doc/berkala.md, doc/kenaikanpangkat.md, doc/pensiun.md
 * Rules SHA-256: 5b3d3477c9a173d548fb51ec76eef0531c7cd7fc06d128b8261052c96222f735
 */
(function (globalScope) {
  var SHARED_BKN_RULES = {
    "meta": {
      "version": "2.8-doc-ssot",
      "rulesHash": "5b3d3477c9a173d548fb51ec76eef0531c7cd7fc06d128b8261052c96222f735",
      "sources": [
        "doc/9box.md",
        "doc/berkala.md",
        "doc/kenaikanpangkat.md",
        "doc/pensiun.md"
      ]
    },
    "kgbCycleYears": 2,
    "kpCycleYears": 4,
    "alertDaruratDays": 30,
    "alertSiagaDays": 60,
    "alertWaspadaDays": 90,
    "bupWarningYears": 2,
    "bupDefault": 58,
    "bupJpt": 60,
    "bupJfMadya": 60,
    "bupJfUtama": 65,
    "bupGuru": 60,
    "bupDosen": 65,
    "bupProfesor": 70,
    "bupGuruDosen": 60,
    "nineBox": {
      "domain": "nine_box",
      "regulation": "PermenPANRB No. 3 Tahun 2020 jo. PermenPANRB No. 20 Tahun 2025",
      "minCandidateRatio": 3,
      "postPlacementEvalYears": 3,
      "axes": {
        "y": "KINERJA",
        "x": "POTENSIAL",
        "kinerjaOrderBottomUp": [
          "Di Bawah Ekspektasi",
          "Sesuai Ekspektasi",
          "Di Atas Ekspektasi"
        ],
        "potensialOrderLeftRight": [
          "Rendah",
          "Menengah",
          "Tinggi"
        ]
      },
      "predikatMap": {
        "Sangat Baik": "Di Atas Ekspektasi",
        "Baik": "Sesuai Ekspektasi",
        "Butuh Perbaikan": "Di Bawah Ekspektasi",
        "Kurang": "Di Bawah Ekspektasi",
        "Sangat Kurang": "Di Bawah Ekspektasi"
      },
      "matrix": {
        "Di Atas Ekspektasi": {
          "Rendah": 4,
          "Menengah": 7,
          "Tinggi": 9
        },
        "Sesuai Ekspektasi": {
          "Rendah": 2,
          "Menengah": 5,
          "Tinggi": 8
        },
        "Di Bawah Ekspektasi": {
          "Rendah": 1,
          "Menengah": 3,
          "Tinggi": 6
        }
      },
      "boxes": {
        "1": {
          "box": 1,
          "kinerja": "Di Bawah Ekspektasi",
          "potensial": "Rendah",
          "shortName": "Evaluasi & Pembinaan Disiplin",
          "canonicalLabel": "Box 1 - Evaluasi & Pembinaan Disiplin (Kinerja Di Bawah Ekspektasi, Potensial Rendah)",
          "successionStatus": "Non-Suksesi (Tindak Lanjut Disiplin/Evaluasi)",
          "zone": "non_suksesi_pembinaan",
          "isSuccessionAgency": false,
          "isSuccessionNational": false,
          "recommendations": [
            "Diproses sesuai ketentuan peraturan perundang-undangan (evaluasi kinerja, pembinaan disiplin, hingga pemberhentian sesuai aturan kepegawaian yang berlaku)."
          ]
        },
        "2": {
          "box": 2,
          "kinerja": "Sesuai Ekspektasi",
          "potensial": "Rendah",
          "shortName": "Perlu Peningkatan Kompetensi",
          "canonicalLabel": "Box 2 - Perlu Peningkatan Kompetensi (Kinerja Sesuai Ekspektasi, Potensial Rendah)",
          "successionStatus": "Non-Suksesi (Perlu Peningkatan Kompetensi)",
          "zone": "non_suksesi_pembinaan",
          "isSuccessionAgency": false,
          "isSuccessionNational": false,
          "recommendations": [
            "Bimbingan kinerja.",
            "Pengembangan kompetensi.",
            "Penempatan yang sesuai."
          ]
        },
        "3": {
          "box": 3,
          "kinerja": "Di Bawah Ekspektasi",
          "potensial": "Menengah",
          "shortName": "Perlu Perbaikan Kinerja",
          "canonicalLabel": "Box 3 - Perlu Perbaikan Kinerja & Kompetensi (Kinerja Di Bawah Ekspektasi, Potensial Menengah)",
          "successionStatus": "Non-Suksesi (Perlu Perbaikan Kinerja & Kompetensi)",
          "zone": "non_suksesi_pembinaan",
          "isSuccessionAgency": false,
          "isSuccessionNational": false,
          "recommendations": [
            "Bimbingan kinerja.",
            "Konseling kinerja.",
            "Pengembangan kompetensi.",
            "Penempatan yang sesuai."
          ]
        },
        "4": {
          "box": 4,
          "kinerja": "Di Atas Ekspektasi",
          "potensial": "Rendah",
          "shortName": "Spesialis / Kontributor Kinerja",
          "canonicalLabel": "Box 4 - Spesialis / Kontributor Kinerja (Kinerja Di Atas Ekspektasi, Potensial Rendah)",
          "successionStatus": "Non-Suksesi (Spesialis/Kontributor Kinerja)",
          "zone": "non_suksesi_penopang",
          "isSuccessionAgency": false,
          "isSuccessionNational": false,
          "recommendations": [
            "Rotasi jabatan.",
            "Pengembangan kompetensi dan pengembangan potensi."
          ]
        },
        "5": {
          "box": 5,
          "kinerja": "Sesuai Ekspektasi",
          "potensial": "Menengah",
          "shortName": "Tulang Punggung Operasional",
          "canonicalLabel": "Box 5 - Tulang Punggung Operasional (Kinerja Sesuai Ekspektasi, Potensial Menengah)",
          "successionStatus": "Non-Suksesi (Tulang Punggung Operasional)",
          "zone": "non_suksesi_penopang",
          "isSuccessionAgency": false,
          "isSuccessionNational": false,
          "recommendations": [
            "Penempatan yang sesuai.",
            "Bimbingan kinerja.",
            "Pengembangan kompetensi."
          ]
        },
        "6": {
          "box": 6,
          "kinerja": "Di Bawah Ekspektasi",
          "potensial": "Tinggi",
          "shortName": "Prioritas Pembinaan Kinerja",
          "canonicalLabel": "Box 6 - Prioritas Pembinaan Kinerja (Kinerja Di Bawah Ekspektasi, Potensial Tinggi)",
          "successionStatus": "Non-Suksesi (Prioritas Pembinaan Kinerja)",
          "zone": "non_suksesi_penopang",
          "isSuccessionAgency": false,
          "isSuccessionNational": false,
          "recommendations": [
            "Penempatan yang sesuai.",
            "Bimbingan kinerja.",
            "Konseling kinerja."
          ]
        },
        "7": {
          "box": 7,
          "kinerja": "Di Atas Ekspektasi",
          "potensial": "Menengah",
          "shortName": "Suksesi Instansi",
          "canonicalLabel": "Box 7 - Suksesi Instansi (Kinerja Di Atas Ekspektasi, Potensial Menengah)",
          "successionStatus": "Kelompok Rencana Suksesi Instansi",
          "zone": "suksesi_instansi",
          "isSuccessionAgency": true,
          "isSuccessionNational": false,
          "recommendations": [
            "Dipertahankan.",
            "Masuk Kelompok Rencana Suksesi Instansi.",
            "Rotasi jabatan (job rotation) atau pengayaan jabatan (job enrichment).",
            "Pengembangan kompetensi dan tugas belajar."
          ]
        },
        "8": {
          "box": 8,
          "kinerja": "Sesuai Ekspektasi",
          "potensial": "Tinggi",
          "shortName": "Suksesi Instansi",
          "canonicalLabel": "Box 8 - Suksesi Instansi (Kinerja Sesuai Ekspektasi, Potensial Tinggi)",
          "successionStatus": "Kelompok Rencana Suksesi Instansi",
          "zone": "suksesi_instansi",
          "isSuccessionAgency": true,
          "isSuccessionNational": false,
          "recommendations": [
            "Dipertahankan.",
            "Masuk Kelompok Rencana Suksesi Instansi.",
            "Rotasi jabatan (job rotation) atau perluasan jabatan (job enlargement).",
            "Bimbingan kinerja."
          ]
        },
        "9": {
          "box": 9,
          "kinerja": "Di Atas Ekspektasi",
          "potensial": "Tinggi",
          "shortName": "Suksesi Instansi & Nasional",
          "canonicalLabel": "Box 9 - Suksesi Instansi & Nasional (Kinerja Di Atas Ekspektasi, Potensial Tinggi)",
          "successionStatus": "Kelompok Rencana Suksesi Instansi & Nasional",
          "zone": "suksesi_nasional",
          "isSuccessionAgency": true,
          "isSuccessionNational": true,
          "recommendations": [
            "Dipromosikan (dapat ditempatkan secara langsung pada Jabatan Target) dan dipertahankan.",
            "Masuk Kelompok Rencana Suksesi Instansi dan Nasional.",
            "Pemberian penghargaan (reward)."
          ]
        }
      }
    },
    "kgb": {
      "domain": "kgb",
      "regulation": "PP No. 7 Tahun 1977 jo. PP No. 5 Tahun 2024 & PermenPANRB No. 7 Tahun 2023 jo. Perpres No. 11 Tahun 2024",
      "regularCycleYears": 2,
      "firstKgbOneYearException": {
        "pnsGolongan": [
          "II/a"
        ],
        "pppkGolongan": [
          "V"
        ],
        "initialMkgYears": 0,
        "firstStepMkgYears": 1
      },
      "sopDeadlines": {
        "penjagaanMonthsBefore": 3,
        "issuanceMonthsBefore": 2
      },
      "pppkContractMinMonths": {
        "default": 24,
        "golVFirstKgb": 12
      },
      "minSkpPredikat": "Baik",
      "delayCountsFullForNextKgb": true,
      "pnsGolonganRules": {
        "I/a": {
          "pattern": "even",
          "minMkg": 0,
          "maxMkg": 26
        },
        "I/b": {
          "pattern": "odd",
          "minMkg": 3,
          "maxMkg": 27
        },
        "I/c": {
          "pattern": "odd",
          "minMkg": 3,
          "maxMkg": 27
        },
        "I/d": {
          "pattern": "odd",
          "minMkg": 3,
          "maxMkg": 27
        },
        "II/a": {
          "pattern": "zero_to_odd",
          "minMkg": 0,
          "maxMkg": 33
        },
        "II/b": {
          "pattern": "odd",
          "minMkg": 3,
          "maxMkg": 33
        },
        "II/c": {
          "pattern": "odd",
          "minMkg": 3,
          "maxMkg": 33
        },
        "II/d": {
          "pattern": "odd",
          "minMkg": 3,
          "maxMkg": 33
        },
        "III/a": {
          "pattern": "even",
          "minMkg": 0,
          "maxMkg": 32
        },
        "III/b": {
          "pattern": "even",
          "minMkg": 0,
          "maxMkg": 32
        },
        "III/c": {
          "pattern": "even",
          "minMkg": 0,
          "maxMkg": 32
        },
        "III/d": {
          "pattern": "even",
          "minMkg": 0,
          "maxMkg": 32
        },
        "IV/a": {
          "pattern": "even",
          "minMkg": 0,
          "maxMkg": 32
        },
        "IV/b": {
          "pattern": "even",
          "minMkg": 0,
          "maxMkg": 32
        },
        "IV/c": {
          "pattern": "even",
          "minMkg": 0,
          "maxMkg": 32
        },
        "IV/d": {
          "pattern": "even",
          "minMkg": 0,
          "maxMkg": 32
        },
        "IV/e": {
          "pattern": "even",
          "minMkg": 0,
          "maxMkg": 32
        }
      },
      "pppkGolonganRules": {
        "I": {
          "pattern": "even",
          "minMkg": 0,
          "maxMkg": 26
        },
        "II": {
          "pattern": "odd",
          "minMkg": 3,
          "maxMkg": 27
        },
        "III": {
          "pattern": "odd",
          "minMkg": 3,
          "maxMkg": 27
        },
        "IV": {
          "pattern": "odd",
          "minMkg": 3,
          "maxMkg": 27
        },
        "V": {
          "pattern": "zero_to_odd",
          "minMkg": 0,
          "maxMkg": 33
        },
        "VI": {
          "pattern": "odd",
          "minMkg": 3,
          "maxMkg": 33
        },
        "VII": {
          "pattern": "odd",
          "minMkg": 3,
          "maxMkg": 33
        },
        "VIII": {
          "pattern": "odd",
          "minMkg": 3,
          "maxMkg": 33
        },
        "IX": {
          "pattern": "even",
          "minMkg": 0,
          "maxMkg": 32
        },
        "X": {
          "pattern": "even",
          "minMkg": 0,
          "maxMkg": 32
        },
        "XI": {
          "pattern": "even",
          "minMkg": 0,
          "maxMkg": 32
        },
        "XII": {
          "pattern": "even",
          "minMkg": 0,
          "maxMkg": 32
        },
        "XIII": {
          "pattern": "even",
          "minMkg": 0,
          "maxMkg": 32
        },
        "XIV": {
          "pattern": "even",
          "minMkg": 0,
          "maxMkg": 32
        },
        "XV": {
          "pattern": "even",
          "minMkg": 0,
          "maxMkg": 32
        },
        "XVI": {
          "pattern": "even",
          "minMkg": 0,
          "maxMkg": 32
        },
        "XVII": {
          "pattern": "even",
          "minMkg": 0,
          "maxMkg": 32
        }
      },
      "crossGroupPromotionDeductionYears": {
        "I->II": -6,
        "II->III": -5,
        "III->IV": 0
      }
    },
    "kp": {
      "domain": "kenaikan_pangkat",
      "regulation": "PP No. 99/2000 jo. PP No. 12/2002, PermenPANRB No. 1/2023, PerBKN No. 3/2023, & PerBKN No. 4/2025",
      "pnsOnly": true,
      "periodsPerYear": 12,
      "periodMonths": [
        1,
        2,
        3,
        4,
        5,
        6,
        7,
        8,
        9,
        10,
        11,
        12
      ],
      "siasnWindow": {
        "startDayPrev2Months": 16,
        "endDayPrev1Month": 15,
        "maxBtsRetries": 3,
        "presidentialLetterMaxPeriods": 4
      },
      "minYearsInRank": {
        "reguler": 4,
        "struktural_standar": 4,
        "struktural_bawah_jenjang": {
          "minRankYears": 1,
          "minPositionYears": 1
        },
        "fungsional": 2,
        "penyesuaian_ijazah": 1,
        "prestasi_luar_biasa": 1
      },
      "eselonRankBounds": {
        "I.a": {
          "min": "IV/d",
          "max": "IV/e"
        },
        "I.b": {
          "min": "IV/c",
          "max": "IV/e"
        },
        "II.a": {
          "min": "IV/c",
          "max": "IV/d"
        },
        "II.b": {
          "min": "IV/b",
          "max": "IV/c"
        },
        "III.a": {
          "min": "IV/a",
          "max": "IV/b"
        },
        "III.b": {
          "min": "III/d",
          "max": "IV/a"
        },
        "IV.a": {
          "min": "III/c",
          "max": "III/d"
        },
        "IV.b": {
          "min": "III/b",
          "max": "III/c"
        }
      },
      "regularPeakRankByEducation": {
        "SD": "II/a",
        "SMP": "II/c",
        "SMA": "III/b",
        "D-I": "III/b",
        "D-II": "III/b",
        "D-III": "III/c",
        "D-IV": "III/d",
        "S-1": "III/d",
        "PROFESI": "IV/a",
        "S-2": "IV/a",
        "S-3": "IV/b"
      },
      "skpConversionMultipliers": {
        "Sangat Baik": 1.5,
        "Baik": 1,
        "Butuh Perbaikan": 0.75,
        "Kurang": 0.5,
        "Sangat Kurang": 0.25
      },
      "educationBonusRateOfKpAk": 0.25,
      "jfCreditTable": {
        "Ahli Pertama": {
          "category": "Keahlian",
          "golongan": [
            "III/a",
            "III/b"
          ],
          "koefisienTahunan": 12.5,
          "akKp": 50,
          "akJenjang": 100,
          "maxGolonganInJenjang": "III/b"
        },
        "Ahli Muda": {
          "category": "Keahlian",
          "golongan": [
            "III/c",
            "III/d"
          ],
          "koefisienTahunan": 25,
          "akKp": 100,
          "akJenjang": 200,
          "maxGolonganInJenjang": "III/d"
        },
        "Ahli Madya": {
          "category": "Keahlian",
          "golongan": [
            "IV/a",
            "IV/b",
            "IV/c"
          ],
          "koefisienTahunan": 37.5,
          "akKp": 150,
          "akJenjang": 450,
          "maxGolonganInJenjang": "IV/c"
        },
        "Ahli Utama": {
          "category": "Keahlian",
          "golongan": [
            "IV/d",
            "IV/e"
          ],
          "koefisienTahunan": 50,
          "akKp": 200,
          "akJenjang": null,
          "maxGolonganInJenjang": "IV/e"
        },
        "Pemula": {
          "category": "Keterampilan",
          "golongan": [
            "II/a"
          ],
          "koefisienTahunan": 3.75,
          "akKp": 15,
          "akJenjang": 15,
          "maxGolonganInJenjang": "II/a"
        },
        "Terampil": {
          "category": "Keterampilan",
          "golongan": [
            "II/b",
            "II/c",
            "II/d"
          ],
          "koefisienTahunan": 5,
          "akKp": 20,
          "akJenjang": 60,
          "maxGolonganInJenjang": "II/d"
        },
        "Mahir": {
          "category": "Keterampilan",
          "golongan": [
            "III/a",
            "III/b"
          ],
          "koefisienTahunan": 12.5,
          "akKp": 50,
          "akJenjang": 100,
          "maxGolonganInJenjang": "III/b"
        },
        "Penyelia": {
          "category": "Keterampilan",
          "golongan": [
            "III/c",
            "III/d"
          ],
          "koefisienTahunan": 25,
          "akKp": 100,
          "akJenjang": null,
          "maxGolonganInJenjang": "III/d"
        }
      },
      "kpPengabdianTiers": [
        {
          "minPnsYears": 30,
          "minRankMonths": 1
        },
        {
          "minPnsYears": 20,
          "minRankMonths": 12
        },
        {
          "minPnsYears": 10,
          "minRankMonths": 24
        }
      ]
    },
    "pensiun": {
      "domain": "pensiun",
      "regulation": "UU No. 11/1969, UU No. 20/2023, PP No. 11/2017 jo. PP No. 17/2020, UU No. 14/2005, & PerBKN No. 2/2018",
      "pnsOnly": true,
      "bupAges": {
        "administrasi": 58,
        "jfPertamaMudaKeterampilan": 58,
        "jpt": 60,
        "jfMadya": 60,
        "guru": 60,
        "jfUtama": 65,
        "dosen": 65,
        "profesor": 70
      },
      "tmtRule": "first_day_of_next_month_after_bup_birthday",
      "earlyRetirementAps": {
        "minAgeYears": 50,
        "minServiceYears": 20
      },
      "downsizingRetirement": {
        "minAgeYears": 50,
        "minServiceYears": 10
      },
      "nonServiceMedicalMinYears": 4,
      "pensionFormula": {
        "accrualRatePerYearPct": 2.5,
        "minPct": 40,
        "maxPct": 75,
        "serviceDisabilityPct": 75,
        "widowWidowerNormalPct": 36,
        "widowWidowerFallenInDutyPct": 72
      },
      "sopTimelineMonthsBeforeTmt": {
        "dpcpAndNominative": 15,
        "reconciliationStart": 12,
        "reconciliationEnd": 9,
        "siasnSubmissionStart": 12,
        "siasnSubmissionDeadline": 6,
        "dashboardWarningMonths": 24
      }
    }
  };

  var BKN_BULAN_PENDEK_ = ["", "Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
  var BKN_PNS_RANK_ORDER_ = ["I/a", "I/b", "I/c", "I/d", "II/a", "II/b", "II/c", "II/d", "III/a", "III/b", "III/c", "III/d", "IV/a", "IV/b", "IV/c", "IV/d", "IV/e"];
  var BKN_PPPK_ROMAN_ORDER_ = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII", "XIII", "XIV", "XV", "XVI", "XVII"];

  function bknParseDate_(val) {
    if (!val) return null;
    if (val instanceof Date && !isNaN(val.getTime())) {
      return new Date(val.getFullYear(), val.getMonth(), val.getDate());
    }
    var s = String(val).trim();
    if (!s || s === "-" || s.toLowerCase() === "null") return null;
    var iso = s.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);
    if (iso) {
      var d1 = new Date(parseInt(iso[1], 10), parseInt(iso[2], 10) - 1, parseInt(iso[3], 10));
      return isNaN(d1.getTime()) ? null : d1;
    }
    var dmy = s.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/);
    if (dmy) {
      var d2 = new Date(parseInt(dmy[3], 10), parseInt(dmy[2], 10) - 1, parseInt(dmy[1], 10));
      return isNaN(d2.getTime()) ? null : d2;
    }
    var d3 = new Date(s);
    return isNaN(d3.getTime()) ? null : new Date(d3.getFullYear(), d3.getMonth(), d3.getDate());
  }

  function bknFormatIsoDate_(d) {
    if (!d || isNaN(d.getTime())) return "";
    var y = d.getFullYear();
    var m = String(d.getMonth() + 1);
    var day = String(d.getDate());
    if (m.length < 2) m = "0" + m;
    if (day.length < 2) day = "0" + day;
    return y + "-" + m + "-" + day;
  }

  function bknFormatHumanDate_(d) {
    if (!d || isNaN(d.getTime())) return "-";
    return d.getDate() + " " + BKN_BULAN_PENDEK_[d.getMonth() + 1] + " " + d.getFullYear();
  }

  function bknAddMonths_(d, addM) {
    var baseY = d.getFullYear();
    var baseM = d.getMonth() + addM;
    var targetFirst = new Date(baseY, baseM, 1);
    var maxDay = new Date(targetFirst.getFullYear(), targetFirst.getMonth() + 1, 0).getDate();
    return new Date(targetFirst.getFullYear(), targetFirst.getMonth(), Math.min(d.getDate(), maxDay));
  }

  function bknDiffYearsMonths_(fromDate, toDate) {
    if (!fromDate || !toDate || isNaN(fromDate.getTime()) || isNaN(toDate.getTime())) {
      return { years: 0, months: 0, totalMonths: 0 };
    }
    var y = toDate.getFullYear() - fromDate.getFullYear();
    var m = toDate.getMonth() - fromDate.getMonth();
    if (toDate.getDate() < fromDate.getDate()) m--;
    if (m < 0) {
      y--;
      m += 12;
    }
    if (y < 0) {
      y = 0;
      m = 0;
    }
    return { years: y, months: m, totalMonths: y * 12 + m };
  }

  function bknIsPppkItem_(item) {
    if (!item) return false;
    var st = String(item.status_pegawai || "").toUpperCase();
    if (st.indexOf("PPPK") !== -1) return true;
    var gol = String(item.pangkat_golongan || "").toUpperCase();
    if (gol.indexOf("PPPK") !== -1) return true;
    var nip = String(item.nip || "").replace(/\D/g, "");
    if (nip.length === 18) {
      var kd = parseInt(nip.substring(12, 14), 10);
      if (kd >= 20 && kd <= 29) return true;
    }
    return false;
  }

  function parseGolonganInfo_(pangkatGolongan, statusPegawai) {
    var raw = String(pangkatGolongan || "").trim();
    var st = String(statusPegawai || "").toUpperCase();
    var isPppk = st.indexOf("PPPK") !== -1 || raw.toUpperCase().indexOf("PPPK") !== -1;

    if (!isPppk) {
      var pnsMatch = raw.match(/\b(IV|III|II|I)\s*\/\s*([a-eA-E])\b/);
      if (pnsMatch) {
        var code = pnsMatch[1].toUpperCase() + "/" + pnsMatch[2].toLowerCase();
        var rule = SHARED_BKN_RULES.kgb.pnsGolonganRules[code] || { pattern: "even", minMkg: 0, maxMkg: 32 };
        return {
          valid: true,
          isPppk: false,
          code: code,
          groupRoman: pnsMatch[1].toUpperCase(),
          rankOrder: BKN_PNS_RANK_ORDER_.indexOf(code),
          pattern: rule.pattern,
          minMkg: rule.minMkg,
          maxMkg: rule.maxMkg
        };
      }
    }

    var upper = raw.toUpperCase();
    var pppkCode = "";
    for (var i = BKN_PPPK_ROMAN_ORDER_.length - 1; i >= 0; i--) {
      var rom = BKN_PPPK_ROMAN_ORDER_[i];
      var rx = new RegExp("(?:GOLONGAN|GOL\\.?|^|\\(|\\s)" + rom + "(?:\\)|\\s|$)");
      if (rx.test(upper)) {
        pppkCode = rom;
        break;
      }
    }
    if (!pppkCode) {
      var numM = upper.match(/\b(1[0-7]|[1-9])\b/);
      if (numM) {
        pppkCode = BKN_PPPK_ROMAN_ORDER_[parseInt(numM[1], 10) - 1] || "";
      }
    }
    if (pppkCode && SHARED_BKN_RULES.kgb.pppkGolonganRules[pppkCode]) {
      var pRule = SHARED_BKN_RULES.kgb.pppkGolonganRules[pppkCode];
      return {
        valid: true,
        isPppk: true,
        code: pppkCode,
        groupRoman: pppkCode,
        rankOrder: BKN_PPPK_ROMAN_ORDER_.indexOf(pppkCode),
        pattern: pRule.pattern,
        minMkg: pRule.minMkg,
        maxMkg: pRule.maxMkg
      };
    }

    return {
      valid: false,
      isPppk: isPppk,
      code: "",
      groupRoman: "",
      rankOrder: -1,
      pattern: "even",
      minMkg: 0,
      maxMkg: 32
    };
  }

  function bknBuildMkgLadder_(golInfo) {
    var max = (golInfo && golInfo.maxMkg) || 32;
    var pat = (golInfo && golInfo.pattern) || "even";
    var steps = [];
    var y;
    if (pat === "zero_to_odd") {
      steps.push(0);
      for (y = 1; y <= max; y += 2) steps.push(y);
    } else if (pat === "odd") {
      for (y = 3; y <= max; y += 2) steps.push(y);
    } else {
      for (y = 0; y <= max; y += 2) steps.push(y);
    }
    return steps;
  }

  function calculateMkgAdjustmentOnPromotion_(fromGolRaw, toGolRaw) {
    var f = parseGolonganInfo_(fromGolRaw, "PNS");
    var t = parseGolonganInfo_(toGolRaw, "PNS");
    if (!f.valid || !t.valid || f.isPppk || t.isPppk) return 0;
    var key = f.groupRoman + "->" + t.groupRoman;
    var map = SHARED_BKN_RULES.kgb.crossGroupPromotionDeductionYears || {};
    return map[key] !== undefined ? Number(map[key]) : 0;
  }

  function bknResolveBaseStartDate_(item, isPppk) {
    var cf = (item && item.custom_fields) || {};
    var dCpns = bknParseDate_(item && item.tgl_sk_cpns);
    if (dCpns) return { date: dCpns, isEstimated: false };

    var nip = String((item && item.nip) || "").replace(/\D/g, "");
    if (nip.length === 18) {
      var thn = parseInt(nip.substring(8, 12), 10);
      if (thn >= 1970 && thn <= 2040) {
        var kd = nip.substring(12, 14);
        var bln = (!isPppk && kd >= "01" && kd <= "12") ? (parseInt(kd, 10) - 1) : 2;
        return { date: new Date(thn, bln, 1), isEstimated: true };
      }
    }
    return { date: null, isEstimated: false };
  }

  function calculateKgbProjection_(item, refDateInput) {
    var refDate = bknParseDate_(refDateInput) || new Date();
    refDate = new Date(refDate.getFullYear(), refDate.getMonth(), refDate.getDate());
    if (!item) {
      return {
        applicable: false,
        years: 0,
        months: 0,
        text: "-",
        isEstimated: false,
        isMaxMkg: false,
        nextKgbIso: "",
        nextKgbDate: "-",
        nextKgbYear: null,
        nextMkgYears: null,
        spkgbDeadlineIso: "",
        spkgbDeadlineText: "-",
        diffDays: null,
        isDueWithin90Days: false,
        isEligibleThisYear: false,
        substantiveEligible: false,
        substantiveNotes: []
      };
    }

    var isPppk = bknIsPppkItem_(item);
    var golInfo = parseGolonganInfo_(item.pangkat_golongan, isPppk ? "PPPK" : "PNS");
    var cf = item.custom_fields || {};
    var baseInit = bknResolveBaseStartDate_(item, isPppk);

    var anchorDate = bknParseDate_(cf.tmt_kgb_terakhir) || bknParseDate_(cf.tmt_pangkat_terakhir) || baseInit.date;
    var hasExplicitAnchor = Boolean(bknParseDate_(cf.tmt_kgb_terakhir) || bknParseDate_(cf.tmt_pangkat_terakhir));
    var isEstimated = !hasExplicitAnchor && (baseInit.isEstimated || !bknParseDate_(item.tgl_sk_cpns));

    if (!anchorDate) {
      return {
        applicable: false,
        years: 0,
        months: 0,
        text: "-",
        isEstimated: false,
        isMaxMkg: false,
        nextKgbIso: "",
        nextKgbDate: "-",
        nextKgbYear: null,
        nextMkgYears: null,
        spkgbDeadlineIso: "",
        spkgbDeadlineText: "-",
        diffDays: null,
        isDueWithin90Days: false,
        isEligibleThisYear: false,
        substantiveEligible: false,
        substantiveNotes: ["TMT dasar belum tersedia"]
      };
    }

    var hasExplicitMkg = cf.mkg_tahun !== undefined && String(cf.mkg_tahun).trim() !== "";
    var baseMkgYears = hasExplicitMkg ? Math.max(0, parseInt(cf.mkg_tahun, 10) || 0) : golInfo.minMkg;
    var baseMkgMonths = (cf.mkg_bulan !== undefined && String(cf.mkg_bulan).trim() !== "")
      ? Math.max(0, Math.min(11, parseInt(cf.mkg_bulan, 10) || 0))
      : 0;
    var tundaYears = (cf.tahun_tunda_kgb !== undefined && String(cf.tahun_tunda_kgb).trim() !== "")
      ? Math.max(0, parseInt(cf.tahun_tunda_kgb, 10) || 0)
      : 0;

    // Sesuai Pasal 13 PP 7/1977: masa penundaan KGB tetap dihitung penuh untuk KGB berikutnya
    var effectiveAnchorMkgMonths = (baseMkgYears + tundaYears) * 12 + baseMkgMonths;
    var elapsedFromAnchor = bknDiffYearsMonths_(anchorDate, refDate);
    var currentTotalMkgMonths = Math.min(golInfo.maxMkg * 12, Math.max(0, effectiveAnchorMkgMonths + elapsedFromAnchor.totalMonths));

    var totalServiceDiff = baseInit.date ? bknDiffYearsMonths_(baseInit.date, refDate) : elapsedFromAnchor;
    var displayYears = hasExplicitMkg ? Math.floor(currentTotalMkgMonths / 12) : totalServiceDiff.years;
    var displayMonths = hasExplicitMkg ? (currentTotalMkgMonths % 12) : totalServiceDiff.months;
    var mkgText = displayYears + " Thn " + displayMonths + " Bln";

    var hasExplicitKgbAnchor = Boolean(bknParseDate_(cf.tmt_kgb_terakhir));
    var ladder = bknBuildMkgLadder_(golInfo);
    var maxMkgMonths = golInfo.maxMkg * 12;

    if (effectiveAnchorMkgMonths >= maxMkgMonths) {
      return {
        applicable: true,
        isPppk: isPppk,
        golonganCode: golInfo.code,
        pattern: golInfo.pattern,
        maxMkg: golInfo.maxMkg,
        years: displayYears,
        months: displayMonths,
        text: mkgText,
        startDate: baseInit.date || anchorDate,
        isEstimated: isEstimated,
        isMaxMkg: true,
        nextKgbIso: "",
        nextKgbDate: "MKG Maksimal (" + golInfo.maxMkg + " Thn)",
        nextKgbYear: null,
        nextMkgYears: golInfo.maxMkg,
        spkgbDeadlineIso: "",
        spkgbDeadlineText: "-",
        diffDays: null,
        isDueWithin90Days: false,
        isEligibleThisYear: false,
        substantiveEligible: false,
        substantiveNotes: ["Telah mencapai batas MKG maksimal golongan (" + golInfo.maxMkg + " tahun)"]
      };
    }

    // Jika tmt_kgb_terakhir tercatat eksplisit, tahan pengingat hingga H+90 hari bila lewat jatuh tempo;
    // jika proyeksi dari TMT awal/pangkat, ambil jadwal tangga MKG berikutnya pada atau setelah refDate.
    var minDiffThreshold = hasExplicitKgbAnchor ? -90 : 0;
    var nextStepYears = null;
    var nextKgbDateObj = null;
    for (var sIdx = 0; sIdx < ladder.length; sIdx++) {
      var candYears = ladder[sIdx];
      var candMonths = candYears * 12;
      if (candMonths <= effectiveAnchorMkgMonths) continue;
      var deltaMonths = candMonths - effectiveAnchorMkgMonths;
      var candDate = bknAddMonths_(anchorDate, deltaMonths);
      var candDiffDays = Math.ceil((candDate.getTime() - refDate.getTime()) / 86400000);
      if (candDiffDays >= minDiffThreshold) {
        nextStepYears = candYears;
        nextKgbDateObj = candDate;
        break;
      }
    }

    if (!nextKgbDateObj) {
      return {
        applicable: true,
        isPppk: isPppk,
        golonganCode: golInfo.code,
        pattern: golInfo.pattern,
        maxMkg: golInfo.maxMkg,
        years: displayYears,
        months: displayMonths,
        text: mkgText,
        startDate: baseInit.date || anchorDate,
        isEstimated: isEstimated,
        isMaxMkg: true,
        nextKgbIso: "",
        nextKgbDate: "MKG Maksimal (" + golInfo.maxMkg + " Thn)",
        nextKgbYear: null,
        nextMkgYears: golInfo.maxMkg,
        spkgbDeadlineIso: "",
        spkgbDeadlineText: "-",
        diffDays: null,
        isDueWithin90Days: false,
        isEligibleThisYear: false,
        substantiveEligible: false,
        substantiveNotes: ["Telah mencapai batas MKG maksimal golongan"]
      };
    }

    var spkgbDeadlineObj = bknAddMonths_(nextKgbDateObj, -(SHARED_BKN_RULES.kgb.sopDeadlines.issuanceMonthsBefore || 2));
    var diffDays = Math.ceil((nextKgbDateObj.getTime() - refDate.getTime()) / 86400000);
    var substantiveNotes = [];
    var substantiveEligible = true;

    var predikat = String(cf.predikat_kinerja || "").trim();
    var k2Status = String(cf.kinerja_2thn_status || "").trim();
    var disiplin = String(cf.status_disiplin || "").trim().toLowerCase();

    if (predikat && (predikat === "Butuh Perbaikan" || predikat === "Kurang" || predikat === "Sangat Kurang")) {
      substantiveEligible = false;
      substantiveNotes.push("Predikat SKP terakhir di bawah Baik (" + predikat + ")");
    }
    if (k2Status === "Belum Memenuhi") {
      substantiveEligible = false;
      substantiveNotes.push("SKP 2 tahun terakhir belum memenuhi predikat minimal Baik");
    }
    if (disiplin.indexOf("penundaan") !== -1 || disiplin === "berat") {
      substantiveEligible = false;
      substantiveNotes.push("Sedang menjalani hukuman disiplin (" + cf.status_disiplin + ")");
    }

    if (isPppk) {
      var cStart = bknParseDate_(item.tgl_sk_cpns);
      var cEnd = bknParseDate_(item.tgl_sk_pns);
      var minContractMonths = (golInfo.code === "V" && nextStepYears === 1)
        ? SHARED_BKN_RULES.kgb.pppkContractMinMonths.golVFirstKgb
        : SHARED_BKN_RULES.kgb.pppkContractMinMonths.default;
      if (cStart && cEnd) {
        var cDurDays = Math.ceil((cEnd.getTime() - cStart.getTime()) / 86400000);
        var minDays = minContractMonths === 12 ? 366 : 731;
        if (cDurDays < minDays) {
          substantiveEligible = false;
          substantiveNotes.push("Masa perjanjian kerja PPPK belum lebih dari " + (minContractMonths / 12) + " tahun");
        }
      }
    }

    return {
      applicable: true,
      isPppk: isPppk,
      golonganCode: golInfo.code,
      pattern: golInfo.pattern,
      maxMkg: golInfo.maxMkg,
      years: displayYears,
      months: displayMonths,
      text: mkgText,
      startDate: baseInit.date || anchorDate,
      isEstimated: isEstimated,
      isMaxMkg: false,
      nextKgbDateObj: nextKgbDateObj,
      nextKgbIso: bknFormatIsoDate_(nextKgbDateObj),
      nextKgbDate: bknFormatHumanDate_(nextKgbDateObj),
      nextKgbYear: nextKgbDateObj.getFullYear(),
      nextMkgYears: nextStepYears,
      spkgbDeadlineIso: bknFormatIsoDate_(spkgbDeadlineObj),
      spkgbDeadlineText: bknFormatHumanDate_(spkgbDeadlineObj),
      diffDays: diffDays,
      isDueWithin90Days: diffDays >= -90 && diffDays <= 90,
      isEligibleThisYear: nextKgbDateObj.getFullYear() === refDate.getFullYear(),
      substantiveEligible: substantiveEligible,
      substantiveNotes: substantiveNotes
    };
  }

  function getSiasnKpWindow_(rawDateInput) {
    var d = bknParseDate_(rawDateInput);
    if (!d) return { tmtIso: "", tmtText: "-", startIso: "", endIso: "", windowText: "-" };
    // Periode KP PerBKN 4/2025 berlaku tanggal 1 setiap bulan
    var periodDate = d.getDate() === 1
      ? new Date(d.getFullYear(), d.getMonth(), 1)
      : new Date(d.getFullYear(), d.getMonth() + 1, 1);
    var wStart = new Date(periodDate.getFullYear(), periodDate.getMonth() - 2, SHARED_BKN_RULES.kp.siasnWindow.startDayPrev2Months);
    var wEnd = new Date(periodDate.getFullYear(), periodDate.getMonth() - 1, SHARED_BKN_RULES.kp.siasnWindow.endDayPrev1Month);
    return {
      tmtDateObj: periodDate,
      tmtIso: bknFormatIsoDate_(periodDate),
      tmtText: bknFormatHumanDate_(periodDate),
      startDateObj: wStart,
      startIso: bknFormatIsoDate_(wStart),
      endDateObj: wEnd,
      endIso: bknFormatIsoDate_(wEnd),
      windowText: bknFormatHumanDate_(wStart) + " s.d. " + bknFormatHumanDate_(wEnd)
    };
  }

  function bknInferJenjangJf_(jabatan, jenjangExplicit, golCode) {
    var exp = String(jenjangExplicit || "").trim();
    if (exp && SHARED_BKN_RULES.kp.jfCreditTable[exp]) return exp;
    var jab = String(jabatan || "").toUpperCase();
    var orderedNames = ["Ahli Utama", "Ahli Madya", "Ahli Muda", "Ahli Pertama", "Penyelia", "Mahir", "Terampil", "Pemula"];
    for (var i = 0; i < orderedNames.length; i++) {
      if (jab.indexOf(orderedNames[i].toUpperCase()) !== -1) return orderedNames[i];
    }
    if (jab.indexOf("UTAMA") !== -1) return "Ahli Utama";
    if (jab.indexOf("MADYA") !== -1 || jab.indexOf("LEKTOR KEPALA") !== -1) return "Ahli Madya";
    if (jab.indexOf("MUDA") !== -1 || jab.indexOf("LEKTOR") !== -1) return "Ahli Muda";
    if (jab.indexOf("PERTAMA") !== -1 || jab.indexOf("ASISTEN AHLI") !== -1) return "Ahli Pertama";
    if (golCode) {
      if (golCode === "IV/d" || golCode === "IV/e") return "Ahli Utama";
      if (golCode === "IV/a" || golCode === "IV/b" || golCode === "IV/c") return "Ahli Madya";
      if (golCode === "III/c" || golCode === "III/d") return "Ahli Muda";
      if (golCode === "III/a" || golCode === "III/b") return "Ahli Pertama";
      if (golCode === "II/b" || golCode === "II/c" || golCode === "II/d") return "Terampil";
      if (golCode === "II/a") return "Pemula";
    }
    return "";
  }

  function calculateJfCreditConversion_(jenjangJf, predikatKinerja, months, includeEducationBonus) {
    var row = SHARED_BKN_RULES.kp.jfCreditTable[jenjangJf];
    if (!row) {
      return { valid: false, koefisienTahunan: 0, multiplier: 0, earnedAk: 0, educationBonusAk: 0, totalEarnedAk: 0 };
    }
    var multMap = SHARED_BKN_RULES.kp.skpConversionMultipliers || {};
    var mult = multMap[predikatKinerja] !== undefined ? Number(multMap[predikatKinerja]) : 1.0;
    var m = Math.max(0, Number(months) || 0);
    var earnedAk = Number(((m / 12) * mult * row.koefisienTahunan).toFixed(4));
    var bonusAk = includeEducationBonus ? Number((SHARED_BKN_RULES.kp.educationBonusRateOfKpAk * row.akKp).toFixed(4)) : 0;
    return {
      valid: true,
      jenjangJf: jenjangJf,
      koefisienTahunan: row.koefisienTahunan,
      multiplier: mult,
      earnedAk: earnedAk,
      educationBonusAk: bonusAk,
      totalEarnedAk: Number((earnedAk + bonusAk).toFixed(4)),
      akKp: row.akKp,
      akJenjang: row.akJenjang
    };
  }

  function bknNormalizeEducationPeakRank_(pendidikanRaw) {
    var p = String(pendidikanRaw || "").toUpperCase();
    var map = SHARED_BKN_RULES.kp.regularPeakRankByEducation;
    if (!p) return "";
    if (p.indexOf("S-3") !== -1 || p.indexOf("S3") !== -1 || p.indexOf("DOKTOR") !== -1) return map["S-3"];
    if (p.indexOf("S-2") !== -1 || p.indexOf("S2") !== -1 || p.indexOf("MAGISTER") !== -1 || p.indexOf("SPESIALIS") !== -1) return map["S-2"];
    if (p.indexOf("PROFESI") !== -1 || p.indexOf("DOKTER") !== -1 || p.indexOf("APOTEKER") !== -1 || p.indexOf("NERS") !== -1) return map["PROFESI"];
    if (p.indexOf("S-1") !== -1 || p.indexOf("S1") !== -1 || p.indexOf("SARJANA") !== -1 || p.indexOf("D-IV") !== -1 || p.indexOf("D-4") !== -1 || p.indexOf("DIV") !== -1) return map["S-1"];
    if (p.indexOf("D-III") !== -1 || p.indexOf("D-3") !== -1 || p.indexOf("DIII") !== -1 || p.indexOf("DIPLOMA III") !== -1) return map["D-III"];
    if (p.indexOf("D-II") !== -1 || p.indexOf("D-2") !== -1 || p.indexOf("DIPLOMA II") !== -1) return map["D-II"];
    if (p.indexOf("D-I") !== -1 || p.indexOf("D-1") !== -1 || p.indexOf("SMA") !== -1 || p.indexOf("SMK") !== -1 || p.indexOf("SLTA") !== -1 || p.indexOf("MA ") !== -1) return map["SMA"];
    if (p.indexOf("SMP") !== -1 || p.indexOf("SLTP") !== -1) return map["SMP"];
    if (p.indexOf("SD") !== -1) return map["SD"];
    return "";
  }

  function calculateKpEligibility_(item, refDateInput) {
    var refDate = bknParseDate_(refDateInput) || new Date();
    refDate = new Date(refDate.getFullYear(), refDate.getMonth(), refDate.getDate());
    if (!item) {
      return { applicable: false, nextKpIso: "", nextKpText: "-", isKpEligibleThisYear: false, isKpDue: false };
    }

    var isPppk = bknIsPppkItem_(item);
    var stUpper = String(item.status_pegawai || "PNS").toUpperCase();
    if (isPppk) {
      return {
        applicable: false,
        kpMode: "pppk_excluded",
        nextKpIso: "",
        nextKpText: "Tidak Berlaku (PPPK)",
        nextKpYear: null,
        isPeakRank: false,
        isKpEligibleThisYear: false,
        isKpDue: false,
        mkgAdjustmentYears: 0,
        siasnWindow: null,
        notes: ["Mekanisme Kenaikan Pangkat hanya berlaku bagi PNS"]
      };
    }

    var cf = item.custom_fields || {};
    var golInfo = parseGolonganInfo_(item.pangkat_golongan, "PNS");
    var baseInit = bknResolveBaseStartDate_(item, false);
    var tmtPangkat = bknParseDate_(cf.tmt_pangkat_terakhir) || bknParseDate_(item.tgl_sk_pns) || baseInit.date;
    var isEstimated = !bknParseDate_(cf.tmt_pangkat_terakhir);

    if (!tmtPangkat) {
      return {
        applicable: true,
        kpMode: "unknown",
        nextKpIso: "",
        nextKpText: "-",
        nextKpYear: null,
        isPeakRank: false,
        isKpEligibleThisYear: false,
        isKpDue: false,
        mkgAdjustmentYears: 0,
        siasnWindow: null,
        notes: ["TMT pangkat terakhir belum terdata"]
      };
    }

    var nextGolCode = (golInfo.valid && golInfo.rankOrder >= 0 && golInfo.rankOrder < BKN_PNS_RANK_ORDER_.length - 1)
      ? BKN_PNS_RANK_ORDER_[golInfo.rankOrder + 1]
      : "";
    var mkgAdj = nextGolCode ? calculateMkgAdjustmentOnPromotion_(golInfo.code, nextGolCode) : 0;

    var esRaw = String(item.eselon || "").trim();
    var esUpper = esRaw.toUpperCase();
    var jabUpper = String(item.jabatan || "").toUpperCase();
    var jenisKpPref = String(cf.jenis_kenaikan_pangkat || "").toUpperCase();

    var esKeyMatch = esRaw.match(/^(I|II|III|IV)\.([abAB])/);
    var esKey = esKeyMatch ? (esKeyMatch[1].toUpperCase() + "." + esKeyMatch[2].toLowerCase()) : "";
    var isStruktural = Boolean(esKey) || /^(I|II|III|IV|V)\./.test(esUpper);
    var isJf = !isStruktural && (
      esUpper.indexOf("JFT") !== -1 ||
      esUpper.indexOf("FUNGSIONAL") !== -1 ||
      jenisKpPref.indexOf("FUNGSIONAL") !== -1 ||
      Boolean(cf.jenjang_jf) ||
      /AHLI (PERTAMA|MUDA|MADYA|UTAMA)|PEMULA|TERAMPIL|MAHIR|PENYELIA|\bGURU\b|\bDOSEN\b|\bDOKTER\b|\bPERAWAT\b|\bBIDAN\b|\bAPOTEKER\b|\bPRANATA\b|\bARSIPARIS\b|\bAUDITOR\b/.test(jabUpper)
    );

    var kpMode = "reguler";
    var targetDateRaw = null;
    var notes = [];
    var isPeakRank = false;
    var isJenjangPromotion = false;
    var requiredAk = null;
    var currentAk = null;
    var akRequirementMet = null;
    var carryOverAk = null;

    if (golInfo.code === "IV/e") {
      return {
        applicable: true,
        kpMode: "max_golongan",
        nextKpIso: "",
        nextKpText: "Pangkat Tertinggi (IV/e)",
        nextKpYear: null,
        isPeakRank: true,
        isKpEligibleThisYear: false,
        isKpDue: false,
        mkgAdjustmentYears: 0,
        siasnWindow: null,
        notes: ["Telah mencapai golongan ruang tertinggi PNS (IV/e)"]
      };
    }

    if (jenisKpPref.indexOf("PENYESUAIAN IJAZAH") !== -1) {
      kpMode = "penyesuaian_ijazah";
      targetDateRaw = bknAddMonths_(tmtPangkat, 12 * SHARED_BKN_RULES.kp.minYearsInRank.penyesuaian_ijazah);
      notes.push("Wajib lulus UKPPI dan memiliki Izin/Tugas Belajar sesuai formasi");
    } else if (isStruktural) {
      var bounds = esKey ? SHARED_BKN_RULES.kp.eselonRankBounds[esKey] : null;
      var minOrder = bounds ? BKN_PNS_RANK_ORDER_.indexOf(bounds.min) : -1;
      var maxOrder = bounds ? BKN_PNS_RANK_ORDER_.indexOf(bounds.max) : 99;

      if (golInfo.valid && minOrder !== -1 && golInfo.rankOrder === minOrder - 1) {
        kpMode = "struktural_bawah_jenjang";
        var tmtJab = bknParseDate_(cf.tmt_jabatan_terakhir) || tmtPangkat;
        var dRank1Y = bknAddMonths_(tmtPangkat, 12);
        var dJab1Y = bknAddMonths_(tmtJab, 12);
        targetDateRaw = dRank1Y.getTime() >= dJab1Y.getTime() ? dRank1Y : dJab1Y;
        if (golInfo.code === "III/d" && nextGolCode === "IV/a") {
          notes.push("Kenaikan III/d ke IV/a wajib STLUD Tk. II / Diklatpim III (PKA) / Ijazah S-2");
        }
      } else {
        kpMode = "struktural_standar";
        if (golInfo.valid && golInfo.rankOrder >= maxOrder) {
          isPeakRank = true;
          notes.push("Telah mencapai jenjang pangkat tertinggi jabatan struktural (" + bounds.max + ")");
        }
        targetDateRaw = bknAddMonths_(tmtPangkat, 12 * SHARED_BKN_RULES.kp.minYearsInRank.struktural_standar);
      }
    } else if (isJf) {
      kpMode = "fungsional";
      var jenjang = bknInferJenjangJf_(item.jabatan, cf.jenjang_jf, golInfo.code);
      var jfRow = jenjang ? SHARED_BKN_RULES.kp.jfCreditTable[jenjang] : null;
      targetDateRaw = bknAddMonths_(tmtPangkat, 12 * SHARED_BKN_RULES.kp.minYearsInRank.fungsional);
      if (!bknParseDate_(cf.tmt_pangkat_terakhir)) {
        while (targetDateRaw.getTime() < bknAddMonths_(refDate, -3).getTime()) {
          targetDateRaw = bknAddMonths_(targetDateRaw, 24);
        }
      }
      if (jfRow) {
        isJenjangPromotion = golInfo.code === jfRow.maxGolonganInJenjang;
        if (isJenjangPromotion && jfRow.akJenjang === null) {
          isPeakRank = true;
          notes.push("Telah berada pada puncak jenjang Jabatan Fungsional (" + jenjang + " - " + golInfo.code + ")");
        } else {
          requiredAk = isJenjangPromotion ? jfRow.akJenjang : jfRow.akKp;
          if (cf.angka_kredit_kumulatif !== undefined && String(cf.angka_kredit_kumulatif).trim() !== "") {
            currentAk = parseFloat(String(cf.angka_kredit_kumulatif).replace(",", "."));
            if (!isNaN(currentAk)) {
              akRequirementMet = currentAk >= requiredAk;
              carryOverAk = akRequirementMet
                ? (isJenjangPromotion ? 0 : Number((currentAk - requiredAk).toFixed(4)))
                : 0;
              if (!akRequirementMet) {
                notes.push("AK Konversi saat ini " + currentAk + " (butuh " + requiredAk + " AK)");
              } else if (isJenjangPromotion) {
                notes.push("Naik jenjang JF: wajib lulus Uji Kompetensi & ketersediaan peta jabatan (AK di-reset 0 setelah naik jenjang)");
              }
            }
          } else {
            notes.push("Syarat minimal " + requiredAk + " AK Konversi (" + jenjang + ")");
          }
        }
      }
    } else {
      kpMode = "reguler";
      var peakGol = bknNormalizeEducationPeakRank_(item.pendidikan);
      if (peakGol && golInfo.valid) {
        var peakOrder = BKN_PNS_RANK_ORDER_.indexOf(peakGol);
        if (peakOrder !== -1 && golInfo.rankOrder >= peakOrder) {
          isPeakRank = true;
          notes.push("Telah mencapai Pangkat Puncak Reguler sesuai kualifikasi pendidikan (" + peakGol + ")");
        }
      }
      targetDateRaw = bknAddMonths_(tmtPangkat, 12 * SHARED_BKN_RULES.kp.minYearsInRank.reguler);
      if (!bknParseDate_(cf.tmt_pangkat_terakhir)) {
        while (targetDateRaw.getTime() < bknAddMonths_(refDate, -3).getTime()) {
          targetDateRaw = bknAddMonths_(targetDateRaw, 48);
        }
      }
      if (!isPeakRank && (golInfo.code === "II/d" || golInfo.code === "III/d")) {
        notes.push("Pindah golongan reguler wajib lulus Ujian Dinas kecuali dibebaskan sesuai ijazah/ketentuan");
      }
    }

    if (isPeakRank) {
      return {
        applicable: true,
        kpMode: kpMode,
        isEstimated: isEstimated,
        nextGolongan: "",
        nextKpIso: "",
        nextKpText: "Pangkat Puncak (" + (golInfo.code || "-") + ")",
        nextKpYear: null,
        isPeakRank: true,
        isJenjangPromotion: isJenjangPromotion,
        requiredAk: requiredAk,
        currentAk: currentAk,
        akRequirementMet: false,
        carryOverAk: 0,
        isKpEligibleThisYear: false,
        isKpDue: false,
        mkgAdjustmentYears: 0,
        siasnWindow: null,
        notes: notes
      };
    }

    var windowInfo = getSiasnKpWindow_(targetDateRaw);
    var diffDaysToTmt = Math.ceil((windowInfo.tmtDateObj.getTime() - refDate.getTime()) / 86400000);
    var diffDaysToWindowEnd = Math.ceil((windowInfo.endDateObj.getTime() - refDate.getTime()) / 86400000);
    var akOkOrUnset = akRequirementMet !== false;
    var isKpDue = akOkOrUnset && diffDaysToTmt >= -30 && diffDaysToTmt <= 120 && stUpper.indexOf("CPNS") === -1;

    return {
      applicable: true,
      kpMode: kpMode,
      isEstimated: isEstimated,
      nextGolongan: nextGolCode,
      nextKpDateObj: windowInfo.tmtDateObj,
      nextKpIso: windowInfo.tmtIso,
      nextKpText: windowInfo.tmtText,
      nextKpYear: windowInfo.tmtDateObj.getFullYear(),
      isPeakRank: false,
      isJenjangPromotion: isJenjangPromotion,
      requiredAk: requiredAk,
      currentAk: currentAk,
      akRequirementMet: akRequirementMet,
      carryOverAk: carryOverAk,
      diffDays: diffDaysToTmt,
      diffDaysWindowEnd: diffDaysToWindowEnd,
      isKpEligibleThisYear: akOkOrUnset && windowInfo.tmtDateObj.getFullYear() === refDate.getFullYear() && stUpper.indexOf("CPNS") === -1,
      isKpDue: isKpDue,
      mkgAdjustmentYears: mkgAdj,
      siasnWindow: windowInfo,
      notes: notes
    };
  }

  function getBupAge_(eselon, jabatan, jenjangJf) {
    var bup = SHARED_BKN_RULES.pensiun.bupAges;
    var es = String(eselon || "").toUpperCase().trim();
    var jab = String(jabatan || "").toUpperCase().trim();
    var jjf = String(jenjangJf || "").toUpperCase().trim();

    if (es.indexOf("I.") === 0 || es.indexOf("II.") === 0) return bup.jpt;
    if (es.indexOf("III.") === 0 || es.indexOf("IV.") === 0 || es.indexOf("V.") === 0) return bup.administrasi;

    if (jab.indexOf("PROFESOR") !== -1 || jab.indexOf("GURU BESAR") !== -1 || jjf.indexOf("PROFESOR") !== -1) {
      return bup.profesor;
    }
    if (jab.indexOf("AHLI UTAMA") !== -1 || jjf === "AHLI UTAMA" || jab.indexOf("UTAMA") !== -1) {
      return bup.jfUtama;
    }
    if (jab.indexOf("DOSEN") !== -1 || jab.indexOf("LEKTOR") !== -1 || jab.indexOf("ASISTEN AHLI") !== -1) {
      return bup.dosen;
    }
    if (jab.indexOf("AHLI MADYA") !== -1 || jjf === "AHLI MADYA" || jab.indexOf("MADYA") !== -1) {
      return bup.jfMadya;
    }
    if (jab.indexOf("GURU") !== -1 || jab.indexOf("PENGAWAS SEKOLAH") !== -1 || jab.indexOf("PAMONG BELAJAR") !== -1) {
      return bup.guru;
    }
    if (
      jab.indexOf("AHLI PERTAMA") !== -1 || jab.indexOf("AHLI MUDA") !== -1 ||
      jjf === "AHLI PERTAMA" || jjf === "AHLI MUDA" ||
      jab.indexOf("PEMULA") !== -1 || jab.indexOf("TERAMPIL") !== -1 || jab.indexOf("MAHIR") !== -1 || jab.indexOf("PENYELIA") !== -1 ||
      jjf === "PEMULA" || jjf === "TERAMPIL" || jjf === "MAHIR" || jjf === "PENYELIA"
    ) {
      return bup.jfPertamaMudaKeterampilan;
    }
    if (jab.indexOf("HAKIM") !== -1 || jab.indexOf("JAKSA") !== -1) {
      return bup.jfMadya;
    }
    return bup.administrasi;
  }

  function calculatePensionBenefit_(mkpYears, gajiPokokTerakhir, mode) {
    var pf = SHARED_BKN_RULES.pensiun.pensionFormula;
    var m = String(mode || "bup").toLowerCase();
    var mkFloor = Math.max(0, Math.floor(Number(mkpYears) || 0));
    var pct = 0;

    if (m === "cacat_dinas") {
      pct = pf.serviceDisabilityPct;
    } else if (m === "janda_duda") {
      pct = pf.widowWidowerNormalPct;
    } else if (m === "janda_duda_tewas") {
      pct = pf.widowWidowerFallenInDutyPct;
    } else {
      var raw = pf.accrualRatePerYearPct * mkFloor;
      pct = Math.min(pf.maxPct, Math.max(pf.minPct, raw));
    }

    var gapok = Number(String(gajiPokokTerakhir || "0").replace(/[^0-9.-]/g, "")) || 0;
    return {
      mode: m,
      mkpYears: mkFloor,
      percentage: Number(pct.toFixed(2)),
      gajiPokok: gapok > 0 ? gapok : null,
      amount: gapok > 0 ? Math.round((pct / 100) * gapok) : null
    };
  }

  function calculatePensiunProjection_(item, refDateInput) {
    var refDate = bknParseDate_(refDateInput) || new Date();
    refDate = new Date(refDate.getFullYear(), refDate.getMonth(), refDate.getDate());
    if (!item) return { applicable: false, isPppk: false };

    var isPppk = bknIsPppkItem_(item);
    if (isPppk) {
      return {
        applicable: false,
        isPppk: true,
        reason: "PPPK mengikuti berakhirnya masa hubungan perjanjian kerja (PHPK PP 49/2018)"
      };
    }

    var nip = String(item.nip || "").replace(/\D/g, "");
    if (nip.length !== 18) {
      return { applicable: false, isPppk: false, reason: "NIP belum 18 digit standar BKN" };
    }

    var birthYear = parseInt(nip.substring(0, 4), 10);
    var birthMonth = parseInt(nip.substring(4, 6), 10);
    var birthDay = parseInt(nip.substring(6, 8), 10);
    if (birthYear < 1940 || birthYear > refDate.getFullYear() || birthMonth < 1 || birthMonth > 12) {
      return { applicable: false, isPppk: false, reason: "Tanggal lahir NIP tidak valid" };
    }

    var cf = item.custom_fields || {};
    var birthDate = new Date(birthYear, birthMonth - 1, birthDay || 1);
    var ageDiff = bknDiffYearsMonths_(birthDate, refDate);
    var bupAge = getBupAge_(item.eselon, item.jabatan, cf.jenjang_jf);

    // TMT Pensiun BUP berlaku tanggal 1 bulan berikutnya setelah mencapai usia BUP
    var tmtPensiun = new Date(birthYear + bupAge, birthMonth, 1);
    var sisaBulan = (tmtPensiun.getFullYear() - refDate.getFullYear()) * 12 + (tmtPensiun.getMonth() - refDate.getMonth());
    var diffDays = Math.ceil((tmtPensiun.getTime() - refDate.getTime()) / 86400000);

    var baseInit = bknResolveBaseStartDate_(item, false);
    var serviceAtRef = baseInit.date ? bknDiffYearsMonths_(baseInit.date, refDate) : { years: 0, months: 0, totalMonths: 0 };
    var serviceAtBup = baseInit.date ? bknDiffYearsMonths_(baseInit.date, tmtPensiun) : serviceAtRef;

    var tmtPangkat = bknParseDate_(cf.tmt_pangkat_terakhir) || bknParseDate_(item.tgl_sk_pns) || baseInit.date;
    var rankDurAtBup = tmtPangkat ? bknDiffYearsMonths_(tmtPangkat, tmtPensiun) : { years: 0, months: 0, totalMonths: 0 };

    var predikat = String(cf.predikat_kinerja || "Baik").trim();
    var disiplin = String(cf.status_disiplin || "Bebas Hukuman").trim().toLowerCase();
    var skpOk = !(predikat === "Butuh Perbaikan" || predikat === "Kurang" || predikat === "Sangat Kurang");
    var disiplinOk = !(disiplin === "sedang" || disiplin === "berat" || disiplin.indexOf("sedang") !== -1 || disiplin.indexOf("berat") !== -1);

    var kpPengabdianEligible = false;
    var tiers = SHARED_BKN_RULES.kp.kpPengabdianTiers || [];
    if (skpOk && disiplinOk) {
      for (var ti = 0; ti < tiers.length; ti++) {
        if (serviceAtBup.years >= tiers[ti].minPnsYears && rankDurAtBup.totalMonths >= tiers[ti].minRankMonths) {
          kpPengabdianEligible = true;
          break;
        }
      }
    }

    var sop = SHARED_BKN_RULES.pensiun.sopTimelineMonthsBeforeTmt;
    var sopStage = "Aktif (> 24 Bln)";
    if (sisaBulan <= 0) sopStage = "Sudah Mencapai BUP";
    else if (sisaBulan <= sop.siasnSubmissionDeadline) sopStage = "Segera Terbitkan Pertek/SK (< 6 Bln)";
    else if (sisaBulan <= sop.siasnSubmissionStart) sopStage = "Unggah Usul SIASN (H-12 s.d. H-6 Bln)";
    else if (sisaBulan <= sop.dpcpAndNominative) sopStage = "Verifikasi DPCP & Nominatif (H-15 Bln)";
    else if (sisaBulan <= sop.dashboardWarningMonths) sopStage = "Pemantauan Pra-BUP (<= 24 Bln)";

    var benefit = calculatePensionBenefit_(serviceAtBup.years, cf.gaji_pokok_terakhir, "bup");
    var apsCfg = SHARED_BKN_RULES.pensiun.earlyRetirementAps;
    var downCfg = SHARED_BKN_RULES.pensiun.downsizingRetirement;

    return {
      applicable: true,
      isPppk: false,
      age: ageDiff.years,
      ageMonths: ageDiff.months,
      bupAge: bupAge,
      birthDateIso: bknFormatIsoDate_(birthDate),
      tmtPensiunObj: tmtPensiun,
      tmtPensiunIso: bknFormatIsoDate_(tmtPensiun),
      tmtPensiunText: bknFormatHumanDate_(tmtPensiun),
      bupMonthYearText: String(tmtPensiun.getMonth() + 1).padStart(2, "0") + "/" + tmtPensiun.getFullYear(),
      sisaBulan: sisaBulan,
      diffDays: diffDays,
      isApproaching24M: sisaBulan <= sop.dashboardWarningMonths,
      isDpcpWindow15M: sisaBulan <= sop.dpcpAndNominative,
      sopStage: sopStage,
      mkpYearsAtBup: serviceAtBup.years,
      pensionBenefit: benefit,
      kpPengabdianEligible: kpPengabdianEligible,
      isApsEligible: ageDiff.years >= apsCfg.minAgeYears && serviceAtRef.years >= apsCfg.minServiceYears,
      isPerampinganEligible: ageDiff.years >= downCfg.minAgeYears && serviceAtRef.years >= downCfg.minServiceYears
    };
  }

  function migrateLegacyTipeBoxLabel_(rawLabel) {
    var s = String(rawLabel || "").trim();
    if (!s) return "";
    var nb = SHARED_BKN_RULES.nineBox;

    // Opsi 1: Ekstrak makna penilaian Kinerja dan Potensial di dalam tanda kurung bila tersedia
    var kinAxis = "";
    if (/kinerja\s+di\s+atas\s+ekspektasi/i.test(s)) kinAxis = "Di Atas Ekspektasi";
    else if (/kinerja\s+sesuai\s+ekspektasi/i.test(s)) kinAxis = "Sesuai Ekspektasi";
    else if (/kinerja\s+di\s+bawah\s+ekspektasi/i.test(s)) kinAxis = "Di Bawah Ekspektasi";

    var potAxis = "";
    if (/potensial\s+tinggi/i.test(s)) potAxis = "Tinggi";
    else if (/potensial\s+menengah/i.test(s)) potAxis = "Menengah";
    else if (/potensial\s+rendah/i.test(s)) potAxis = "Rendah";

    if (kinAxis && potAxis && nb.matrix[kinAxis] && nb.matrix[kinAxis][potAxis]) {
      var mappedBox = nb.matrix[kinAxis][potAxis];
      return nb.boxes[String(mappedBox)].canonicalLabel;
    }

    var numM = s.match(/(?:Box|Kotak)\s*([1-9])\b/i);
    if (numM && nb.boxes[numM[1]]) {
      return nb.boxes[numM[1]].canonicalLabel;
    }
    return s;
  }

  function evaluateNineBox_(predikatKinerja, tingkatPotensial, fallbackTipeBox) {
    var nb = SHARED_BKN_RULES.nineBox;
    var pred = String(predikatKinerja || "").trim();
    var pot = String(tingkatPotensial || "").trim();

    var kinAxis = nb.predikatMap[pred] || (nb.matrix[pred] ? pred : "");
    var potNorm = "";
    if (/^tinggi$/i.test(pot)) potNorm = "Tinggi";
    else if (/^menengah$/i.test(pot) || /^sedang$/i.test(pot)) potNorm = "Menengah";
    else if (/^rendah$/i.test(pot)) potNorm = "Rendah";

    var resolvedBox = null;
    var source = "computed";
    if (kinAxis && potNorm && nb.matrix[kinAxis] && nb.matrix[kinAxis][potNorm]) {
      resolvedBox = nb.matrix[kinAxis][potNorm];
    } else if (fallbackTipeBox) {
      var migrated = migrateLegacyTipeBoxLabel_(fallbackTipeBox);
      var m = migrated.match(/Box\s*([1-9])\b/i);
      if (m) {
        resolvedBox = parseInt(m[1], 10);
        source = "fallback_label";
      }
    }

    if (!resolvedBox || !nb.boxes[String(resolvedBox)]) {
      return {
        valid: false,
        box: null,
        source: "unmapped",
        kinerjaAxis: kinAxis || "",
        potensialAxis: potNorm || "",
        canonicalLabel: String(fallbackTipeBox || ""),
        shortName: "Belum Terpetakan",
        successionStatus: "Belum Terpetakan",
        zone: "unmapped",
        isSuccessionAgency: false,
        isSuccessionNational: false,
        recommendations: []
      };
    }

    var info = nb.boxes[String(resolvedBox)];
    return {
      valid: true,
      box: info.box,
      source: source,
      kinerjaAxis: info.kinerja,
      potensialAxis: info.potensial,
      canonicalLabel: info.canonicalLabel,
      shortName: info.shortName,
      successionStatus: info.successionStatus,
      zone: info.zone,
      isSuccessionAgency: Boolean(info.isSuccessionAgency),
      isSuccessionNational: Boolean(info.isSuccessionNational),
      recommendations: info.recommendations.slice()
    };
  }

  function bknClassifyUrgency_(diffDays) {
    if (diffDays < 0) {
      return {
        urgency: "Kadaluarsa",
        urgencyLabel: "Lewat " + Math.abs(diffDays) + " Hari",
        badgeClass: "bg-dark text-white border"
      };
    }
    if (diffDays <= SHARED_BKN_RULES.alertDaruratDays) {
      return {
        urgency: "Darurat",
        urgencyLabel: "Sisa " + diffDays + " Hari",
        badgeClass: "bg-danger text-white"
      };
    }
    if (diffDays <= SHARED_BKN_RULES.alertSiagaDays) {
      return {
        urgency: "Siaga",
        urgencyLabel: "Sisa " + diffDays + " Hari",
        badgeClass: "bg-warning text-dark"
      };
    }
    if (diffDays <= SHARED_BKN_RULES.alertWaspadaDays) {
      return {
        urgency: "Waspada",
        urgencyLabel: "Sisa " + diffDays + " Hari",
        badgeClass: "bg-info text-dark"
      };
    }
    return null;
  }

  function buildUnifiedAlerts_(asnList, refDateInput, options) {
    var refDate = bknParseDate_(refDateInput) || new Date();
    refDate = new Date(refDate.getFullYear(), refDate.getMonth(), refDate.getDate());
    var opts = options || {};
    var allowedOpdSet = null;
    if (Array.isArray(opts.allowedOpds) && opts.allowedOpds.length > 0) {
      allowedOpdSet = {};
      for (var ao = 0; ao < opts.allowedOpds.length; ao++) {
        var k = String(opts.allowedOpds[ao] || "").trim().toLowerCase();
        if (k) allowedOpdSet[k] = true;
      }
    }

    var urgentAlerts = [];
    var bupAlerts = [];
    var cntDarurat = 0;
    var cntSiaga = 0;
    var cntWaspada = 0;
    var cntKadaluarsa = 0;
    var cntKontrak = 0;
    var cntKgb = 0;
    var cntKp = 0;

    var list = asnList || [];
    for (var i = 0; i < list.length; i++) {
      var item = list[i];
      if (!item) continue;
      var nip = String(item.nip || "").trim();
      var nama = String(item.nama || "-").trim();
      var opd = String(item.opd || "-").trim();
      if (!nip && !nama) continue;
      if (allowedOpdSet && !allowedOpdSet[opd.toLowerCase()]) continue;

      var isPppk = bknIsPppkItem_(item);

      // 1. Kontrak Kerja PPPK (<= 90 hari atau kadaluarsa)
      if (isPppk) {
        var tglAkhir = bknParseDate_(item.tgl_sk_pns);
        var isEstKontrak = false;
        if (!tglAkhir && item.tgl_sk_cpns) {
          var sDate = bknParseDate_(item.tgl_sk_cpns);
          if (sDate) tglAkhir = new Date(sDate.getFullYear() + 1, sDate.getMonth(), sDate.getDate());
        }
        if (!tglAkhir && nip.length === 18) {
          var thnA = parseInt(nip.substring(8, 12), 10);
          if (thnA >= 2019 && thnA <= 2035) {
            tglAkhir = new Date(thnA + 1, 11, 31);
            isEstKontrak = true;
          }
        }
        if (tglAkhir) {
          var diffK = Math.ceil((tglAkhir.getTime() - refDate.getTime()) / 86400000);
          var urgK = bknClassifyUrgency_(diffK);
          if (urgK) {
            cntKontrak++;
            if (urgK.urgency === "Kadaluarsa") cntKadaluarsa++;
            else if (urgK.urgency === "Darurat") cntDarurat++;
            else if (urgK.urgency === "Siaga") cntSiaga++;
            else if (urgK.urgency === "Waspada") cntWaspada++;

            urgentAlerts.push({
              id_record: item.id_record || "",
              nip: nip,
              nama: nama,
              jabatan: item.jabatan || "-",
              opd: opd,
              status_pegawai: item.status_pegawai || "PPPK",
              jenisAlert: "Kontrak PPPK",
              tglTarget: bknFormatIsoDate_(tglAkhir),
              tglTargetHuman: bknFormatHumanDate_(tglAkhir),
              diffDays: diffK,
              urgency: urgK.urgency,
              urgencyLabel: urgK.urgencyLabel,
              badgeClass: urgK.badgeClass,
              isEstimated: isEstKontrak,
              sopNote: "Evaluasi perpanjangan perjanjian kerja PPPK"
            });
          }
        }
      }

      // 2. Kenaikan Gaji Berkala / KGB PNS & PPPK (Penjagaan H-90 hari & Batas SPKGB H-60 hari)
      var kgbProj = calculateKgbProjection_(item, refDate);
      if (kgbProj.applicable && !kgbProj.isMaxMkg && kgbProj.diffDays !== null && kgbProj.diffDays >= -90 && kgbProj.diffDays <= SHARED_BKN_RULES.alertWaspadaDays) {
        var urgKgb = bknClassifyUrgency_(kgbProj.diffDays);
        if (urgKgb) {
          cntKgb++;
          if (urgKgb.urgency === "Kadaluarsa") cntKadaluarsa++;
          else if (urgKgb.urgency === "Darurat") cntDarurat++;
          else if (urgKgb.urgency === "Siaga") cntSiaga++;
          else if (urgKgb.urgency === "Waspada") cntWaspada++;

          urgentAlerts.push({
            id_record: item.id_record || "",
            nip: nip,
            nama: nama,
            jabatan: item.jabatan || "-",
            opd: opd,
            status_pegawai: item.status_pegawai || (isPppk ? "PPPK" : "PNS"),
            jenisAlert: "KGB",
            tglTarget: kgbProj.nextKgbIso,
            tglTargetHuman: kgbProj.nextKgbDate,
            diffDays: kgbProj.diffDays,
            urgency: urgKgb.urgency,
            urgencyLabel: urgKgb.urgencyLabel,
            badgeClass: urgKgb.badgeClass,
            isEstimated: kgbProj.isEstimated,
            sopNote: "MKG " + kgbProj.nextMkgYears + " Thn | Batas terbit SPKGB/SK: " + kgbProj.spkgbDeadlineText
          });
        }
      }

      // 3. Kenaikan Pangkat PNS (12 Periode PerBKN 4/2025: Jendela Usul SIASN <= 90 hari)
      if (!isPppk) {
        var kpProj = calculateKpEligibility_(item, refDate);
        if (kpProj.applicable && !kpProj.isPeakRank && kpProj.isKpDue && kpProj.diffDays !== undefined && kpProj.diffDays >= -30 && kpProj.diffDays <= SHARED_BKN_RULES.alertWaspadaDays) {
          var urgKp = bknClassifyUrgency_(kpProj.diffDays);
          if (urgKp) {
            cntKp++;
            if (urgKp.urgency === "Kadaluarsa") cntKadaluarsa++;
            else if (urgKp.urgency === "Darurat") cntDarurat++;
            else if (urgKp.urgency === "Siaga") cntSiaga++;
            else if (urgKp.urgency === "Waspada") cntWaspada++;

            urgentAlerts.push({
              id_record: item.id_record || "",
              nip: nip,
              nama: nama,
              jabatan: item.jabatan || "-",
              opd: opd,
              status_pegawai: item.status_pegawai || "PNS",
              jenisAlert: "Kenaikan Pangkat",
              tglTarget: kpProj.nextKpIso,
              tglTargetHuman: kpProj.nextKpText,
              diffDays: kpProj.diffDays,
              urgency: urgKp.urgency,
              urgencyLabel: urgKp.urgencyLabel,
              badgeClass: urgKp.badgeClass,
              isEstimated: kpProj.isEstimated,
              sopNote: "Usul SIASN: " + (kpProj.siasnWindow ? kpProj.siasnWindow.windowText : "-")
            });
          }
        }

        // 4. Bagian B: Persiapan Pensiun BUP PNS (<= 15 Bulan: DPCP H-15 s.d. Usul SIASN H-6)
        var penProj = calculatePensiunProjection_(item, refDate);
        if (penProj.applicable && penProj.isDpcpWindow15M) {
          bupAlerts.push({
            id_record: item.id_record || "",
            nip: nip,
            nama: nama,
            jabatan: item.jabatan || "-",
            opd: opd,
            pangkat_golongan: item.pangkat_golongan || "-",
            status_pegawai: "PNS",
            jenisAlert: "Pensiun BUP",
            bupAge: penProj.bupAge,
            tglTarget: penProj.tmtPensiunIso,
            tglTargetHuman: penProj.tmtPensiunText,
            sisaBulan: penProj.sisaBulan,
            diffDays: penProj.diffDays,
            sopStage: penProj.sopStage,
            kpPengabdianEligible: penProj.kpPengabdianEligible
          });
        }
      }
    }

    urgentAlerts.sort(function (a, b) { return a.diffDays - b.diffDays; });
    bupAlerts.sort(function (a, b) { return a.sisaBulan - b.sisaBulan; });

    return {
      list: urgentAlerts,
      urgentAlerts: urgentAlerts,
      bupAlerts: bupAlerts,
      summary: {
        total: urgentAlerts.length,
        darurat: cntDarurat,
        siaga: cntSiaga,
        waspada: cntWaspada,
        kadaluarsa: cntKadaluarsa,
        kontrak: cntKontrak,
        kgb: cntKgb,
        kp: cntKp,
        bup15m: bupAlerts.length
      }
    };
  }

  globalScope.BknRulesEngine = {
    RULES: SHARED_BKN_RULES,
    parseGolonganInfo: parseGolonganInfo_,
    calculateMkgAdjustmentOnPromotion: calculateMkgAdjustmentOnPromotion_,
    calculateKgbProjection: calculateKgbProjection_,
    getSiasnKpWindow: getSiasnKpWindow_,
    calculateJfCreditConversion: calculateJfCreditConversion_,
    calculateKpEligibility: calculateKpEligibility_,
    getBupAge: getBupAge_,
    calculatePensionBenefit: calculatePensionBenefit_,
    calculatePensiunProjection: calculatePensiunProjection_,
    migrateLegacyTipeBoxLabel: migrateLegacyTipeBoxLabel_,
    evaluateNineBox: evaluateNineBox_,
    buildUnifiedAlerts: buildUnifiedAlerts_
  };
})(typeof window !== 'undefined' ? window : globalThis);
