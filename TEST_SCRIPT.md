# Test Script CV Atelier

Dokumen ini adalah checklist pengujian manual untuk aplikasi CV Atelier. Jalankan pada salinan data uji agar CV produksi tidak berubah.

## 1. Persiapan

1. Gunakan Node.js `^20.19.0` atau `>=22.12.0`.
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
| CV-02 | Klik **CV Baru**. Isi **Nama lengkap** pada profil, lalu klik **Simpan perubahan**. | CV kosong langsung menjadi CV aktif. Setelah profil disimpan, label default CV baru mengikuti nama profil. | ☐ |
| CV-03 | Klik **Ubah nama**, masukkan label baru pada prompt, lalu pilih **OK**. | Nama baru langsung tersimpan dan tetap tampil setelah halaman dimuat ulang. | ☐ |
| CV-04 | Buat minimal dua CV, isi profil berbeda pada keduanya, lalu berpindah melalui pemilih CV aktif. | Data setiap CV tetap terpisah. | ☐ |
| CV-05 | Hapus CV percobaan dan konfirmasi tindakan. | CV beserta dokumen dan section terkait tidak lagi tersedia; CV lain tidak berubah. | ☐ |

## 3. Profil dan Section

| ID | Langkah | Hasil yang diharapkan | Status |
| --- | --- | --- | --- |
| DATA-01 | Isi nama, email, nomor telepon, lokasi, dan ringkasan profil; klik **Simpan perubahan**. | Data tetap ada setelah refresh. | ☐ |
| DATA-02 | Tambahkan pengalaman dengan jabatan, instansi, periode, dan deskripsi/bullet. | Entri dan deskripsi muncul di editor serta pratinjau CV. | ☐ |
| DATA-03 | Edit pengalaman yang dibuat pada DATA-02, lalu simpan. | Perubahan tampil setelah refresh. | ☐ |
| DATA-04 | Tambahkan dua entri pendidikan, masing-masing dengan deskripsi. | Kedua entri dan deskripsinya tersimpan dan tampil sesuai urutan. | ☐ |
| DATA-05 | Tambahkan entri **Keahlian**, lalu ubah dan hapus entri tersebut. | Keahlian dapat ditambah, diubah, dan dihapus tanpa memengaruhi section lain. Jenis section yang tersedia saat ini adalah pengalaman kerja, pendidikan, dan keahlian. | ☐ |
| DATA-06 | Ubah data tanpa menyimpan lalu refresh atau berpindah halaman. | Browser menampilkan peringatan perubahan belum disimpan. | ☐ |
| DATA-07 | Pada peringatan DATA-06, pilih tetap di halaman lalu simpan perubahan. | Perubahan tersimpan dan peringatan tidak lagi muncul saat keluar. | ☐ |

## 4. Impor Dokumen

Gunakan file contoh DOCX di folder proyek dan, bila tersedia, satu PDF hasil scan untuk pengujian OCR.

| ID | Langkah | Hasil yang diharapkan | Status |
| --- | --- | --- | --- |
| IMP-01 | Pilih CV uji lalu impor satu file `contoh-cv-*.docx`. | Dokumen terdaftar dan profil/section hasil ekstraksi mengisi editor untuk ditinjau. | ☐ |
| IMP-02 | Periksa hasil DOCX yang memuat lebih dari satu pengalaman dan pendidikan. | Semua entri yang ditemukan muncul, termasuk deskripsi atau bullet. | ☐ |
| IMP-03 | Setelah IMP-01, ubah satu field profil hasil ekstraksi, klik **Simpan perubahan**, lalu refresh. | Hasil impor tersimpan otomatis; perubahan manual juga tetap ada setelah refresh. | ☐ |
| IMP-04 | Impor ulang dokumen yang sama pada CV yang sama. | Tidak ada dokumen atau section duplikat yang dibuat. | ☐ |
| IMP-05 | Impor PDF hasil scan dengan sedikit atau tanpa teks digital. | Sistem menjalankan OCR dan menampilkan hasil ekstraksi atau pesan kesalahan yang jelas. | ☐ |
| IMP-06 | Pilih file berukuran lebih dari 10 MB melalui aplikasi. | Frontend menolak file sebelum mengirim permintaan dan menampilkan `Ukuran file maksimal 10 MB.`. Batas API juga mengembalikan `413` jika permintaan melewati pemeriksaan frontend. | ☐ |
| IMP-07 | Simulasikan provider AI tidak tersedia, misalnya gunakan endpoint uji yang tidak dapat diakses. | Impor tetap mencoba parser lokal/OCR dan tidak merusak data CV. | ☐ |

