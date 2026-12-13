# CV Atelier frontend

Frontend CV Atelier menggunakan React, TypeScript, dan Vite. Konfigurasi Vite meneruskan permintaan `/api` ke API lokal di `127.0.0.1:3001`.

## Menjalankan dari folder proyek

Panduan utama ada di [README proyek](../README.md). Dari folder proyek, jalankan:

```sh
npm install
npm run dev
```

Perintah root tersebut menjalankan API dan server pengembangan Vite bersama-sama.
Jika hanya menjalankan Vite dengan `npm run dev` dari folder `client`, API harus dijalankan terpisah di `127.0.0.1:3001` agar permintaan `/api` berhasil.

## Perintah frontend

Dari folder `client`, perintah berikut tersedia:

```sh
npm run dev
npm run build
npm run lint
```

`npm run build` membuat hasil frontend di `client/dist`. Build produksi lengkap dijalankan dari folder proyek dengan `npm run build`; `npm run api` kemudian menjalankan API yang menyajikan frontend tersebut.
