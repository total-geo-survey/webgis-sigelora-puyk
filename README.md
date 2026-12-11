# SIGELORA WebGIS

Starter project untuk dua halaman SIGELORA:
- Homepage DELH Jalan Kota Yogyakarta
- Halaman WebGIS dengan basemap satelit, sidebar layer accordion, toggle layer, dan legenda.

## Menjalankan di VS Code

1. Install Node.js versi LTS.
2. Ekstrak ZIP ini.
3. Buka folder `sigelora-webgis` di VS Code.
4. Buka Terminal dan jalankan:

```bash
npm install
cp .env.example .env.local
npm run dev
```

5. Buka `http://localhost:3000`.

## Cloudflare R2

Unggah file GeoJSON ke bucket R2, aktifkan akses publik melalui custom domain atau public development URL, lalu isi `.env.local`:

```env
NEXT_PUBLIC_R2_BASE_URL=https://domain-publik-r2-anda
NEXT_PUBLIC_ROADS_GEOJSON=ruas_jalan_evaluasi.geojson
NEXT_PUBLIC_BOUNDARY_GEOJSON=batas_kota.geojson
```

Nama file dan URL harus sesuai dengan objek yang benar-benar ada di bucket. Untuk file besar atau data sensitif, jangan membuka bucket secara publik; gunakan endpoint/server yang memiliki autentikasi.

## Menghubungkan layer tambahan

Daftar kategori layer berada di `components/MapClient.tsx` pada konstanta `groups`.
Untuk menampilkan GeoJSON tambahan, tambahkan pemanggilan `addGeoJson` di dalam inisialisasi peta dan hubungkan ID-nya dengan toggle layer.

## Catatan penting

- Peta awal menggunakan Esri World Imagery. Layer jalan dan batas administrasi baru akan muncul setelah URL GeoJSON R2 diisi.
- Data GeoJSON contoh tidak disertakan karena belum ada file spasial sumber yang diberikan.
- Logo pada header masih berupa placeholder teks/simbol. Ganti dengan file logo SIGELORA dan logo Pemkot/DLH resmi pada komponen `BrandHeader.tsx`.
- Foto hero menggunakan URL gambar eksternal sebagai placeholder; ganti dengan foto Tugu Yogyakarta yang sudah memiliki izin penggunaan.
- Basemap switch pada starter ini adalah kontrol visual awal; penggantian tile layer antar mode dapat dikembangkan lebih lanjut.
