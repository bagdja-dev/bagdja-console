---
title: Mengelola Dokumen dan Folder Knowledge
audience: public
product: bagdja-console
updated: 2026-12-13
---

# Mengelola Dokumen dan Folder Knowledge

> Di mana: **Applications › Owned Apps › [App Anda] › Knowledge › Dokumen** · Siapa yang bisa: melihat dan mengunduh butuh izin `knowledge.documents.view`; membuat folder, upload, reindex, ganti nama, pindah, dan hapus butuh `knowledge.documents.manage`. Role Owner organisasi punya semua izin.

## Ringkasan

Knowledge adalah basis pengetahuan milik sebuah App. Dokumen yang Anda upload di sini menjadi satu-satunya sumber jawaban AI, baik di **Playground**, di widget chat website, maupun lewat API. Dokumen disusun dalam folder. Setiap dokumen diproses dulu (indexing) sebelum bisa dipakai menjawab.

## Konsep penting

- **Folder**: wadah dokumen, bisa bertingkat (subfolder) sampai 10 tingkat. Nama folder harus unik di dalam induk yang sama. Setiap dokumen wajib berada di sebuah folder.
- **Tipe file yang didukung**: PDF, DOCX, TXT, dan Markdown (`.md`, `.markdown`). Tipe diperiksa dari **isi file**, bukan hanya nama. File `.doc` lama dan file lain yang diganti ekstensinya ditolak.
- **Ukuran file**: ada dua batas, keduanya terlihat di **Knowledge › Pemakaian** (kalimat "Batas upload langsung … upload besar hingga …"). File sampai batas upload langsung dikirim lewat layanan Knowledge. File yang lebih besar dikirim langsung ke penyimpanan, sampai batas upload besar. File di atas itu ditolak dengan pesan "File lebih besar dari … MB".
- **PDF hasil scan** (gambar tanpa teks) tidak bisa dibaca karena OCR belum didukung.
- **Potongan**: saat diproses, isi dokumen dipecah menjadi potongan teks. Jumlahnya tampil di baris dokumen ("… potongan") setelah status **Siap**.
- **Duplikat**: file dengan isi yang sama persis di folder yang sama tidak disimpan dua kali. Console menampilkan "File sudah ada … dokumen lama dipakai."

### Status dokumen

| Label | Arti |
|---|---|
| **Mengunggah** | File besar sedang dikirim ke penyimpanan. |
| **Antre** | Menunggu giliran diproses. |
| **Diproses** | Teks sedang diekstrak dan diindeks. |
| **Siap** | Dokumen bisa dipakai untuk menjawab. |
| **Gagal** | Dokumen tidak bisa diindeks. Pesan penyebabnya tampil merah di bawah nama dokumen. |

Selama masih ada dokumen berstatus Mengunggah, Antre, atau Diproses, daftar dokumen diperbarui otomatis setiap beberapa detik.

## Cara menggunakan

### Membuat folder
1. Buka tab **Knowledge**, lalu sub-tab **Dokumen**.
2. Untuk folder paling atas, klik ikon folder plus (**Folder akar baru**) di panel **Folder**. Untuk subfolder, pilih folder induk lalu klik **+ Subfolder** di bawah pohon folder.
3. Isi **Nama folder**, lalu klik **Buat**.

### Mengganti nama, memindahkan, atau menghapus folder
1. Pilih folder di pohon folder.
2. Klik **Ganti nama**, **Pindah**, atau **Hapus** di bawah pohon folder.
3. Untuk **Pindah**, pilih **Folder tujuan**. Pilih **(Akar — tanpa induk)** untuk menjadikannya folder paling atas. Folder tidak bisa dipindah ke dalam dirinya sendiri atau subfoldernya.
4. Untuk **Hapus**, konfirmasi dengan **Hapus semua**. Folder, semua subfolder, dan semua dokumen di dalamnya (beserta file aslinya) dihapus permanen.

### Mengupload dokumen
1. Pilih folder tujuan di panel **Folder**.
2. Klik **Upload** dan pilih satu atau beberapa file, atau seret file ke area daftar dokumen ("Lepaskan untuk upload ke …").
3. Tunggu sampai status dokumen menjadi **Siap**.

File diupload satu per satu. Bila satu file gagal, file berikutnya dalam pilihan yang sama tidak ikut diupload. Ulangi upload untuk file yang belum masuk.

### Mencari dokumen
Ketik di kotak **Cari nama…** untuk menyaring dokumen di folder yang sedang dipilih berdasarkan nama.

### Reindex dokumen
Klik ikon **Reindex** (panah melingkar) di baris dokumen. Dokumen kembali ke status **Antre** lalu diproses ulang. Pakai ini setelah dokumen **Gagal** karena gangguan sementara, atau bila Anda ingin indeks dibuat ulang.

### Mengganti nama atau memindahkan dokumen
1. Klik ikon pensil (**Ganti nama**) atau ikon **Pindah folder** di baris dokumen.
2. Isi nama baru atau pilih **Folder tujuan**, lalu simpan.

Dokumen tidak bisa dipindah ke folder yang sudah berisi file dengan isi yang sama.

### Mengunduh dokumen
Klik ikon **Unduh**. File asli dibuka di tab baru lewat tautan sementara.

### Menghapus dokumen
Klik ikon **Hapus**, lalu konfirmasi. Dokumen, potongan teksnya, dan file aslinya dihapus permanen.

### Memperbarui isi dokumen
Console belum menyediakan tombol untuk mengganti file sebuah dokumen. Upload versi baru ke folder yang sama, tunggu sampai **Siap**, lalu hapus versi lama agar AI tidak menjawab dari isi yang sudah usang.

## Pertanyaan umum

**Kenapa tombol Upload tidak aktif?**
Tombol aktif bila Anda punya izin `knowledge.documents.manage`, sebuah folder sudah dipilih, dan data pemakaian berhasil dimuat (data ini memuat batas ukuran file). Bila belum ada folder, buat folder dulu. Bila tombol tetap tidak aktif padahal folder sudah dipilih, minta juga izin `knowledge.usage.view`.

**Dokumen saya berstatus Gagal. Apa penyebabnya?**
Baca pesan merah di bawah nama dokumen. Pesan yang umum: "No text found in the file. Scanned PDFs need OCR…" (PDF hasil scan), "PDF has … pages; the limit is …. Split the file." (PDF terlalu banyak halaman), "The document is too long … Split the file." (terlalu banyak potongan), atau "Unsupported file content…". Untuk masalah isi file, perbaiki atau pecah file lalu upload ulang. Untuk gangguan sementara, klik **Reindex**.

**Kenapa upload ditolak dengan pesan batas tercapai?**
App sudah mencapai batas jumlah dokumen, penyimpanan, atau jumlah folder. Lihat **Knowledge › Pemakaian**, lalu hapus dokumen yang tidak dipakai.

**Apakah dokumen bisa langsung dipakai setelah upload?**
Belum. Dokumen baru dipakai untuk menjawab setelah statusnya **Siap**.

**Saya upload file yang sama, kenapa tidak muncul dua kali?**
File dengan isi identik di folder yang sama dianggap duplikat; dokumen lama yang dipakai. Di folder lain, file yang sama tetap bisa diupload.

**Apa yang terjadi pada widget bila foldernya saya hapus?**
Widget atau App yang memakai folder itu tidak bisa lagi menjawab dari dokumen di dalamnya. Bila semua folder sumber sebuah widget terhapus, widget tidak punya bahan jawaban sama sekali. Periksa **Sumber jawaban** di pengaturan widget.

**Apakah dokumen saya bisa dibaca orang lain?**
Isi dokumen di folder yang dipakai widget bisa ditanyakan oleh siapa pun yang membuka website tempat widget dipasang. Jangan simpan dokumen rahasia di folder tersebut.

## Terkait
- Menguji pertanyaan di Playground (`knowledge-uji-tanya.md`)
- Widget chat Knowledge (`knowledge-widget-chat.md`)
- Pemakaian dan batas Knowledge (`knowledge-pemakaian-dan-batas.md`)
- Menulis dokumen yang mudah dijawab AI (`knowledge-menulis-dokumen-yang-baik.md`)
