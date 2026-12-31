# Sistem Informasi Bank Data ASN - BKPSDM Kabupaten Lebong

Aplikasi web manajemen basis data Aparatur Sipil Negara (PNS, CPNS, dan PPPK) untuk Badan Kepegawaian dan Pengembangan Sumber Daya Manusia (BKPSDM) Pemerintah Kabupaten Lebong. Sistem ini menggunakan arsitektur terpisah (*decoupled*) antara antarmuka statis di GitHub Pages dan gateway JSON RPC di Google Apps Script yang terhubung ke Google Sheets, Google Drive, serta layanan pengingat email terjadwal.

## Akses Aplikasi Produksi

- Portal Login Operator OPD & Administrator: https://sekretariatbkpsdmlebong.github.io/bank-data-asn-lebong/
- Halaman Publik Cek Data & Proyeksi Layanan ASN: https://sekretariatbkpsdmlebong.github.io/bank-data-asn-lebong/cek-asn.html

## Fitur Utama

- Manajemen profil ASN terpusat dengan validasi anatomi NIP 18 digit standar BKN (Perka BKN No. 22 Tahun 2007), tempat sampah pemulihan data (*soft delete* ke `Trash_ASN`), riwayat karir (`Riwayat_Karir`), dan jejak audit perubahan kolom (*before -> after* di `Log_Aktivitas`).
- Kontrol akses berbasis peran (RBAC) 3 tingkat (`admin`, `operator_opd`, `user`) dengan isolasi unit kerja Multi-OPD eksklusif (1 OPD dikelola maksimal oleh 1 akun Operator OPD aktif).
- Engine aturan kepegawaian *Single Source of Truth* (SSOT) yang dikompilasi otomatis dari dokumen regulasi `doc/*.md` ke backend dan frontend dengan verifikasi paritas hash SHA-256:
  - Pemetaan Manajemen Talenta 9-Box (Sumbu Y = Kinerja SKP, Sumbu X = Potensial) sesuai PermenPANRB No. 3 Tahun 2020 jo. PermenPANRB No. 20 Tahun 2025.
  - Proyeksi Kenaikan Gaji Berkala (KGB) tangga MKG ganjil/genap, pengecualian 1 tahun pertama Golongan `II/a` dan PPPK Golongan `V`, batas MKG maksimal, serta batas terbit SPKGB H-2 bulan sesuai PP No. 5 Tahun 2024 & Perpres No. 11 Tahun 2024.
  - Proyeksi Kenaikan Pangkat (KP) 12 periode tahunan, jendela usul SIASN (`16 N-2 s.d. 15 N-1`), konversi Angka Kredit Jabatan Fungsional, dan batas pangkat puncak sesuai PerBKN No. 3 Tahun 2023 & PerBKN No. 4 Tahun 2025.
  - Proyeksi Batas Usia Pensiun (BUP `58 / 60 / 65 / 70` tahun), TMT Pensiun tanggal 1 bulan berikutnya, jadwal DPCP H-15 bulan & usul SIASN H-6 bulan, serta hak persentase pensiun pokok khusus PNS sesuai PP No. 11 Tahun 2017 jo. PP No. 17 Tahun 2020.
- Halaman mandiri publik (`cek-asn.html`) bagi pegawai untuk mengecek ringkasan profil dan proyeksi KGB, KP, serta Pensiun BUP menggunakan verifikasi NIP 18 digit + Tanggal Lahir, dilengkapi *Server-Side Field Allowlist Projection* (*zero data leakage*), anti-enumerasi NIP, *honeypot*, dan *rate limiting* 3 lapis berbasis `CacheService`.
- Pengelolaan berkas digital E-Arsip per pegawai di Google Drive (6 kategori dokumen wajib) serta pencetakan Lembar Biodata PDF resmi ber-QR Code yang dapat diverifikasi daring.
- Impor massal dan ekspor nominatif format Excel (`.xlsx` kompatibel SIASN BKN) maupun laporan PDF lanskap, serta pengingat email mingguan otomatis setiap Senin pukul 08:00 WIB dan pencadangan harian database ke Google Drive (retensi 30 arsip terbaru).

## Tumpukan Teknologi

