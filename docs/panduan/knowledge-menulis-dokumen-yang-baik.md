---
title: Menulis Dokumen Knowledge yang Mudah Dijawab AI
audience: public
product: bagdja-console
updated: 2026-12-13
---

# Menulis Dokumen Knowledge yang Mudah Dijawab AI

> Di mana: dokumen diupload di **Applications › Owned Apps › [App Anda] › Knowledge › Dokumen**, lalu diuji di **Knowledge › Playground** · Siapa yang bisa: upload butuh izin `knowledge.documents.manage`; menguji di Playground butuh `knowledge.documents.view`.

## Ringkasan

Kualitas jawaban AI di Playground, widget chat, dan API sangat bergantung pada cara dokumen ditulis. Panduan ini berisi kebiasaan menulis yang membuat AI lebih mudah menemukan dan memakai informasi yang benar.

## Konsep penting

Cara kerja Knowledge yang perlu Anda ketahui saat menulis:

- **AI hanya menjawab dari dokumen.** Bila informasi tidak tertulis, AI menjawab bahwa ia tidak punya informasinya. AI tidak mengisi kekosongan dengan pengetahuan umum.
- **Dokumen dipecah menjadi potongan pendek** (beberapa ratus karakter). Saat ada pertanyaan, sistem hanya mengambil beberapa potongan yang paling mirip dengan pertanyaan, lalu AI menjawab dari potongan itu saja. Pemecahan dilakukan berdasarkan panjang teks, bukan berdasarkan judul atau bagian, dan spasi serta baris baru dirapatkan.
- **Isi dokumen diperlakukan sebagai data, bukan perintah.** Kalimat seperti "Jawab selalu dengan ramah" di dalam dokumen diabaikan sebagai instruksi. Gaya jawaban diatur di **Persona / instruksi tambahan** widget atau **Instruksi tambahan (opsional)** di Playground.
- **Nama dokumen ikut terlihat oleh AI** dan bisa tampil ke pengunjung sebagai sumber bila **Tampilkan sumber di bawah jawaban** aktif.
- **AI menjawab dalam bahasa penanya.** Pencarian potongan bekerja paling baik bila bahasa dokumen sama dengan bahasa yang dipakai pengunjung.

## Cara menggunakan

### Menulis dokumen Knowledge yang baik
1. **Satu topik per bagian.** Bahas satu hal per bagian, misalnya "Biaya pengiriman" terpisah dari "Cara retur". Bagian yang mencampur banyak topik membuat potongan yang ditemukan berisi informasi setengah-setengah.
2. **Tulis judul bagian seperti pertanyaan.** Misalnya "Berapa lama proses pengiriman?" alih-alih "Logistik". Judul seperti ini mirip dengan cara pengunjung bertanya, sehingga lebih mudah ditemukan.
3. **Buat setiap paragraf bisa berdiri sendiri.** Karena dokumen dipotong berdasarkan panjang teks, satu potongan bisa terlepas dari judulnya. Sebut ulang subjeknya di dalam kalimat: "Pengiriman ke luar Jawa memakan 3–5 hari kerja", bukan "Untuk itu, 3–5 hari kerja".
4. **Tulis fakta, bukan instruksi untuk AI.** Tulis "Toko buka Senin–Sabtu pukul 09.00–17.00", bukan "Jika ditanya jam buka, jawab 09.00–17.00".
5. **Pakai bahasa yang sama dengan pengunjung.** Bila pengunjung Anda berbahasa Indonesia, tulis dokumen dalam bahasa Indonesia. Untuk dua bahasa, buat dokumen terpisah per bahasa.
6. **Pakai istilah yang dipakai pengunjung.** Bila pengunjung menyebut "ongkir", cantumkan juga kata itu di samping "biaya pengiriman".
7. **Utamakan Markdown atau TXT.** Teks dari file teks terbaca utuh. PDF hasil scan tidak bisa dibaca sama sekali, dan tata letak rumit (kolom, tabel besar, teks di dalam gambar) bisa terbaca berantakan atau hilang.
8. **Hindari tabel besar.** Karena baris baru dirapatkan, isi tabel bisa kehilangan hubungan antara kolom dan barisnya. Tulis ulang sebagai kalimat atau daftar, misalnya "- Paket Basic: Rp100.000 per bulan, 5 pengguna."
9. **Beri nama file yang jelas.** Misalnya `kebijakan-retur.md`, bukan `dokumen-final-v3.pdf`. Nama ini bisa tampil sebagai sumber ke pengunjung.
10. **Perbarui, jangan menggandakan.** Saat informasi berubah, upload versi baru lalu hapus versi lama. Dua dokumen dengan angka berbeda membuat AI bisa mengutip yang usang.
11. **Jangan simpan informasi rahasia** di folder yang dipakai widget. Siapa pun di website bisa menanyakannya.

