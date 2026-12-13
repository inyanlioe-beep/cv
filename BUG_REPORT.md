# Laporan Bug CV Atelier

Pembaruan audit: 11 Desember 2026

## Ringkasan

Enam temuan pada audit sebelumnya sudah ditinjau ulang. Semuanya ditangani; temuan OCR diuji ulang pada PDF hasil scan dan berhasil dibaca. API kini tetap ditujukan untuk penggunaan lokal di komputer yang sama. Audit ulang 12 Desember menemukan dan memperbaiki empat cacat tambahan pada parser lokal (lihat bagian pembaruan di bawah). Audit 13 Desember menemukan sembilan cacat baru (satu kritis: frontend gagal build) — seluruhnya sudah diperbaiki dan diverifikasi pada hari yang sama.

## Temuan dan status

### 1. [Tinggi] Data hasil impor hilang saat halaman dimuat ulang — dimitigasi

Profil hasil ekstraksi memang belum tersimpan sampai pengguna menekan **Simpan perubahan**. Aplikasi sekarang menampilkan konfirmasi browser saat pengguna meninggalkan halaman dengan perubahan belum disimpan. Pesan setelah impor juga meminta pengguna memeriksa lalu menyimpan data. Konfirmasi ini mencegah kehilangan tanpa sengaja; pengguna tetap dapat memilih untuk membuang perubahan.

### 2. [Tinggi] API dapat diakses dari jaringan dan origin sembarang — ditangani untuk penggunaan lokal

API hanya mendengarkan di `127.0.0.1`. Middleware menolak origin selain frontend lokal pada port 5173 dan 3001. Ini membatasi akses lintas origin dan jaringan untuk penggunaan desktop lokal. Jika API kelak perlu dibuka ke LAN atau internet, autentikasi tetap perlu ditambahkan.

### 3. [Sedang] Deskripsi pengalaman dan pendidikan tidak bisa dimasukkan atau diedit — diperbaiki

Form section kini mendukung deskripsi saat menambah dan mengedit pengalaman atau pendidikan. Ekstraksi juga menyertakan baris deskripsi dan bullet yang mengikuti entri.

### 4. [Sedang] PDF hasil scan tidak bisa dibaca — diperbaiki

Jika PDF tidak memiliki teks yang dapat dipakai, server merender hingga tiga halaman dan menjalankan OCR. Model bahasa Inggris dan Indonesia disertakan sebagai dependensi lokal, sehingga OCR tidak perlu mengunduh model saat proses impor berlangsung. PDF scan uji berhasil diproses dengan sumber `ocr` dan confidence 93%.

### 5. [Sedang] Ekstraksi hanya mengambil satu riwayat setelah setiap heading — diperbaiki

Ekstraktor mempertahankan heading aktif, lalu mengenali beberapa pengalaman dan pendidikan sampai heading berikutnya. Uji DOCX dengan dua pengalaman dan dua pendidikan menghasilkan keempat entri beserta deskripsinya.

### 6. [Rendah] File di atas 10 MB mendapat status dan pesan yang salah — diperbaiki

Error batas ukuran sekarang mengembalikan HTTP 413 dengan pesan `Ukuran file maksimal 10 MB.` dalam Bahasa Indonesia.

### Catatan deployment: build frontend tidak disajikan API — diperbaiki

API sekarang menyajikan `client/dist` jika folder build tersedia. README menjelaskan langkah build dan cara menjalankan versi produksi.

## Validasi

- `npm run build`: berhasil untuk server TypeScript dan frontend Vite.
- API produksi: health check 200; frontend build di `/` 200.
- Origin yang tidak diizinkan mendapat 403; origin lokal produksi mendapat header CORS yang benar.
- DOCX uji: dua pengalaman, dua pendidikan, dan empat deskripsi diekstrak. Upload kedua tidak menambah dokumen atau section duplikat.
- PDF scan uji: berhasil diproses melalui OCR dengan confidence 93%; API tetap aktif setelah proses OCR.
- Upload lebih dari 10 MB: mendapat HTTP 413 dan pesan batas ukuran.
- CV sementara yang dipakai untuk pengujian sudah dihapus.