- **Frontend**: HTML5 semantik, CSS3 (*custom properties* tema terang/gelap BKPSDM Teal `#0f5c56` & Emas `#b47d1e`), JavaScript ES6, Bootstrap 5.3.3, Bootstrap Icons 1.11.3, jQuery 3.7.1 & DataTables 1.13.8 (khusus portal utama `index.html`), SheetJS (`xlsx` 0.18.5), jsPDF 2.5.1 + AutoTable 3.8.2, SweetAlert2 11, dan `qrcode-generator` 1.4.4 (seluruh aset CDN diproteksi *Subresource Integrity* / SRI).
- **Backend API**: Google Apps Script (Runtime V8, zona waktu `Asia/Jakarta`) sebagai gateway RPC JSON (`ContentService`).
- **Penyimpanan & Layanan Cloud**: Google Sheets (basis data relasional-tabular 7 sheet), Google Drive (`DriveApp` untuk E-Arsip dan cadangan database), Google Apps Script `CacheService` (sesi, *chunked dataset cache*, dan *rate limiter*), `PropertiesService` (*password pepper* `AUTH_PEPPER`), `LockService` (kontrol konkurensi tulis), dan `MailApp` / `ScriptApp` Triggers.
- **Kompilator Aturan & Pengujian**: Node.js (`node:vm`, `node:assert`, `node:crypto`) untuk kompilasi SSOT `scripts/sync_bkn_rules.js` dan suite 42 unit test `tests/run_tests.js`.
- **Hosting & Deployment**: GitHub Pages (frontend statis & WebView APK Android) dan `@google/clasp` (sinkronisasi kode dan versi deployment Google Apps Script).

## Prasyarat

- **Node.js** versi 18 atau lebih baru (untuk menjalankan kompilator aturan SSOT dan suite unit test).
- **Git** (untuk pengelolaan versi dan publikasi ke GitHub Pages).
- **Google Clasp CLI** (`npm install -g @google/clasp`) dengan sesi login Google pemilik proyek Apps Script (`clasp login`).
- **Python 3** (opsional, untuk menjalankan server HTTP statis lokal saat pengujian antarmuka browser).

## Memulai Pengembangan Lokal

### 1. Menyiapkan Direktori Proyek

Untuk mengkloning repositori frontend GitHub Pages saja:

```bash
git clone https://github.com/sekretariatbkpsdmlebong/bank-data-asn-lebong.git
cd bank-data-asn-lebong
```

Pada lingkungan kerja penuh (*monorepo workspace*), direktori proyek terdiri atas `backend-gas/`, `frontend-github-pages/`, `doc/`, `scripts/`, dan `tests/`.

### 2. Mengonfigurasi Endpoint Backend pada Frontend

Pastikan file `frontend-github-pages/js/config.js` (atau `js/config.js` pada root repo GitHub Pages) mengarah ke URL Web App Google Apps Script (`/exec`) yang aktif:

```javascript
window.APP_CONFIG = {
  GAS_API_URL: "https://script.google.com/macros/s/<DEPLOYMENT_ID_ANDA>/exec",
  REQUEST_TIMEOUT_MS: 60000,
};
```

### 3. Mengompilasi Aturan Regulasi BKN (SSOT)

Apabila Anda memperbarui spesifikasi aturan pada `doc/9box.md`, `doc/berkala.md`, `doc/kenaikanpangkat.md`, atau `doc/pensiun.md`, jalankan kompilator SSOT agar engine di backend GAS dan frontend JS diperbarui secara identik:

```bash
node scripts/sync_bkn_rules.js
```

### 4. Menjalankan Suite Pengujian Otomatis

Pastikan seluruh 42 unit test lulus sebelum menayangkan perubahan:

```bash
node tests/run_tests.js
```

### 5. Menjalankan Server Statis Lokal

Jalankan server HTTP statis dari folder `frontend-github-pages/`:

```bash
python -m http.server 8125 --bind 127.0.0.1 --directory frontend-github-pages
```

Buka di peramban:
- Portal Login & Dashboard: `http://127.0.0.1:8125/index.html`
- Halaman Cek Data ASN Publik: `http://127.0.0.1:8125/cek-asn.html`

## Arsitektur Sistem

### Struktur Direktori

```text
├── .clasp.json                      # Konfigurasi koneksi Clasp ke proyek GAS (rootDir: backend-gas)
├── doc/                             # Sumber aturan utama (Single Source of Truth) + blok BKN_RULES_SPEC
│   ├── 9box.md                      # Aturan matriks Manajemen Talenta 9-Box
│   ├── berkala.md                   # Aturan tangga MKG & Kenaikan Gaji Berkala (KGB)
│   ├── kenaikanpangkat.md           # Aturan KP 12 periode, konversi AK JF, & pangkat puncak
│   └── pensiun.md                   # Aturan BUP PNS, TMT pensiun, tahapan SOP, & rumus pensiun pokok
├── scripts/
│   └── sync_bkn_rules.js            # Kompilator & validator silang doc/*.md -> engine GAS & JS
├── backend-gas/                     # Kode sumber Backend Google Apps Script (V8)
│   ├── 01_Config.gs                 # Konstanta sheet, sesi, cache chunked, rate limit, & helper sanitasi
│   ├── 01b_Bkn_Rules_Engine.gs      # [AUTO-GENERATED] Engine kalkulasi aturan BKN sisi server
│   ├── 02_WebApp.gs                 # Endpoint doGet health-check, doPost RPC allowlist, logo, & verifikasi QR
│   ├── 03_Auth_Users.gs             # Hash sandi SHA-256 v2 (salt + pepper 500 iterasi), sesi, & RBAC Multi-OPD
│   ├── 04_Database_Master.gs        # Inisialisasi sheet, migrasi skema non-destruktif, & CRUD Master Referensi
│   ├── 05_Asn_Service.gs            # getAppData, anatomi/validasi NIP, CRUD/impor ASN, & publicLookupAsnByNip
│   ├── 06_EArsip_Service.gs         # Manajemen folder & berkas E-Arsip Google Drive serta PDF Biodata ber-QR
│   ├── 07_Alerts_Backup_Logs.gs     # Audit trail Log_Aktivitas, backup Drive otomatis, & email pengingat Senin
│   ├── 08_Riwayat_Service.gs        # Pencatatan & sinkronisasi Riwayat_Karir pegawai
│   └── appsscript.json              # Manifes GAS (Asia/Jakarta, Web App USER_DEPLOYING / ANYONE_ANONYMOUS)
├── frontend-github-pages/           # Repositori produksi GitHub Pages (branch main)
│   ├── .nojekyll                    # Menonaktifkan pemrosesan Jekyll di GitHub Pages
│   ├── fav.ico                      # Favicon multi-resolusi (16x16, 32x32, 48x48, 64x64) logo Kab. Lebong
│   ├── index.html                   # Portal SPA utama (Login, Dashboard Analitik/OPD, Data ASN, Master, Audit, User)
│   ├── cek-asn.html                 # Halaman publik mandiri cek ringkasan profil & proyeksi ASN via NIP
│   ├── css/
│   │   └── styles.css               # Sistem desain tema terang/gelap, responsif mobile 375px, & aturan cetak
│   └── js/
│       ├── config.js                # Konfigurasi GAS_API_URL (/exec) & batas waktu request
│       ├── api-bridge.js            # Proxy google.script.run -> fetch POST text/plain bebas CORS preflight
│       ├── bkn-rules-engine.js      # [AUTO-GENERATED] Engine kalkulasi aturan BKN sisi klien
│       ├── core.js                  # State global SPA, sinkronisasi tema, utilitas tanggal/NIP, & unduh WebView
│       ├── dashboard-charts.js      # Kartu KPI, grafik distribusi, SVG Heatmap 9-Box, & panel Operator OPD
│       ├── asn-export-import.js     # Ekspor/impor Excel SIASN, cetak PDF rekapitulasi, & Lembar Biodata QR
│       ├── features-init.js         # Pengikatan event SPA, form modal ASN, E-Arsip, Riwayat, & Manajemen User
│       └── public-cek-asn.js        # Logika vanilla JS khusus cek-asn.html (tanpa dependensi jQuery/DataTables)
└── tests/
    └── run_tests.js                 # Suite 42 unit test terisolasi menggunakan node:vm
```