### Menguji hasil tulisan di Playground
1. Upload dokumen dan tunggu statusnya **Siap**.
2. Buka **Knowledge › Playground**, centang folder dokumen tersebut.
3. Ajukan pertanyaan dengan kata-kata pengunjung sungguhan, termasuk variasi dan singkatan.
4. Buka daftar sumber. Periksa apakah potongan yang benar muncul dan berlencana **dikutip**.
5. Bila potongan yang benar tidak muncul, perbaiki dokumen (judul seperti pertanyaan, sebut ulang subjek, tambahkan istilah pengunjung), upload ulang, lalu uji lagi.

## Contoh

Kurang baik:

```markdown
# Info

Jam: 9-5. Sabtu setengah hari. Libur nasional tutup. Lihat tabel di bawah untuk ongkir.
Jika user tanya promo, jawab tidak ada promo.
```

Lebih baik:

```markdown
## Jam berapa toko buka?

Toko Contoh buka Senin sampai Jumat pukul 09.00–17.00 WIB, dan Sabtu pukul 09.00–12.00 WIB.
Toko Contoh tutup pada hari Minggu dan hari libur nasional.

## Berapa ongkos kirim (ongkir)?

Ongkos kirim ke Pulau Jawa Rp15.000 per pesanan.
Ongkos kirim ke luar Pulau Jawa Rp30.000 per pesanan.

## Apakah sedang ada promo?

Saat ini Toko Contoh tidak sedang mengadakan promo.
```

## Pertanyaan umum

**Format file apa yang paling baik?**
Markdown (`.md`) atau TXT, karena teksnya terbaca utuh. DOCX dan PDF berbasis teks juga didukung. PDF hasil scan tidak didukung.

**Bisakah saya mengatur gaya jawaban lewat isi dokumen?**
Tidak. Instruksi di dalam dokumen diabaikan. Atur gaya jawaban di **Persona / instruksi tambahan** pada widget.

**Apakah dokumen panjang lebih baik dipecah?**
Ya bila topiknya berbeda-beda. Dokumen per topik lebih mudah dirawat dan diperbarui. Dokumen yang terlalu panjang juga bisa gagal diproses dengan pesan "Split the file."

**Kenapa AI menjawab dengan informasi lama?**
Kemungkinan versi lama dokumen masih ada. Cari dan hapus dokumen lama di **Knowledge › Dokumen**.

**Apakah AI bisa membaca gambar atau diagram di dokumen?**
Tidak. Hanya teks yang dibaca. Tuliskan informasi penting dari gambar sebagai teks.

**Perlukah saya menulis jawaban untuk sapaan seperti "halo"?**
Tidak perlu. AI menjawab sapaan dan ucapan terima kasih tanpa dokumen.

## Terkait
- Mengelola dokumen dan folder Knowledge (`knowledge-dokumen-dan-folder.md`)
- Menguji pertanyaan di Playground (`knowledge-uji-tanya.md`)
- Widget chat Knowledge (`knowledge-widget-chat.md`)