## Batasan

Profil hasil impor masih harus disimpan secara eksplisit; konfirmasi sebelum meninggalkan halaman mencegah kehilangan tanpa sengaja. Pembatasan API saat ini ditujukan untuk aplikasi lokal dan bukan pengganti autentikasi bila server dibuka ke jaringan.


## Pembaruan 12 Desember 2026: audit ulang ekstraksi lokal

Audit ulang menemukan empat cacat pada parser lokal yang dipakai saat AI tidak aktif. Semuanya sudah diperbaiki dan diverifikasi dengan enam file DOCX contoh di folder proyek.

### 7. [Sedang] Deskripsi pengalaman hilang jika baris lebih dari 180 karakter — diperbaiki

Ekstraktor melewati setiap baris yang panjangnya lebih dari 180 karakter. Pada CV contoh, baris deskripsi pengalaman kerap mencapai 186–219 karakter, sehingga deskripsi tersebut hilang tanpa pesan. Batas baris kini dinaikkan ke 1200 karakter (batas deskripsi yang sama dengan pemotongan akhir), sehingga deskripsi panjang tetap tersimpan. Semua enam CV contoh kini menghasilkan deskripsi pengalaman dengan panjang 147–219 karakter.

### 8. [Sedang] Ringkasan tidak terisi saat CV memuat email — diperbaiki

Jalur cadangan ringkasan memakai kondisi `line.length > 45 && !email`. Karena `!email` bernilai salah ketika dokumen memuat email (hampir semua CV), seluruh baris tersaring dan ringkasan kosong bila tidak ada heading `PROFIL`/`SUMMARY`. Kondisi kini mengabaikan baris kontak secara tepat, bukan menonaktifkan seluruh fallback: `(!email || !line.includes(email))`. Ringkasan jatuh kembali ke baris deskriptif terpanjang bila heading tidak ada.

### 9. [Sedang] Headline kosong untuk jabatan di luar daftar kata kunci — diperbaiki

Headline hanya dikenali dari daftar kata kunci bahasa Inggris (designer, developer, engineer, dan sejenisnya). Jabatan seperti "Finance & Accounting Specialist" atau "UX Researcher" menghasilkan headline kosong. Ditambahkan cadangan yang memakai baris tepat setelah nama, dengan penyaring agar baris `Kota, Negara`, heading huruf besar, atau baris kontak tidak salah dianggap headline.

### 10. [Rendah] CV default kedaluwarsa setelah CV id terkecil dihapus — diperbaiki

`defaultCvId` dihitung sekali saat server mulai. Setelah CV dengan id terkecil dihapus, permintaan tanpa `cvId` masih menunjuk id lama dan gagal dengan 404 sampai server dijalankan ulang. Nilai default kini dihitung ulang per permintaan dan mengembalikan `null` bila tidak ada CV.

## Validasi pembaruan 12 Desember 2026

- `npm run build` dan `npm --prefix client run lint`: berhasil tanpa error.
- Enam DOCX contoh: nama, headline, pengalaman, dan deskripsi terekstraksi; deskripsi 147–219 karakter.
- DOCX sintetis dengan deskripsi > 180 karakter: deskripsi tersimpan (regresi sebelumnya hilang).
- DOCX sintetis tanpa heading ringkasan tetapi memuat email: ringkasan terisi.
- OCR gambar PNG: `source=ocr`, confidence 93%.
- OCR PDF hasil scan (tanpa lapisan teks): `source=ocr`, profil terbaca.
- Impor ulang dokumen yang sama: `duplicate=true`, tidak ada dokumen atau section ganda.
- Penghapusan CV id terkecil lalu permintaan tanpa `cvId`: mengembalikan CV yang benar (200), bukan 404.
- Batas 10 MB tetap `413`; tipe tidak didukung tetap `415`; origin tidak diizinkan tetap `403`.

## Pembaruan 12 Desember 2026: pilihan template profesional

Editor template kini menyediakan empat gaya siap pakai yang dipilih dari panel pratinjau:

| Template | Ciri |
| --- | --- |
| Editorial Teal | Sidebar berwarna di kanan, klasik dan rapi |
| Modern Slate | Header penuh berwarna dengan aksen garis tegas |
| Minimal Mono | Satu kolom, tipografi bersih tanpa blok warna |
| Creative Bold | Blok warna besar, kontras tinggi, sidebar berbingkai |

Warna aksen dan ukuran teks berlaku untuk semua template. Pilihan template, warna aksen, dan ukuran teks disimpan di `localStorage` sehingga tetap sama setelah halaman dimuat ulang. Setiap template dicetak tepat satu halaman A4 untuk isi yang wajar, dan tata letak layar menyusut menjadi satu kolom pada lebar di bawah 760 px.

### 13. [Sedang] Sidebar dan header template hilang saat cetak — diperbaiki

Blok `@media print` pada App.css memakai selektor global `aside, header, ... { display: none !important }` yang ditujukan untuk kerangka aplikasi. Karena template juga memakai elemen `<aside>` (sidebar Keahlian/Kontak) dan `<header>` (Modern Slate), keduanya ikut disembunyikan saat mencetak sehingga kolom kanan hilang dan isi CV membungkus menjadi dua halaman. Selektor kini dibatasi ke kerangka aplikasi (`:is(.app > aside, .app > main > header)`).

### 14. [Sedang] Padding cetak berbeda dari pratinjau — diperbaiki

Aturan cetak memakai padding `15mm 16mm 10mm` (56,7/60,5/37,8 px) sedangkan pratinjau memakai `40px 46px 24px`. Area konten cetak menjadi lebih sempit sehingga teks membungkus lebih banyak dan melewati satu halaman. Padding cetak kini sama dengan pratinjau agar hasil cetak sesuai dengan yang terlihat di layar.

## Pembaruan 12 Desember 2026: tampilan cetak tidak sesuai pratinjau

### 11. [Sedang] Cetak memakai tata letak mobile sehingga CV pecah jadi dua halaman — diperbaiki

Pratinjau menampilkan dua kolom dengan sidebar Keahlian dan Kontak di kanan, tetapi hasil cetak menumpuk sidebar ke bawah dan menghasilkan dua lembar. Penyebabnya, aturan `@media (max-width: 760px)` tidak dibatasi ke media layar, sehingga ikut aktif saat mencetak — kertas A4 lebarnya 794 px, dan saat dialog cetak menyusutkan skala, lebar efektif bisa turun di bawah 760 px. Pada kondisi itu `.resume-layout` berubah menjadi satu kolom, sidebar turun ke bawah, dan tinggi dokumen melewati satu halaman A4 (1123 px).

Seluruh breakpoint mobile kini memakai `@media screen and (max-width: 760px)` sehingga tidak berlaku saat cetak (App.css, Collection.css, Sections.css, Template.css). Hasil cetak tetap dua kolom pada semua lebar kertas.

### 12. [Rendah] Kolom kanan halaman pertama kosong pada CV panjang — diperbaiki

`break-inside: avoid` juga diterapkan pada sidebar. Jika sidebar lebih tinggi dari ruang tersisa di halaman pertama, seluruh sidebar dipindahkan ke halaman berikutnya sehingga kolom kanan halaman 1 kosong. Sidebar kini memakai `break-inside: auto`, sedangkan setiap section dan entri tetap `break-inside: avoid` agar tidak terpotong di tengah.

## Validasi pembaruan cetak

- Emulasi media `print` pada lebar 794/760/720/600 px: tata letak tetap dua kolom, sidebar di kanan, tinggi 1123 px (satu halaman A4).
- CV Andre (pendek): satu halaman, dua kolom, sidebar pada halaman 1.
- CV Bima (8 pengalaman): dua halaman sesuai panjang isi, sidebar tetap tampil di halaman 1.
- Tampilan layar mobile (390 px) tetap satu kolom dengan sidebar di bawah.
- `npm run build` dan `npm --prefix client run lint`: berhasil tanpa error.

## Pembaruan 12 Desember 2026: ekstraksi AI opsional

