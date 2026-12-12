---
title: Widget Chat Knowledge
audience: public
product: bagdja-console
updated: 2026-12-13
---

# Widget Chat Knowledge

> Di mana: **Applications › Owned Apps › [App Anda] › Knowledge › Widget** · Siapa yang bisa: pengguna dengan izin `knowledge.widgets.manage` (role Owner organisasi selalu bisa). Tanpa izin ini sub-tab **Widget** tidak tampil.

## Ringkasan

Widget chat menampilkan tombol obrolan di pojok website Anda. Pengunjung bertanya, lalu AI menjawab hanya dari folder dokumen yang Anda pilih. Setiap widget punya **public key** sendiri (diawali `wk_`) dan pengaturan sendiri: folder sumber, website yang diizinkan, batas pertanyaan, perilaku AI, dan tampilan. Satu App bisa punya beberapa widget, misalnya satu untuk website toko dan satu untuk halaman bantuan.

## Konsep penting

- **Public key** ada di dalam snippet dan memang terlihat publik. Keamanannya dijaga oleh daftar website yang diizinkan, batas pertanyaan, dan folder sumber yang hanya bisa diatur dari console.
- **Origin** adalah skema + domain (+ port) sebuah website, tanpa path. Contoh: `https://contoh.com`, `https://toko.contoh.com`, `http://localhost:3000`.
- Semua pertanyaan widget juga dihitung ke batas pertanyaan harian App (lihat `knowledge-pemakaian-dan-batas.md`).
- Isi dokumen di folder sumber bisa ditanyakan siapa pun yang membuka website. Jangan masukkan dokumen rahasia ke folder tersebut.
- Perubahan pengaturan berlaku di website dalam sekitar 30 detik.

## Cara menggunakan

### Membuat widget chat
1. Pastikan sudah ada folder berisi dokumen berstatus **Siap** (tombol **Widget baru** tidak aktif bila belum ada folder).
2. Buka **Knowledge › Widget**, klik **Widget baru**.
3. Isi bagian-bagian pengaturan (lihat di bawah), lalu klik **Buat widget**.
4. Setelah tersimpan, **Preview** dan **Snippet** muncul di panel kanan.

### Mengatur bagian Umum
- **Nama widget** (wajib, maks. 100 karakter), misalnya "Bantuan Toko".
- **Aktif**: hapus centang untuk menyembunyikan widget tanpa mencabut snippet dari website.

### Mengatur Sumber jawaban widget
- Centang folder yang boleh dijawab (minimal satu). Pengunjung tidak bisa mengubahnya.
- **Sertakan subfolder**: ikut menjawab dari subfolder folder yang dicentang.
- **Tampilkan sumber di bawah jawaban (hanya dokumen yang benar-benar dikutip)**: bila aktif, di bawah jawaban muncul daftar "Sumber" berisi nama dokumen yang dipakai AI. Pengunjung hanya melihat nama dokumen, bukan isi potongan atau foldernya. Matikan bila nama file Anda tidak ingin terlihat pengunjung.

### Mengatur Keamanan & batas widget
- **Website yang boleh memakai widget**: satu origin per baris, minimal 1, maksimal 20. Aturannya:
  - Tulis origin saja, tanpa path. `https://contoh.com/` dan `https://contoh.com` dianggap sama; huruf besar-kecil tidak berpengaruh.
  - Skema dan port harus sama persis. `https://contoh.com` tidak mengizinkan `http://contoh.com` atau `https://contoh.com:8443`.
  - `https://www.contoh.com` dan `https://contoh.com` adalah origin berbeda; daftarkan keduanya bila perlu.
  - Wildcard `https://*.contoh.com` mengizinkan semua subdomain (mis. `https://toko.contoh.com`, `https://a.b.contoh.com`), tetapi **tidak** `https://contoh.com` itu sendiri. Tambahkan baris terpisah untuk domain utamanya.
  - Wildcard untuk seluruh ekstensi domain seperti `https://*.com` ditolak.
  - Console Bagdja selalu diizinkan agar preview berjalan.
- **Pertanyaan per menit (semua pengunjung)**: 1–600, default 20. Batas gabungan semua pengunjung widget ini. Selain itu Bagdja juga membatasi pertanyaan per menit dari satu pengunjung.
- **Kuota pertanyaan per hari**: 1–100.000, default 500. Dihitung ulang setiap hari pukul 00.00 WIB.

### Mengatur Perilaku AI widget
Aturan platform (hanya menjawab dari dokumen) selalu berlaku; isian di sini menambah, tidak menggantikan.
- **Bahasa**: **Bahasa Indonesia** atau **English**. Menentukan bahasa tampilan widget (tombol, pesan error) dan bahasa jawaban default. Bila pengunjung jelas menulis dalam bahasa lain, AI mengikuti bahasa pengunjung.
- **Persona / instruksi tambahan**: maks. 2000 karakter, misalnya "Kamu asisten toko. Jawab singkat dan ramah."
- **Pesan sambutan**: maks. 500 karakter, tampil saat obrolan dibuka.
- **Saran pertanyaan**: satu per baris, maks. 5, masing-masing maks. 120 karakter. Tampil sebagai tombol yang bisa diklik pengunjung, hanya sebelum pengunjung mengajukan pertanyaan pertama.
- **Jawaban bila tidak ditemukan**: maks. 500 karakter. Dipakai saat dokumen tidak memuat jawaban, dan saat kuota harian habis. Cantumkan kontak, mis. "Maaf, saya belum tahu jawabannya. Hubungi support@contoh.com."

