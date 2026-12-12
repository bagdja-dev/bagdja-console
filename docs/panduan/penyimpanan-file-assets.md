---
title: Penyimpanan File (Assets)
audience: public
product: bagdja-console
updated: 2026-12-13
---

# Penyimpanan File (Assets)

> Di mana: sidebar **Assets** › **My Assets** dan **Groups** · Siapa yang bisa: semua anggota aktif organisasi aktif

## Ringkasan

Assets adalah tempat menyimpan file milik organisasi, misalnya logo, gambar produk, atau dokumen PDF. Setiap file disimpan di dalam sebuah **group** dan mendapat URL yang bisa disalin untuk dipakai di App, website, atau email. File gambar di Assets juga muncul sebagai pilihan saat Anda memilih logo organisasi, logo App, latar halaman login App, dan avatar widget Knowledge. Semua data mengikuti organisasi aktif di bilah atas; ganti organisasi untuk melihat file organisasi lain.

## Konsep penting

- **Asset**: satu file yang diunggah, dengan nama, tipe file (MIME type, mis. `image/png`), ukuran, dan waktu dibuat.
- **Group**: folder untuk mengelompokkan asset, mis. "Product Images" atau "Logo". Setiap asset wajib masuk satu group, jadi buat group dulu sebelum mengunggah.
- **URL file**: alamat langsung ke file, dipakai oleh **View**, **Copy URL**, dan **Download**. Perlakukan URL ini sebagai tautan publik: siapa pun yang memegangnya bisa membuka file. Jangan unggah file rahasia.

## Cara menggunakan

### Membuat group
1. Buka **Assets › Groups** (halaman **Asset Groups**).
2. Tekan **Create Group**.
3. Isi **Group Name** (wajib), mis. `Product Images`, dan **Description (optional)**.
4. Tekan **Create Group**. Anda kembali ke daftar group.

### Mengubah atau menghapus group
1. Di **Assets › Groups**, tekan ikon pensil (**Edit**) pada baris group.
2. Ubah nama atau deskripsi langsung di baris itu, lalu tekan ikon centang (**Save**), atau ikon silang (**Cancel**) untuk batal.
3. Untuk menghapus, tekan ikon tempat sampah (**Delete**) lalu konfirmasi. Group yang masih berisi file tidak bisa dihapus.

### Mengunggah file
1. Buka **Assets › My Assets**, lalu tekan **Create New** (atau **Create Asset** bila daftar masih kosong).
2. Di halaman **Create New Asset**, klik area **Click to upload** dan pilih file. Semua tipe file diterima. Gambar langsung tampil sebagai pratinjau; tekan **Remove file** untuk mengganti pilihan.
3. Pilih **Group** (wajib). Group pertama terpilih otomatis.
4. Isi **Name (optional)**. Bila dikosongkan, nama file asli dipakai.
5. Tekan **Upload Asset**. Setelah berhasil, Anda kembali ke **My Assets**.

### Mencari file dan menyalin URL
1. Di **My Assets**, pilih group di **Filter by Group** untuk menampilkan isi satu group (jumlah file tampil di sebelahnya), atau **All Groups** untuk semua.
2. Tabel menampilkan **Asset**, **Group**, **Type**, **Size**, dan **Created**. File terbaru tampil paling atas.
3. Tekan **View** di bawah nama file untuk membukanya di tab baru.
4. Tekan **Copy URL** untuk menyalin alamat file (tombol berubah menjadi **Copied!**), atau **Download** untuk mengunduhnya.

### Memakai file sebagai logo atau gambar
1. Unggah gambar ke Assets lebih dulu.
2. Di formulir yang meminta gambar (mis. **Logo** organisasi atau App, **Login Background** di **Edit App**, atau avatar widget Knowledge), buka pemilih asset dan pilih gambarnya. Pemilih ini hanya menampilkan file bertipe gambar.
3. Tips: beri nama group `logo` untuk logo dan `background` untuk latar login. Pemilih **Logo** dan **Login Background** otomatis membuka group dengan nama tersebut bila ada.

## Pertanyaan umum

**Kenapa muncul "No groups available. Please create a group first." saat mengunggah?**
Organisasi aktif belum punya group. Buat group di **Assets › Groups**, lalu ulangi unggah.

**Kenapa muncul "Organization ID not found. Please select an organization first."?**
Console belum tahu organisasi aktif Anda. Pilih organisasi di bilah atas, lalu ulangi.

**Bisakah saya menghapus atau mengganti nama file yang sudah diunggah?**
Belum. Halaman **My Assets** hanya menyediakan View, Copy URL, dan Download. Untuk mengganti file, unggah versi baru dan pakai URL barunya.

**Kenapa group saya tidak bisa dihapus?**
Group yang masih berisi file ditolak saat dihapus. Karena file belum bisa dihapus dari console, group yang sudah berisi file tidak bisa dihapus.

**File saya tidak muncul di pemilih logo.**
Pemilih logo hanya menampilkan file gambar. File PDF atau tipe lain tidak muncul di sana. Pastikan juga Anda berada di organisasi yang sama dengan tempat file diunggah.

**Apakah ada batas ukuran atau tipe file?**
Console menerima semua tipe file dan tidak memeriksa ukuran sebelum mengunggah. Bila server menolak file, pesan errornya tampil di atas formulir.

**Apakah file bisa dilihat orang lain?**
Daftar file di console hanya terlihat oleh anggota organisasi. Namun URL file dibuka langsung di browser, jadi anggap URL itu tautan publik: siapa pun yang memegangnya bisa membuka file.

## Terkait
- `messaging-app.md`