Aplikasi memakai endpoint Chat Completions OpenAI-compatible jika API key atau base URL khusus dikonfigurasi. Endpoint, model, dan key dapat diatur melalui variabel AI_BASE_URL, AI_MODEL, dan AI_API_KEY; variabel OPENAI_* lama tetap didukung. Teks hasil ekstraksi/OCR dikirim ke provider, bukan file asli. Jika provider tidak tersedia atau permintaan gagal, parser lokal tetap digunakan. Jalur compatible berhasil diuji dengan provider tiruan lokal tanpa mengirim permintaan ke layanan eksternal. Lingkungan audit ini tidak memiliki API key, sehingga provider eksternal belum diuji langsung.

## Pembaruan 13 Desember 2026: audit ulang (temuan baru, telah diperbaiki)

Pengujian dilakukan dengan menjalankan API (`node dist/server.js` pada `127.0.0.1:3001`), mengimpor file contoh DOCX, dan memanggil seluruh endpoint. Data uji (CV id 21–28) sudah dihapus kembali; CV asli (id 1, 17–20) tidak berubah. Sembilan temuan di bawah ini seluruhnya **sudah diperbaiki pada 13 Desember 2026** dan diverifikasi ulang.

### 15. [Kritis] Frontend tidak dapat dibangun/dijalankan — `const empty` dideklarasikan dua kali — diperbaiki (13 Des)

`client/src/App.tsx` mendeklarasikan `const empty: Profile` dua kali pada cakupan modul: [baris 20](./client/src/App.tsx#L20) dan [baris 47](./client/src/App.tsx#L47). Akibatnya:

- `npm run build` pada client gagal: `src/App.tsx(20,7): error TS2451: Cannot redeclare block-scoped variable 'empty'.`
- Vite/esbuild (dev maupun build) gagal mentransformasi modul: `X [ERROR] The symbol "empty" has already been declared`.

Dampak: seluruh aplikasi frontend rusak — halaman putih di dev, dan `npm run build`/`npm run api` hanya menyajikan `client/dist` lama (basi). Ini regresi terhadap catatan "build berhasil" pada pembaruan 12 Desember. Perbaikan: hapus salah satu deklarasi (kemungkinan besar salinan di baris 47).

### 16. [Tinggi] Tombol "Urungkan" setelah hapus dokumen selalu gagal — diperbaiki (13 Des)

`restoreDocument` di [App.tsx:337](./client/src/App.tsx#L337) mengirim `POST /api/documents` dengan body JSON `{ cvId, name, size }` dan **tanpa file**. Endpoint impor mewajibkan file, sehingga server membalas `400 {"error":"File wajib diunggah."}`. Karena `!response.ok` melempar lebih dulu, pesan yang dimaksudkan ("Dokumen dikembalikan tanpa teks hasil ekstraksi…") tidak pernah tercapai; tombol Urungkan tidak pernah berfungsi. Verifikasi: status 400. Perbaikan: hilangkan aksi Urungkan (file asli memang tidak disimpan) atau arahkan ke unggah ulang file.

### 17. [Tinggi] `POST /api/cvs` tidak memvalidasi label — diperbaiki (13 Des)

`PUT /api/cvs/:id` ([server.ts:400](./server.ts#L400)) sudah menegakkan label wajib, ≤100 karakter, dan unik (case-insensitive → 409). Namun `POST /api/cvs` ([server.ts:393](./server.ts#L393)) tidak melakukan validasi apa pun:

- Label kosong → memakai fallback `CV Baru N` (masih oke), tetapi **label non-string** (mis. angka) juga lolos ke fallback.
- **Label sangat panjang** lolos: `label` 300 karakter → `201` dengan label utuh 300 karakter (melebihi `maxCvLabelLength = 100`).
- **Label duplikat** lolos: membuat CV kedua berlabel `ZTEST` → `201` (padahal `getUniqueCvLabel` sudah tersedia dan dipakai di rute duplikat).

Dampak: daftar pemilih CV dapat berisi label duplikat dan label yang sangat panjang sehingga merusak tata letak. Perbaikan: pakai `getUniqueCvLabel(label)` dan tolak label >100 karakter di `POST /api/cvs`.

### 18. [Sedang] Auto-label dari nama profil melewati batas panjang & keunikan — diperbaiki (13 Des)

`PUT /api/profile` ([server.ts:464](./server.ts#L464)) menulis `label = profile.name.trim()` (saat label lama `CV Utama`/`CV Baru %`) **tanpa batas panjang dan tanpa cek duplikat**. Verifikasi: nama 200 karakter → label CV ikut 200 karakter; setelah itu `PUT /api/cvs/:id` untuk mengganti nama **ditolak 400** ("maksimal 100 karakter"), sehingga CV terjebak dengan label yang tidak bisa diperbaiki lewat jalur rename resmi. Perbaikan: potong ke `maxCvLabelLength` dan gunakan `getUniqueCvLabel` di jalur ini.

### 19. [Sedang] Import menyimpan section tetapi tidak menyimpan profil ke basis data — diperbaiki (13 Des)

`POST /api/documents` ([server.ts:560](./server.ts#L560)) menyisipkan hasil section ke tabel `sections` (terverifikasi: setelah impor, jumlah section di DB bertambah), tetapi hasil `profile` hanya dikembalikan di respons dan **tidak ditulis ke tabel `cvs`** (terverifikasi: `profile.name` di DB tetap nilai lama). Karena klien memanggil `load()` (mengambil profil dari DB) lalu menimpa dengan `setProfile(result.profile)` + `setDirty(true)`, jika pengguna meninggalkan halaman tanpa menekan **Simpan**, CV berakhir dengan section hasil impor tetapi profil lama/kosong — impor setengah jalan. Selain itu, mengimpor dokumen kedua ke CV yang sudah punya section akan mencampur section lama dan baru (unik-index hanya mencegah duplikat identik). Perbaikan: simpan profil hasil ekstraksi ke `cvs` dalam transaksi yang sama (atau jangan tulis section sampai profil disimpan).

### 20. [Sedang] Section baru disisipkan di tengah daftar setelah ada penghapusan — diperbaiki (13 Des)

`POST /api/sections` ([server.ts:507](./server.ts#L507)) memakai `position = COUNT(section bertipe sama)`. Setelah beberapa section dihapus, count lebih kecil dari position maksimum yang tersisa, sehingga entri baru bentrok posisinya dan muncul di tengah, bukan di akhir. Verifikasi: skill A,B,C,D (pos 0-3) -> hapus B,C -> tambah E -> urutan menjadi `A@0, E@2, D@3` (E menyusup sebelum D). Dampak di UI: tombol naik/turun dan urutan pratinjau membingungkan. Perbaikan: pakai `COALESCE(MAX(position), -1) + 1`.

### 21. [Sedang] Request section tanpa `cvId` diam-diam menulis ke CV default — diperbaiki (13 Des)

`POST /api/sections` ([server.ts:494](./server.ts#L494)) memakai `resolveCvId(req.body?.cvId)`; saat `cvId` absen, nilai jatuh ke CV `MIN(id)` dan tetap menulis ke sana. Verifikasi: `POST /api/sections {"type":"skill","title":"NoCV"}` tanpa cvId -> `201` dengan `cv_id:1`. Klien saat ini selalu mengirim cvId, tetapi regresi klien, skrip, atau klien lain dapat mencemari CV pertama tanpa pesan kesalahan. Perbaikan: wajibkan `cvId` pada rute tulis (400 bila absen), jangan default.

### 22. [Rendah] Endpoint API yang tidak dikenal membalas HTML, bukan JSON — diperbaiki (13 Des)

Rute SPA catch-all ([server.ts:602](./server.ts#L602)) melewatkan `/api/*` ke `next()`, tetapi tidak ada penangan 404 JSON untuk API, sehingga `GET /api/nonexistent` membalas halaman HTML `Cannot GET` (terverifikasi, status 404 + body HTML). `request()` di klien menoleransi ini (pesan generik), tetapi integrasi lain mendapat HTML. Perbaikan: tambahkan 404 JSON untuk `/api/*` sebelum catch-all.

### 23. [Rendah] Stempel waktu dokumen ditampilkan tanpa konversi zona — diperbaiki (13 Des)

SQLite `CURRENT_TIMESTAMP` menyimpan UTC sebagai string tanpa penanda zona (`"2026-12-13 05:10:00"`). Komponen `Documents` ([App.tsx:604](./client/src/App.tsx#L604)) memanggil `new Date(document.created_at)` yang menafsirkannya sebagai waktu lokal, sehingga tanggal unggahan dapat meleset satu hari tergantung jam. Perbaikan: format dengan penanda `Z` di server atau konversi eksplisit di klien.

## Validasi 13 Desember 2026 (saat audit, sebelum perbaikan)

- `npm run build:server`: berhasil. `npm --prefix client run build`: GAGAL (TS2451, lihat temuan 15).
- Impor `contoh-cv-andre-kurniawan.docx`: 201; impor ulang file sama -> 200 `duplicate=true` tanpa dokumen/section ganda; 2 pengalaman + 1 pendidikan + 8 skill terekstrak dengan deskripsi.
- Upload `.txt` -> 415; origin asing -> 403; tanpa origin -> 200 (sesuai desain penggunaan lokal).
- `PUT /api/profile` memvalidasi tipe dan email; `PUT /api/cvs/:id` memvalidasi panjang dan keunikan label; `POST /api/cvs` tidak (temuan 17).
- `POST /api/sections/reorder` berfungsi; validasi kepemilikan id benar (id milik CV/tipe lain ditolak 400).
- Semua CV uji (id 21-28, label ZTEST/CV Baru/ZPOS) dihapus; koleksi kembali ke id 1, 17-20.

## Perbaikan 13 Desember 2026

Kesembilan temuan di atas sudah diperbaiki dan diverifikasi:

- **#15**: Deklarasi ganda `const empty` di App.tsx dihapus. `npm --prefix client run build` dan `oxlint` berhasil; `npm run build:server` berhasil.
- **#16**: Aksi "Urungkan" pada hapus dokumen beserta `restoreDocument` dihapus dari klien (file asli memang tidak disimpan, jadi pengembalian tidak mungkin). Pesan penghapusan kini mengarahkan pengguna untuk unggah ulang.
- **#17**: `POST /api/cvs` menolak label >100 karakter (400) dan memakai `getUniqueCvLabel` sehingga label duplikat otomatis diberi akhiran `(2)` dst.
- **#18**: Auto-label dari nama profil dipotong ke `maxCvLabelLength` dan dibuat unik (mengecualikan CV itu sendiri), sehingga rename resmi tidak lagi terjebak 400.
- **#19**: Impor dokumen baru menyimpan profil hasil ekstraksi ke tabel `cvs` dalam transaksi yang sama. Impor duplikat (`duplicate=true`) tidak menimpa profil yang sudah diedit pengguna.
- **#20**: `position` section baru memakai `COALESCE(MAX(position), -1) + 1` per CV+tipe, sehingga entri baru selalu di akhir meski ada penghapusan sebelumnya.
- **#21**: Semua rute tulis (`PUT /api/profile`, `POST/PUT/DELETE /api/sections*`, `DELETE /api/documents/:id`, `POST /api/documents`) mewajibkan `cvId` eksplisit — tanpa `cvId` membalas 400, `cvId` tak dikenal membalas 404. Rute baca tetap memakai CV default.
- **#22**: Endpoint `/api/*` yang tidak dikenal kini membalas `404 {"error":"Endpoint tidak ditemukan."}` (JSON); fallback SPA untuk rute non-API tetap menyajikan `index.html`.
- **#23**: Komponen `Documents` menafsirkan `created_at` sebagai UTC (menambahkan penanda `Z`) sebelum menampilkan tanggal lokal.

### Validasi setelah perbaikan

- Suite regresi 16 pemeriksaan terhadap API berjalan: **16 PASS, 0 FAIL** (validasi label, auto-label, cvId wajib, urutan section setelah hapus, persistensi profil impor, 404 JSON, fallback SPA, origin 403, default cvId untuk rute baca).
- `npm run build:server`, `npm --prefix client run build`, `npm --prefix client run lint`: berhasil semua.
- `GET /` menyajikan bundle terbaru (`index-CAHPJDnn.js`).
- CV uji (ZVERIFY) dihapus setelah pengujian; koleksi kembali ke id 1, 17–20.