## 5. Analisis Lowongan

| ID | Langkah | Hasil yang diharapkan | Status |
| --- | --- | --- | --- |
| MATCH-01 | Buka **Analisis lowongan**, masukkan deskripsi pekerjaan, lalu tambahkan kata kunci manual. | Kata kunci yang ditemukan dan belum ditemukan dibandingkan dengan profil serta section CV aktif. | ☐ |
| MATCH-02 | Ganti CV aktif dan periksa kembali analisis. | Analisis menggunakan data CV yang sedang aktif. | ☐ |

## 6. Pratinjau dan Cetak

| ID | Langkah | Hasil yang diharapkan | Status |
| --- | --- | --- | --- |
| VIEW-01 | Isi profil dan beberapa section, lalu periksa pratinjau. | Konten, urutan, dan format teks konsisten dengan data editor. | ☐ |
| VIEW-02 | Pilih setiap template yang tersedia. | Template berubah tanpa kehilangan data. | ☐ |
| VIEW-03 | Gunakan aksi cetak, pilih **Save as PDF**, lalu simpan. | Dialog cetak terbuka dan PDF A4 memuat CV dengan layout yang layak dibaca. CV panjang boleh berlanjut ke lebih dari satu halaman. | ☐ |
| VIEW-04 | Periksa pratinjau pada lebar desktop dan mobile. | Kontrol tetap dapat dijangkau, teks tidak bertumpuk, dan halaman dapat digunakan. | ☐ |

## 7. Backup dan Restore

Jalankan skenario restore pada salinan data uji karena proses ini mengganti seluruh data CV yang tersimpan.

| ID | Langkah | Hasil yang diharapkan | Status |
| --- | --- | --- | --- |
| BACKUP-01 | Dari **Pengaturan**, unduh backup JSON dan periksa file-nya. | File valid memuat profil, section, serta catatan dokumen dan teks hasil ekstraksi; file asli tidak disertakan. | ☐ |
| BACKUP-02 | Buat CV uji setelah backup, lalu pulihkan file tersebut dan konfirmasi. | Data kembali ke keadaan saat backup dibuat; CV uji yang dibuat sesudahnya tidak lagi ada. | ☐ |

## 8. Pemeriksaan API Lokal

Jalankan ketika server development aktif.

```powershell
# Health check
Invoke-WebRequest http://127.0.0.1:3001/api/health | Select-Object StatusCode, Content

# Origin yang tidak diizinkan harus ditolak
try {
    Invoke-WebRequest http://127.0.0.1:3001/api/health -Headers @{ Origin = 'https://contoh-tidak-diizinkan.test' } -ErrorAction Stop
} catch {
    [int]$_.Exception.Response.StatusCode
}

# Origin frontend lokal harus diizinkan
Invoke-WebRequest http://127.0.0.1:3001/api/health -Headers @{ Origin = 'http://localhost:5173' } |
    Select-Object StatusCode, Headers
```

**Hasil yang diharapkan:** health check dan origin lokal memberi `200`; origin tidak diizinkan memberi `403`.

## 9. Build Produksi

```powershell
npm run build
npm run api
```

Buka `http://127.0.0.1:3001` dan ulangi skenario CV-02, DATA-01, IMP-01, MATCH-01, serta VIEW-03.

**Hasil yang diharapkan:** build selesai tanpa error, frontend tersedia dari API lokal, dan fungsi inti tetap bekerja.

## 10. Catatan Hasil Uji

- Tanggal dan waktu:
- Penguji:
- Browser dan versi:
- Sistem operasi:
- Commit/versi aplikasi:
- Skenario gagal dan langkah reproduksi:
- Lampiran screenshot atau PDF:
