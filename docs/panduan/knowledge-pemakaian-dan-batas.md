---
title: Pemakaian dan Batas Knowledge
audience: public
product: bagdja-console
updated: 2026-12-13
---

# Pemakaian dan Batas Knowledge

> Di mana: **Applications › Owned Apps › [App Anda] › Knowledge › Pemakaian** · Siapa yang bisa: pengguna dengan izin `knowledge.usage.view` (role Owner organisasi selalu bisa). Tanpa izin ini sub-tab **Pemakaian** tidak tampil.

## Ringkasan

Sub-tab **Pemakaian** menunjukkan seberapa banyak Knowledge App Anda terpakai dibanding batasnya: jumlah dokumen, penyimpanan, dan pertanyaan hari ini, ditambah grafik pertanyaan per hari menurut saluran (Widget, API, Playground). Batas berlaku per App dan ditetapkan oleh Bagdja; pemilik App tidak bisa mengubahnya sendiri dari console.

## Konsep penting

- **Dokumen**: jumlah dokumen di semua folder App ini dibanding batas jumlah dokumen.
- **Penyimpanan**: total ukuran file asli semua dokumen dibanding batas penyimpanan.
- **Pertanyaan hari ini**: semua pertanyaan dari Playground, widget, dan API sejak pukul 00.00 WIB, dibanding batas pertanyaan per hari.
- **Paket**: nama paket batas yang berlaku untuk App, tampil di bawah kartu ("Paket: …").
- **Batas upload langsung** dan **upload besar hingga**: ukuran maksimal satu file. File sampai batas upload langsung dikirim lewat layanan Knowledge; file lebih besar dikirim langsung ke penyimpanan, sampai batas upload besar.
- Ada juga batas jumlah folder per App. Angkanya tidak ditampilkan di kartu; Anda baru melihatnya bila pembuatan folder ditolak.
- Selain batas App, setiap widget punya **Kuota pertanyaan per hari** dan **Pertanyaan per menit** sendiri (lihat `knowledge-widget-chat.md`). Pertanyaan widget dihitung ke kedua batas itu sekaligus.
- Hari dihitung dalam zona waktu WIB (Asia/Jakarta). Hitungan pertanyaan harian kembali ke nol setiap pukul 00.00 WIB.

## Cara menggunakan

### Melihat pemakaian Knowledge
1. Buka tab **Knowledge**, lalu sub-tab **Pemakaian**.
2. Baca tiga kartu: **Dokumen**, **Penyimpanan**, dan **Pertanyaan hari ini**. Setiap kartu menampilkan "terpakai / batas" dan bilah kemajuan. Bilah berubah merah bila pemakaian mencapai 90% atau lebih.
3. Ringkasan jumlah dokumen dan ukuran penyimpanan juga tampil di kanan atas tab Knowledge, di semua sub-tab.

### Membaca grafik Pertanyaan per hari
1. Di kartu **Pertanyaan per hari**, pilih rentang **7 hari**, **30 hari**, atau **90 hari**. Judulnya menampilkan total pertanyaan pada rentang itu.
2. Setiap batang adalah satu hari, ditumpuk per saluran: **Widget**, **API**, dan **Playground**. Arahkan kursor ke batang untuk melihat angka per saluran, total, dan jumlah token hari itu.
3. Klik **Tabel** untuk melihat angka yang sama dalam bentuk tabel (kolom Tanggal, Widget, API, Playground, Total, Token), hari terbaru di atas. Klik **Grafik** untuk kembali.

### Melihat pemakaian per widget
Buka **Knowledge › Widget**. Setiap kartu widget menampilkan **Pertanyaan hari ini** dibanding kuota harian widget tersebut.

### Menjaga pemakaian tetap di bawah batas
1. Hapus dokumen yang tidak dipakai lagi atau versi lama dari dokumen yang sudah diperbarui.
2. Atur **Kuota pertanyaan per hari** tiap widget agar satu website tidak menghabiskan batas harian App.
3. Bila batas App terlalu kecil untuk kebutuhan Anda, hubungi Bagdja.

## Apa yang terjadi bila batas tercapai

| Batas | Akibat |
|---|---|
| Jumlah dokumen | Upload dokumen baru ditolak ("This app reached its limit of … documents"). |
| Penyimpanan | Upload ditolak bila file baru membuat total melewati batas ("This app reached its storage limit of … MB"). |
| Jumlah folder | Folder baru tidak bisa dibuat ("This app reached its limit of … folders"). |
| Pertanyaan per hari (App) | Semua pertanyaan ditolak sampai pukul 00.00 WIB: Playground menampilkan pesan batas, widget menampilkan **Jawaban bila tidak ditemukan** (atau pesan bawaan batas harian), dan API mendapat respons HTTP 429. |
| Kuota harian widget | Hanya widget itu yang berhenti menjawab sampai pukul 00.00 WIB; widget lain dan Playground tetap jalan selama batas App belum habis. |
| Ukuran satu file | File ditolak ("File lebih besar dari … MB"). |

Dokumen dan pertanyaan yang sudah ada tidak terhapus saat batas tercapai.

## Pertanyaan umum

**Bagaimana cara menaikkan batas Knowledge App saya?**
Batas ditetapkan oleh Bagdja dan tidak bisa diubah dari halaman App. Hubungi Bagdja bila Anda butuh batas lebih besar.

**Apakah pertanyaan di Playground ikut dihitung?**
Ya. Pertanyaan Playground masuk ke **Pertanyaan hari ini** dan tampil sebagai **Playground** di grafik.

**Apakah dokumen yang gagal diproses ikut dihitung?**
Ya. Hitungan dokumen dan penyimpanan mencakup semua dokumen yang tersimpan, apa pun statusnya. Hapus dokumen **Gagal** yang tidak akan diperbaiki.

**Kenapa kuota widget belum habis tetapi widget menolak pertanyaan?**
Kemungkinan batas pertanyaan harian App sudah tercapai (dipakai bersama Playground, API, dan widget lain), atau batas per menit sedang tercapai.

**Kapan hitungan pertanyaan harian kembali ke nol?**
Setiap pukul 00.00 WIB.

**Apa arti angka Token di tabel?**
Jumlah token masuk dan keluar model AI untuk semua pertanyaan hari itu, sebagai gambaran besarnya pemrosesan.

**Kenapa muncul "Data pemakaian belum tersedia."?**
Data pemakaian gagal dimuat. Muat ulang halaman; bila tetap muncul, pastikan Anda punya izin `knowledge.usage.view`.

## Terkait
- Mengelola dokumen dan folder Knowledge (`knowledge-dokumen-dan-folder.md`)
- Menguji pertanyaan di Playground (`knowledge-uji-tanya.md`)
- Widget chat Knowledge (`knowledge-widget-chat.md`)