### Mengatur Tampilan widget
- **Judul header**: maks. 60 karakter; bila kosong memakai nama widget.
- **Warna utama**: format hex, mis. `#2563eb`.
- **Posisi**: **Kanan bawah** atau **Kiri bawah**.
- **Mode warna**: **Ikuti perangkat pengunjung**, **Terang**, atau **Gelap**.
- **Avatar (opsional)**: pilih gambar dari Assets organisasi aktif, atau tempel URL gambar yang diawali `https://`.

Tulisan "Didukung Bagdja" di bagian bawah widget diatur oleh Bagdja dan tidak bisa diubah dari pengaturan widget.

### Memasang widget di website
1. Salin snippet dengan **Salin snippet** (di kartu widget atau di panel kanan editor). Bentuknya:
   ```html
   <script src="https://knowledge.bagdja.com/widget.js" data-key="wk_…" async></script>
   ```
2. Tempel sebelum `</body>` di setiap halaman yang ingin menampilkan widget.
3. Pastikan origin website sudah terdaftar di **Website yang boleh memakai widget**.
4. Untuk membuka widget dari tombol Anda sendiri, panggil `window.BagdjaKnowledge.open()`. Tersedia juga `close()` dan `toggle()`.

### Melihat preview widget
Di editor widget, panel **Preview** menampilkan halaman contoh dengan widget terbuka. Preview memakai pengaturan yang **sudah disimpan**; klik **Simpan** dulu, lalu **Muat ulang** bila perlu. Pertanyaan di preview dihitung ke kuota widget.

### Mengubah widget
Klik **Atur & preview** di kartu widget, ubah pengaturan, lalu klik **Simpan**. Klik **Daftar widget** untuk kembali.

### Mengganti public key widget
1. Klik **Ganti key** di kartu widget, lalu konfirmasi.
2. Key lama langsung tidak berlaku; widget di website berhenti tampil sampai snippet diganti.
3. Salin snippet baru dan pasang di website.

Pakai ini bila key disalahgunakan atau Anda ingin memutus pemasangan lama.

### Menghapus widget
Klik **Hapus** di kartu widget, lalu konfirmasi. Widget berhenti tampil di semua website yang memasangnya. Riwayat pemakaian tetap tercatat.

## Pertanyaan umum

**Widget tidak muncul di website saya. Apa yang perlu dicek?**
Pastikan widget **Aktif**, snippet memakai key terbaru (setelah **Ganti key** snippet lama tidak berlaku), dan origin website persis terdaftar (skema `https`/`http`, `www` atau tanpa `www`, port). Ingat `https://*.contoh.com` tidak mencakup `https://contoh.com`. Perubahan pengaturan butuh sekitar 30 detik untuk berlaku.

**Pengunjung melihat "Terlalu banyak pertanyaan. Coba lagi sebentar lagi."?**
Batas **Pertanyaan per menit** widget atau batas per pengunjung tercapai. Naikkan **Pertanyaan per menit (semua pengunjung)** bila trafik Anda memang tinggi.

**Apa yang dilihat pengunjung saat kuota harian habis?**
Teks **Jawaban bila tidak ditemukan**. Bila kosong, widget menampilkan "Batas pertanyaan hari ini sudah tercapai. Silakan coba lagi besok." Ini berlaku untuk kuota widget maupun batas harian App.

**Bisakah pengunjung memilih folder lain atau membaca dokumen saya?**
Tidak bisa memilih folder; folder hanya diatur dari console. Namun isi dokumen di folder sumber bisa ditanyakan, dan nama dokumen terlihat bila **Tampilkan sumber di bawah jawaban** aktif.

**Kartu widget menampilkan folder "(dihapus)". Apa artinya?**
Folder sumber itu sudah dihapus. Widget hanya menjawab dari folder yang masih ada; bila semua folder sumber terhapus, widget tidak bisa menjawab. Pilih folder baru di **Sumber jawaban**.

**Apakah riwayat obrolan pengunjung tersimpan?**
Riwayat disimpan di browser pengunjung selama tab masih terbuka, dan bisa dihapus pengunjung lewat tombol **Mulai ulang** (ikon di header widget). Console tidak menampilkan isi percakapan pengunjung.

**Apakah persona bisa membuat AI menjawab di luar dokumen?**
Tidak. Persona hanya menambah gaya dan arahan; aturan platform untuk menjawab dari dokumen saja tetap berlaku.

## Terkait
- Mengelola dokumen dan folder Knowledge (`knowledge-dokumen-dan-folder.md`)
- Menguji pertanyaan di Playground (`knowledge-uji-tanya.md`)
- Pemakaian dan batas Knowledge (`knowledge-pemakaian-dan-batas.md`)
- Menulis dokumen yang mudah dijawab AI (`knowledge-menulis-dokumen-yang-baik.md`)