### Siklus Permintaan API Bebas CORS Preflight

Google Apps Script Web App melakukan pengalihan (*HTTP 302 redirect*) ke domain `script.googleusercontent.com` dan tidak melayani metode `OPTIONS` (*CORS preflight*). Untuk mengatasinya secara bersih:

1. Frontend memanggil `google.script.run.withSuccessHandler(...).withFailureHandler(...).<namaAksi>(...args)`.
2. `js/api-bridge.js` mencegat pemanggilan tersebut melalui `Proxy` dan mengirim `fetch(GAS_API_URL, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ action, args }) })`.
3. `doPost(e)` di `backend-gas/02_WebApp.gs` mengurai payload JSON dan mencocokkan `action` terhadap daftar putih `getApiHandlerMap_()` (29 fungsi resmi). Fungsi internal berakhiran `_` maupun fungsi sensitif seperti `setupDatabase` ditolak otomatis.
4. Untuk aksi terautentikasi, backend memverifikasi token sesi melalui `verifySession_(token, roleRequirement)` di `CacheService` (masa aktif bergulir 6 jam, batas usia sesi absolut 24 jam, dan mendukung pencabutan sesi lintas perangkat `USER_REVOKED_AT_<id_user>`).
5. Untuk aksi publik `publicLookupAsnByNip`, backend menjalankan pemeriksaan *honeypot*, *rate limiting* 3 lapis, validasi NIP + Tanggal Lahir anti-enumerasi, pembacaan *Two-Tier Read-Only Cache*, lalu mengembalikan proyeksi DTO daftar putih (*zero data leakage*).

### Skema Basis Data Google Sheets

Spreadsheet backend mengelola 7 tab (dibuat/dimigrasi secara non-destruktif oleh `setupDatabase` dan `ensureAsnSchema_`):

```text
Data_ASN
├── Kolom Inti (1-14): id_record, nip, nama, jabatan, pangkat_golongan, eselon, opd,
│                      tipe_box, pendidikan, status_pegawai, tgl_sk_cpns, tgl_sk_pns,
│                      updated_at, updated_by
└── Kolom Teknis Regulasi BKN (di-append setelah updated_by):
    tmt_pangkat_terakhir, tmt_jabatan_terakhir, tmt_kgb_terakhir, mkg_tahun, mkg_bulan,
    tahun_tunda_kgb, jenjang_jf, angka_kredit_kumulatif, predikat_kinerja,
    kinerja_2thn_status, tingkat_potensial, status_disiplin, gaji_pokok_terakhir,
    serta kolom kategori kustom dinamis dari Master_Referensi.

Master_Referensi
└── Kolom referensi dropdown: Pangkat_Golongan, Eselon, OPD, Tipe_Box,
    Pendidikan_Terakhir, Status_Kepegawaian, + kategori kustom tambahan.

Users
└── id_user, username, password_hash (format v2$<salt16>$<sha256_500x>),
    nama_lengkap, role (admin | operator_opd | user), status_aktif, opd_akses (dipisah " || ").

E_Arsip
└── id_arsip, nip, nama_pegawai, kategori, nama_file, file_id, view_url,
    download_url, uploaded_at, uploaded_by, catatan (termasuk dukungan alias_ids QR biodata).

Riwayat_Karir
└── id_riwayat, nip, nama_pegawai, jenis_riwayat, nomor_sk, tgl_sk, tmt_berlaku,
    pangkat_golongan, jabatan, opd, mkg_tahun, mkg_bulan, keterangan, recorded_at, recorded_by.

Trash_ASN
└── Menyimpan baris ASN yang dihapus beserta snapshot JSON baris penuh untuk pemulihan utuh.

Log_Aktivitas
└── timestamp, username, nama_lengkap, aksi, target, detail_perubahan.
```

### Keamanan & Privasi Endpoint Publik (`publicLookupAsnByNip`)

Endpoint publik dirancang dengan prinsip *Zero Data Leakage* di sisi server:

- **Input Wajib**: `nip` (18 digit angka) dan `tgl_lahir` (`YYYY-MM-DD`), ditambah field jebakan bot `hp_trap`.
- **Pesan Anti-Enumerasi Seragam**: Kegagalan akibat anatomi NIP tidak valid, tanggal lahir tidak cocok, maupun NIP tidak terdaftar di `Data_ASN` menghasilkan kode `NOT_FOUND_OR_MISMATCH` dengan pesan identik agar pihak luar tidak dapat memindai daftar NIP terdaftar.
- **Rate Limiting `CacheService` Berbasis Time-Bucket**:
  - Maksimal `5` permintaan per `5` menit untuk 1 NIP yang sama (`PUB_RL_NIP_<nip>_<epoch5Min>`).
  - Maksimal `20` kegagalan verifikasi per menit secara global (`PUB_RL_FAIL_<epochMin>`).
  - Maksimal `45` permintaan total per menit secara global (`PUB_RL_GLOB_<epochMin>`).
- **Isolasi Sheet & Tanpa Tulis Sheet**: Endpoint publik hanya membaca `Data_ASN` (memanfaatkan cache `PUB_ASN_V1_` dan `ASN_APP_DATA_V2_` yang otomatis ter-invalidasi saat Admin/Operator mengubah data) serta tidak pernah membuka atau menulisi `E_Arsip`, `Users`, `Trash_ASN`, `Riwayat_Karir`, maupun `Log_Aktivitas`.
- **Atribut yang Dihapus Ketat dari Payload JSON Publik**: Tautan/daftar berkas E-Arsip Google Drive, `gaji_pokok_terakhir` beserta nominal Rupiah pensiun (`pensionBenefit`), `status_disiplin`, `predikat_kinerja`, `kinerja_2thn_status`, `tingkat_potensial`, `tipe_box` (9-Box), catatan substantif internal (`substantiveNotes`), serta `id_record` dan `updated_by`.

## Konfigurasi Parameter

### Frontend (`frontend-github-pages/js/config.js`)

| Parameter | Deskripsi | Nilai Default |
| :--- | :--- | :--- |
| `GAS_API_URL` | URL penuh Web App Google Apps Script berakhiran `/exec` | URL deployment produksi aktif |
| `REQUEST_TIMEOUT_MS` | Batas waktu tunggu permintaan HTTP POST ke GAS (milidetik) | `60000` (60 detik) |

### Backend (`backend-gas/01_Config.gs` & `ScriptProperties`)

| Konstanta / Properti | Lokasi | Deskripsi | Nilai Default |
| :--- | :--- | :--- | :--- |
| `AUTH_PEPPER` | `ScriptProperties` | Pepper acak sisi server yang dibuat otomatis saat hashing sandi v2 pertama kali | Dibangkitkan otomatis (`UUID`) |
| `LOGO_FILE_ID` | `01_Config.gs` | ID file gambar logo Kabupaten Lebong di Google Drive | Terkonfigurasi |
| `SESSION_DURATION` | `01_Config.gs` | Durasi sesi aktif bergulir di `CacheService` (detik) | `21600` (6 jam) |
| `SESSION_MAX_LIFETIME_MS` | `01_Config.gs` | Batas usia sesi absolut sejak login sebelum wajib login ulang | `86400000` (24 jam) |
| `APP_DATA_CACHE_TTL` | `01_Config.gs` | TTL cache dataset compact `Data_ASN` (di-invalidasi otomatis saat mutasi) | `300` (5 menit) |
| `PUBLIC_LOOKUP_CACHE_TTL` | `01_Config.gs` | TTL cache hasil proyeksi per-NIP pada endpoint publik | `600` (10 menit) |
| `PUBLIC_RL_PER_NIP_5MIN` | `01_Config.gs` | Batas maksimal pengecekan publik per NIP dalam jendela 5 menit | `5` |
| `PUBLIC_RL_MAX_FAIL_PER_MIN` | `01_Config.gs` | Batas maksimal kegagalan pencarian publik global per menit | `20` |
| `PUBLIC_RL_GLOBAL_PER_MIN` | `01_Config.gs` | Batas maksimal seluruh permintaan pencarian publik per menit | `45` |
| `MAX_BACKUP_RETENTION` | `01_Config.gs` | Jumlah maksimal file cadangan spreadsheet terbaru di Google Drive | `30` |

## Daftar Perintah

| Perintah | Deskripsi |
| :--- | :--- |
| `node scripts/sync_bkn_rules.js` | Mengompilasi blok aturan dari `doc/*.md` ke `backend-gas/01b_Bkn_Rules_Engine.gs` dan `frontend-github-pages/js/bkn-rules-engine.js` |
| `node tests/run_tests.js` | Menjalankan seluruh 42 unit test backend & frontend dalam sandbox `node:vm` |
| `clasp status` | Memeriksa daftar file `backend-gas/` yang dilacak untuk diunggah ke Google Apps Script |
| `clasp push -f` | Mengunggah seluruh file `.gs` dan `appsscript.json` dari `backend-gas/` ke Google Apps Script |
| `clasp deployments` | Menampilkan daftar ID dan nomor versi deployment Web App GAS |
| `clasp deploy -i <DEPLOYMENT_ID> -d "<Deskripsi>"` | Memperbarui deployment Web App eksisting ke versi baru tanpa mengubah URL `/exec` |
| `python -m http.server 8125 --bind 127.0.0.1 --directory frontend-github-pages` | Menjalankan server pratinjau lokal frontend di port `8125` |

## Pengujian Otomatis

Suite pengujian berada di `tests/run_tests.js` dan dapat dijalankan langsung tanpa dependensi npm eksternal:

```bash
node tests/run_tests.js
```

Suite ini memuat kode asli `backend-gas/*.gs` dan `frontend-github-pages/js/*.js` ke dalam dua konteks VM terisolasi (`gsSandbox` dan `feSandbox`) serta memverifikasi 42 skenario yang mencakup:

- Konsistensi parser anatomi & validasi NIP 18 digit PNS vs PPPK antara backend dan frontend.
- Isolasi hak akses `operator_opd` (1 OPD dan Multi-OPD `||`) serta deteksi konflik eksklusivitas OPD.
- Paritas hash SHA-256 (`rulesHash`) antara dokumen sumber `doc/*.md`, engine backend GAS, dan engine frontend JS.
- Akurasi pemetaan matriks 9-Box, zona suksesi, migrasi non-destruktif label lama, dan render SVG Heatmap (`Y = KINERJA`, `X = POTENSIAL`).
- Akurasi perhitungan tangga MKG KGB (pola genap, ganjil, `0 -> 1 -> 3` pada Gol. `II/a` dan PPPK Gol. `V`, pengurangan MKG pindah golongan, penundaan Pasal 13 PP 7/1977, dan batas MKG maksimal).
- Akurasi perhitungan KP 12 periode PerBKN 4/2025, jendela usul SIASN, konversi AK JF PerBKN 3/2023, KP struktural 1 tingkat di bawah jenjang, dan pangkat puncak pendidikan.
- Akurasi BUP PNS (`58 / 60 / 65 / 70` tahun), TMT Pensiun tanggal 1 bulan berikutnya, rumus hak pensiun `40%-75%`, kelayakan KP Pengabdian, dan pemisahan pengingat mingguan 2 bagian (`<= 90 hari` vs BUP `<= 15 bulan`).
- Keamanan gateway `doPost` allowlist, audit *Zero Data Leakage* pada `publicLookupAsnByNip`, anti-enumerasi NIP + Tanggal Lahir, *honeypot*, *rate limiting* `CacheService`, isolasi `Trash_ASN`, *Two-Tier caching* + auto-invalidasi, serta sanitasi query `?nip=` di `public-cek-asn.js`.

## Panduan Deployment Produksi

### 1. Deployment Backend Google Apps Script (Tanpa Mengubah URL `/exec`)

Pastikan file `.clasp.json` di root workspace mengarah ke `scriptId` proyek GAS dan `"rootDir": "backend-gas"`.

1. Jalankan unit test terlebih dahulu:
   ```bash
   node scripts/sync_bkn_rules.js
   node tests/run_tests.js
   ```
2. Unggah kode terbaru dan perbarui deployment aktif (*in-place update* agar URL `/exec` pada frontend dan WebView APK tetap sama):
   ```bash
   clasp push -f
   clasp deploy -i <DEPLOYMENT_ID_AKTIF> -d "Deskripsi rilis"
   ```
3. Apabila inisialisasi pada spreadsheet kosong baru pertama kali dilakukan, buka Editor Apps Script dan jalankan fungsi `setupDatabase()` satu kali, lalu segera masuk sebagai `admin` di aplikasi web untuk mengganti kata sandi awal.
4. Verifikasi endpoint dengan mengakses URL `/exec` melalui `GET` (peramban atau `curl`); server akan mengembalikan JSON `{"ok": true, ...}`.

### 2. Deployment Frontend ke GitHub Pages

Repositori GitHub Pages berada di dalam direktori `frontend-github-pages/` (branch `main`, ditayangkan dari root `/`):

```bash
git -C frontend-github-pages status
git -C frontend-github-pages add .
git -C frontend-github-pages commit -m "deskripsi perubahan"
git -C frontend-github-pages push origin main
```

Pastikan pengaturan repositori GitHub pada **Settings -> Pages** diatur ke **Deploy from a branch**, branch **`main`**, folder **`/ (root)`**, serta file `.nojekyll`, `index.html`, `cek-asn.html`, `fav.ico`, `css/`, dan `js/` tetap berada di root branch `main`.

## Pemecahan Masalah

### 1. Error `"Respons backend GAS bukan JSON valid"` saat Login atau Cek NIP

- **Penyebab**: Deployment Web App di Google Apps Script belum diatur ke akses publik anonim sehingga Google mengembalikan halaman HTML login akun Google.
- **Solusi**: Buka Google Apps Script -> **Deploy -> Manage deployments -> Edit**, pastikan **Execute as** diatur ke **`Me`** dan **Who has access** diatur ke **`Anyone`**, lalu simpan versi baru pada ID deployment yang sama.

### 2. Unit Test ke-14 Gagal (`SSOT Paritas Hash & Struktur`)

- **Penyebab**: Blok spesifikasi `BKN_RULES_SPEC` di salah satu file `doc/*.md` diubah tanpa menjalankan ulang kompilator, atau nilai di JSON tidak sinkron dengan teks tabel Markdown-nya.
- **Solusi**: Periksa kesesuaian angka tabel Markdown di `doc/*.md`, jalankan `node scripts/sync_bkn_rules.js`, lalu ulangi `node tests/run_tests.js`.

### 3. Akun Terkunci Saat Login (`"Akun dikunci sementara selama 15 menit"`)

- **Penyebab**: Proteksi *brute-force* di `03_Auth_Users.gs` mengunci username di `CacheService` selama 900 detik setelah 5 kali salah kata sandi berturut-turut.
- **Solusi**: Tunggu 15 menit hingga kunci `LOCKOUT_LOGIN_<username>` kedaluwarsa otomatis, atau minta Administrator mereset kata sandi melalui menu **Manajemen Pengguna**.

### 4. Halaman Publik Menampilkan `"Batas Permintaan Sementara Tercapai"` (`RATE_LIMITED`)

- **Penyebab**: Permintaan ke `publicLookupAsnByNip` melampaui batas `5` pengecekan per 5 menit untuk satu NIP, `20` kegagalan per menit, atau `45` permintaan global per menit.
- **Solusi**: Tunggu hitung mundur pada layar selesai (1 hingga 5 menit sesuai jendela *time-bucket*), lalu periksa kembali ketepatan 18 digit NIP dan Tanggal Lahir sebelum mengirim ulang.

### 5. Logo Instansi Tidak Muncul di Halaman Login / `cek-asn.html`

- **Penyebab**: Izin baca `DriveApp` pada file logo (`LOGO_FILE_ID`) belum diotorisasi oleh pemilik script atau akses berbagi file logo di Google Drive masih tertutup.
- **Solusi**: Buka Editor Google Apps Script dan jalankan fungsi `tesIzinLogo()` satu kali untuk menyetujui otorisasi `DriveApp`/`UrlFetchApp`, serta pastikan file logo di Google Drive memiliki izin lihat bagi siapa saja yang memiliki tautan. Selama logo belum termuat, antarmuka otomatis menampilkan ikon fallback bawaan tanpa merusak tata letak.
