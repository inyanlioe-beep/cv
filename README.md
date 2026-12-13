# CV Atelier

Aplikasi lokal untuk mengelola beberapa CV secara terpisah, menggandakan CV untuk kebutuhan lowongan berbeda, memberi nama pada tiap versi, mengimpor dokumen, menyunting profil dan bagian CV, lalu menyiapkan tampilan untuk dicetak sebagai PDF.

Gunakan pemilih **CV aktif** untuk berpindah antar CV, **CV Baru** untuk membuat CV lain, dan **Hapus CV** untuk menghapus CV yang dipilih beserta dokumen serta section terkait. CV lama otomatis dipertahankan sebagai CV utama saat migrasi.

Gunakan **Duplikat CV** untuk membuat salinan dari profil, section, dan catatan dokumen CV aktif. Salinan langsung dibuka agar dapat disesuaikan untuk lowongan lain. **Ubah nama** mengatur label yang terlihat di pemilih CV.

Halaman **Pengaturan** menyediakan backup JSON untuk semua profil, section, serta catatan dokumen dan teks hasil ekstraksi. File asli yang diunggah tidak disertakan. Memulihkan backup mengganti seluruh data CV yang tersimpan saat ini setelah konfirmasi.

Halaman **Analisis lowongan** membandingkan kata kunci dari deskripsi pekerjaan dengan profil dan section CV aktif. Perbandingan berjalan lokal, menampilkan kata kunci yang ditemukan atau belum ditemukan, dan menerima kata kunci tambahan secara manual. Hasilnya adalah pencocokan kata literal, bukan prediksi kelulusan ATS.

Impor dokumen baru langsung menyimpan profil dan section hasil ekstraksi. Periksa hasilnya dan tekan **Simpan perubahan** setelah melakukan koreksi manual. Impor ulang dokumen yang sama tidak menimpa profil yang sudah tersimpan.

## Menjalankan aplikasi

Gunakan Node.js `^20.19.0` atau `>=22.12.0`, lalu dari folder proyek jalankan:

```sh
npm install
npm run dev
```

Buka alamat frontend yang ditampilkan Vite (biasanya `http://localhost:5173`). API berjalan di `http://localhost:3001` dan database lokal dibuat sebagai `cv-atelier.db`.

## Build produksi

Jalankan build frontend dan API, lalu start API:

```sh
npm run build
npm run api
```

Buka `http://127.0.0.1:3001`. API akan menyajikan frontend dari `client/dist` jika build tersedia.

## Pilihan template

Halaman **Template** menyediakan empat gaya siap pakai:

| Template | Ciri |
| --- | --- |
| Editorial Teal | Sidebar berwarna di kanan, klasik dan rapi |
| Modern Slate | Header penuh berwarna dengan aksen garis tegas |
| Minimal Mono | Satu kolom, tipografi bersih tanpa blok warna |
| Creative Bold | Blok warna besar, kontras tinggi, sidebar berbingkai |

Warna aksen dan ukuran teks berlaku untuk semua template. Pilihan template, warna aksen, dan ukuran teks disimpan di `localStorage`, sehingga tetap sama setelah halaman dimuat ulang. Hasil cetak memakai kertas A4; jumlah halaman mengikuti panjang isi CV, jadi CV yang panjang dapat berlanjut ke halaman berikutnya.

## Ekstraksi AI opsional

Tanpa konfigurasi tambahan, aplikasi memakai ekstraksi lokal dan OCR. Aplikasi membaca konfigurasi dari `.env` di folder proyek. Salin contoh lalu isi nilai provider Anda:

```powershell
Copy-Item .env.example .env
# Edit .env untuk mengisi endpoint, API key, dan model.
npm run dev
```

AI memakai format Chat Completions yang kompatibel dengan OpenAI. Atur `AI_BASE_URL` ke base URL provider (biasanya berakhiran `/v1`) dan `AI_MODEL` ke ID model provider. URL lengkap yang berakhiran `/chat/completions` juga diterima. `AI_API_KEY` boleh dikosongkan untuk provider lokal tanpa autentikasi. Jika memakai OpenAI, `AI_BASE_URL` boleh dihilangkan; model default-nya `gpt-6.2-astra`. Variabel lama `OPENAI_API_KEY`, `OPENAI_BASE_URL`, dan `OPENAI_MODEL` tetap didukung. `.env` sudah dikecualikan dari Git.

Restart aplikasi setelah mengubah konfigurasi. Saat AI aktif, teks hasil ekstraksi dokumen (termasuk teks hasil OCR) dikirim ke endpoint provider untuk mengisi profil dan riwayat. File asli tetap diproses lokal. Jika key tidak tersedia atau permintaan AI gagal, aplikasi beralih ke parser lokal dan OCR. Jangan simpan API key di source code atau commit ke repositori.
