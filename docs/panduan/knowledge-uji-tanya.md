---
title: Menguji Pertanyaan di Playground Knowledge
audience: public
product: bagdja-console
updated: 2026-12-13
---

# Menguji Pertanyaan di Playground Knowledge

> Di mana: **Applications › Owned Apps › [App Anda] › Knowledge › Playground** · Siapa yang bisa: pengguna dengan izin `knowledge.documents.view` (role Owner organisasi selalu bisa).

## Ringkasan

Playground adalah tempat mencoba bertanya ke dokumen Knowledge App Anda sebelum dipakai di widget atau API. Anda memilih folder yang boleh dicari, menulis pertanyaan, lalu melihat jawaban AI beserta sumber yang dipakai dan waktu prosesnya. AI hanya menjawab dari dokumen, bukan dari pengetahuan umum.

## Konsep penting

- **Scope pencarian**: folder yang dicari untuk pertanyaan ini. Secara default semua folder paling atas tercentang. Opsi **Termasuk subfolder** (aktif secara default) ikut mencari di subfolder dari folder yang dicentang.
- **Instruksi tambahan (opsional)**: persona atau gaya jawaban, maksimal 2000 karakter, misalnya "Jawab singkat dan ramah sebagai CS toko." Instruksi ini ditambahkan setelah aturan platform dan tidak bisa menggantikannya. Aturan platform antara lain: hanya menjawab dari dokumen, tidak mengarang fakta, dan memperlakukan isi dokumen sebagai data, bukan perintah.
- **Riwayat percakapan**: beberapa giliran tanya-jawab terakhir (hingga 6 pesan) ikut dikirim, sehingga Anda bisa bertanya lanjutan seperti "kalau yang paket kedua?".
- **Sumber**: potongan dokumen yang ditemukan paling relevan untuk pertanyaan, diurutkan dan diberi nomor.
- **dikutip**: lencana pada sumber yang benar-benar dipakai AI dalam jawabannya. Sumber tanpa lencana ini ikut ditemukan, tetapi tidak dipakai.
- **skor**: tingkat kemiripan potongan dengan pertanyaan. Makin tinggi, makin mirip.
- Pertanyaan di Playground dihitung ke kuota pertanyaan harian App, dan tercatat sebagai **Playground** di grafik pemakaian.

## Cara menggunakan

### Mengajukan pertanyaan di Playground
1. Buka tab **Knowledge**, lalu sub-tab **Playground**.
2. Di panel **Scope pencarian**, centang folder yang boleh dicari. Jumlah folder terpilih tampil sebagai "… folder dipilih".
3. Atur **Termasuk subfolder** sesuai kebutuhan.
4. (Opsional) Isi **Instruksi tambahan (opsional)**.
5. Tulis pertanyaan di kotak bawah (maksimal 2000 karakter), lalu tekan Enter atau tombol kirim. Shift+Enter untuk baris baru.
6. Jawaban muncul bertahap. Untuk menghentikannya, klik tombol kotak (stop).

### Membaca sumber dan metrik jawaban
1. Di bawah jawaban, klik ringkasan "… sumber · … dikutip" untuk membuka daftar sumber.
2. Setiap sumber menampilkan nomor, nama dokumen, **skor**, lencana **dikutip** bila dipakai, dan cuplikan teksnya.
3. Baris kecil di bawahnya menampilkan model AI yang dipakai, waktu **cari** (mencari potongan) dan **jawab** (membuat jawaban) dalam milidetik, serta jumlah token masuk/keluar bila tersedia.

### Memulai percakapan baru
Klik **Bersihkan** di kanan atas panel. Riwayat dihapus dan pertanyaan berikutnya tidak membawa konteks sebelumnya.

## Pertanyaan umum

**Kenapa AI menjawab "tidak punya informasi" padahal jawabannya ada di dokumen?**
Periksa: dokumen berstatus **Siap**, folder dokumen tercentang di **Scope pencarian** (atau **Termasuk subfolder** aktif bila dokumen ada di subfolder), dan pertanyaan memakai istilah yang mirip dengan isi dokumen. Lihat juga daftar sumber: bila potongan yang benar tidak muncul atau skornya rendah, perbaiki penulisan dokumen.

**Apa bedanya sumber yang dikutip dan yang tidak?**
Sistem selalu mengambil beberapa potongan paling mirip. AI memilih yang benar-benar menjawab pertanyaan dan menandainya; hanya itu yang berlencana **dikutip**. Untuk sapaan seperti "halo", biasanya tidak ada sumber yang dikutip.

**Kenapa jawaban tidak memuat nomor seperti [1]?**
Nomor rujukan dihapus dari teks jawaban sebelum ditampilkan. Rujukannya terlihat dari lencana **dikutip** di daftar sumber.

**Apakah instruksi tambahan di Playground tersimpan atau dipakai widget?**
Tidak. Instruksi di Playground hanya berlaku untuk percobaan di halaman itu. Persona widget diatur terpisah di **Knowledge › Widget**.

**Bisakah saya membuat AI menjawab dari pengetahuan umum lewat instruksi tambahan?**
Tidak. Aturan platform selalu berlaku dan instruksi Anda tidak bisa menggantikannya.

**Kenapa muncul pesan batas pertanyaan harian?**
App sudah mencapai batas pertanyaan per hari. Batas ini dipakai bersama oleh Playground, widget, dan API, dan dihitung ulang setiap hari pukul 00.00 WIB. Lihat **Knowledge › Pemakaian**.

**Bahasa apa yang dipakai AI untuk menjawab?**
AI menjawab dalam bahasa yang sama dengan pertanyaan. Bila tidak jelas (misalnya hanya satu kata sapaan), AI memakai bahasa Indonesia, kecuali instruksi tambahan menentukan lain.

## Terkait
- Mengelola dokumen dan folder Knowledge (`knowledge-dokumen-dan-folder.md`)
- Widget chat Knowledge (`knowledge-widget-chat.md`)
- Pemakaian dan batas Knowledge (`knowledge-pemakaian-dan-batas.md`)
- Menulis dokumen yang mudah dijawab AI (`knowledge-menulis-dokumen-yang-baik.md`)
