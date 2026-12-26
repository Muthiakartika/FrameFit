# FrameFit

PWA untuk memperkirakan bentuk wajah, merekomendasikan frame kacamata, dan mencoba model frame secara virtual.

## Menjalankan secara lokal

Tidak perlu instalasi dependency atau build. Dari root repository jalankan:

```bash
python -m http.server 8000 --directory dist
```

Buka http://localhost:8000. Untuk penggunaan kamera pada HP, deploy dengan HTTPS (atau localhost). Izinkan akses kamera pada browser.

## Fitur

- Scan wajah langsung dengan kamera dan alternatif upload foto.
- 7 kategori bentuk wajah dan 9 gaya frame, dengan kontrol warna, ukuran, dan posisi.
- MediaPipe Face Landmarker lokal dengan fallback Face-API CPU.
- Mode penandaan manual dan kuis alternatif.
- PWA installable dengan service worker dan manifest.
- Foto dan frame kamera diproses di browser, tanpa upload ke server.

## Deployment

Aplikasi statis. Gunakan folder `dist/` sebagai publish/output directory pada hosting HTTPS. Tidak ada API key atau backend yang diperlukan. Model dan WASM sudah disertakan dalam `dist/vendor/`, tidak perlu CDN.

Hasil bentuk wajah adalah estimasi visual. Simulasi frame 2D tidak menggantikan pengukuran dan fitting kacamata secara langsung.

Lisensi dan kredit dependency/model tersedia di `dist/vendor/NOTICE.txt`.
