# Test Script CV Atelier

Dokumen ini adalah checklist pengujian manual untuk aplikasi CV Atelier. Jalankan pada salinan data uji agar CV produksi tidak berubah.

## 1. Persiapan

1. Gunakan Node.js 20 atau lebih baru.
2. Dari folder proyek, jalankan:

   ```powershell
   npm install
   npm run dev
   ```

3. Buka URL frontend dari Vite, biasanya `http://localhost:5173`.
4. Pastikan API lokal merespons:

   ```powershell
   Invoke-WebRequest http://127.0.0.1:3001/api/health | Select-Object StatusCode, Content
   ```

**Hasil yang diharapkan:** halaman dapat dibuka dan health check memberi status `200`.

## 2. Pengelolaan CV

| ID | Langkah | Hasil yang diharapkan | Status |
| --- | --- | --- | --- |
| CV-01 | Buka aplikasi untuk pertama kali. | Satu CV utama tersedia dan dapat dipilih. | ☐ |
| CV-02 | Klik **CV Baru**, isi nama, lalu simpan. | CV baru muncul di pemilih CV aktif dan menjadi CV aktif. | ☐ |
| CV-03 | Ubah nama CV aktif lalu simpan. | Nama baru tetap tampil setelah halaman dimuat ulang. | ☐ |
| CV-04 | Buat minimal dua CV, isi profil berbeda pada keduanya, lalu berpindah melalui pemilih CV aktif. | Data setiap CV tetap terpisah. | ☐ |
| CV-05 | Hapus CV percobaan dan konfirmasi tindakan. | CV beserta dokumen dan section terkait tidak lagi tersedia; CV lain tidak berubah. | ☐ |

## 3. Profil dan Section

| ID | Langkah | Hasil yang diharapkan | Status |
| --- | --- | --- | --- |
| DATA-01 | Isi nama, email, nomor telepon, lokasi, dan ringkasan profil; klik **Simpan perubahan**. | Data tetap ada setelah refresh. | ☐ |
| DATA-02 | Tambahkan pengalaman dengan jabatan, instansi, periode, dan deskripsi/bullet. | Entri dan deskripsi muncul di editor serta pratinjau CV. | ☐ |
| DATA-03 | Edit pengalaman yang dibuat pada DATA-02, lalu simpan. | Perubahan tampil setelah refresh. | ☐ |
| DATA-04 | Tambahkan dua entri pendidikan, masing-masing dengan deskripsi. | Kedua entri dan deskripsinya tersimpan dan tampil sesuai urutan. | ☐ |
| DATA-05 | Tambahkan section lain yang tersedia, misalnya keahlian atau sertifikasi. | Section dapat disimpan, diedit, dan dihapus tanpa memengaruhi section lain. | ☐ |
| DATA-06 | Ubah data tanpa menyimpan lalu refresh atau berpindah halaman. | Browser menampilkan peringatan perubahan belum disimpan. | ☐ |
| DATA-07 | Pada peringatan DATA-06, pilih tetap di halaman lalu simpan perubahan. | Perubahan tersimpan dan peringatan tidak lagi muncul saat keluar. | ☐ |

## 4. Impor Dokumen

Gunakan file contoh DOCX di folder proyek dan, bila tersedia, satu PDF hasil scan untuk pengujian OCR.

| ID | Langkah | Hasil yang diharapkan | Status |
| --- | --- | --- | --- |
| IMP-01 | Pilih CV uji lalu impor satu file `contoh-cv-*.docx`. | Dokumen terdaftar dan profil/section hasil ekstraksi mengisi editor untuk ditinjau. | ☐ |
| IMP-02 | Periksa hasil DOCX yang memuat lebih dari satu pengalaman dan pendidikan. | Semua entri yang ditemukan muncul, termasuk deskripsi atau bullet. | ☐ |
| IMP-03 | Setelah IMP-01, klik **Simpan perubahan**, refresh, dan periksa data. | Hasil yang sudah disimpan tetap tersedia. | ☐ |
| IMP-04 | Impor ulang dokumen yang sama pada CV yang sama. | Tidak ada dokumen atau section duplikat yang dibuat. | ☐ |
| IMP-05 | Impor PDF hasil scan dengan sedikit atau tanpa teks digital. | Sistem menjalankan OCR dan menampilkan hasil ekstraksi atau pesan kesalahan yang jelas. | ☐ |
| IMP-06 | Coba unggah file berukuran lebih dari 10 MB. | Permintaan ditolak dengan status `413` dan pesan `Ukuran file maksimal 10 MB.` | ☐ |
| IMP-07 | Simulasikan provider AI tidak tersedia, misalnya gunakan endpoint uji yang tidak dapat diakses. | Impor tetap mencoba parser lokal/OCR dan tidak merusak data CV. | ☐ |

## 5. Pratinjau dan Cetak

| ID | Langkah | Hasil yang diharapkan | Status |
| --- | --- | --- | --- |
| VIEW-01 | Isi profil dan beberapa section, lalu periksa pratinjau. | Konten, urutan, dan format teks konsisten dengan data editor. | ☐ |
| VIEW-02 | Pilih setiap template yang tersedia. | Template berubah tanpa kehilangan data. | ☐ |
| VIEW-03 | Gunakan aksi cetak, pilih **Save as PDF**, lalu simpan. | Dialog cetak terbuka dan PDF memuat CV dengan layout yang layak dibaca. | ☐ |
| VIEW-04 | Periksa pratinjau pada lebar desktop dan mobile. | Kontrol tetap dapat dijangkau, teks tidak bertumpuk, dan halaman dapat digunakan. | ☐ |

## 6. Pemeriksaan API Lokal

Jalankan ketika server development aktif.

```powershell
# Health check
Invoke-WebRequest http://127.0.0.1:3001/api/health | Select-Object StatusCode, Content

# Origin yang tidak diizinkan harus ditolak
Invoke-WebRequest http://127.0.0.1:3001/api/health -Headers @{ Origin = 'https://contoh-tidak-diizinkan.test' } -SkipHttpErrorCheck |
    Select-Object StatusCode, Content

# Origin frontend lokal harus diizinkan
Invoke-WebRequest http://127.0.0.1:3001/api/health -Headers @{ Origin = 'http://localhost:5173' } |
    Select-Object StatusCode, Headers
```

**Hasil yang diharapkan:** health check dan origin lokal memberi `200`; origin tidak diizinkan memberi `403`.

## 7. Build Produksi

```powershell
npm run build
npm run api
```

Buka `http://127.0.0.1:3001` dan ulangi skenario CV-02, DATA-01, IMP-01, serta VIEW-03.

**Hasil yang diharapkan:** build selesai tanpa error, frontend tersedia dari API lokal, dan fungsi inti tetap bekerja.

## 8. Catatan Hasil Uji

- Tanggal dan waktu:
- Penguji:
- Browser dan versi:
- Sistem operasi:
- Commit/versi aplikasi:
- Skenario gagal dan langkah reproduksi:
- Lampiran screenshot atau PDF:
