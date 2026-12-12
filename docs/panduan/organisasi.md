---
title: Membuat dan Mengelola Organisasi
audience: public
product: bagdja-console
updated: 2026-12-13
---

# Membuat dan mengelola organisasi

> Di mana: menu avatar › **My Organizations**; pemilih organisasi di bilah atas; halaman **Create Organization** · Siapa yang bisa: semua pengguna (membuat organisasi, memilih organisasi aktif); hanya **Owner** organisasi (Edit, Delete)

## Ringkasan
Organisasi adalah wadah tim Anda di Bagdja. Semua App, file Assets, dompet, dan rekening pencairan dimiliki oleh organisasi, bukan oleh akun pribadi. Anda bisa menjadi anggota beberapa organisasi sekaligus, tetapi console selalu bekerja pada satu **organisasi aktif**. Di halaman **My Organizations** Anda membuat organisasi baru, memilih organisasi aktif, membuka pengelolaan anggota, serta (khusus Owner) mengubah dan menonaktifkan organisasi.

## Konsep penting
- **Org ID**: pengenal unik organisasi yang dipakai di URL dan API, misalnya `acme-corp`. Gunakan huruf kecil, angka, dan tanda hubung. Org ID tidak bisa diubah setelah organisasi dibuat.
- **Organisasi aktif**: organisasi yang datanya sedang ditampilkan di semua halaman console. Namanya tampil di bilah atas.
- **Owner**: role dengan semua akses. Pembuat organisasi otomatis menjadi Owner.
- **Org sistem**: organisasi milik operator platform Bagdja. Organisasi ini tidak bisa dihapus.

## Cara menggunakan
### Membuat organisasi
1. Buka menu avatar › **My Organizations**, lalu tekan **Create Organization**. (Pada login pertama tanpa organisasi, halaman ini terbuka otomatis.)
2. Isi kolom:
   - **Org ID** (wajib), mis. `acme-corp`.
   - **Organization Name** (wajib).
   - **Description (optional)**.
   - **Contact Email (optional)**.
3. Tekan **Create Organization**.
4. Organisasi baru langsung menjadi organisasi aktif, Anda menjadi Owner-nya, dan console membuka **Dashboard**.

### Mengganti organisasi aktif dari bilah atas
1. Klik nama organisasi di bilah atas.
2. Pilih organisasi lain dari daftar. Organisasi aktif ditandai centang.
3. Halaman yang sedang terbuka memuat ulang data untuk organisasi yang baru dipilih.

### Mengganti organisasi aktif dari My Organizations
1. Buka menu avatar › **My Organizations**.
2. Pada baris organisasi, tekan **Select**.
3. Console menjadikannya organisasi aktif dan membuka **Dashboard**.

### Melihat daftar organisasi
1. Buka menu avatar › **My Organizations**.
2. Tabel menampilkan **Organization** (logo, nama, Org ID, deskripsi), **Contact**, **Role** Anda di organisasi itu, **Created**, dan **Actions**.

### Mengubah organisasi (Owner)
1. Di **My Organizations**, tekan **Edit** pada baris organisasi. Tombol ini hanya muncul bila role Anda Owner.
2. Ubah **Organization Name** (wajib), **Description**, **Contact Email**, atau **Logo**.
3. Untuk **Logo**, pilih gambar dari Assets organisasi. Daftar otomatis memfilter grup bernama "logo" bila grup itu ada; Anda bisa mencari atau mengganti filter grup. Unggah gambarnya dulu di menu **Assets** bila belum ada.
4. Tekan **Save changes**.

### Menonaktifkan (menghapus) organisasi (Owner)
1. Di **My Organizations**, tekan **Delete** pada baris organisasi. Tombol ini hanya muncul untuk Owner dan tidak muncul pada org sistem.
2. Baca dialog **Delete organization?**: organisasi akan dinonaktifkan dan hilang dari daftar organisasi aktif Anda. Keanggotaan, App, dompet, dan riwayat transaksi tetap disimpan. Token App yang masih aktif bisa tetap berlaku sampai kedaluwarsa.
3. Tekan **Deactivate organization** untuk melanjutkan, atau **Cancel**.
4. Bila organisasi tersebut sedang aktif, console melepas pilihannya dan memakai organisasi lain milik Anda.

### Membuka anggota dan role
1. Di **My Organizations**, tekan **Anggota & Role** pada baris organisasi.
2. Lanjutkan sesuai panduan `anggota-dan-role.md`.

## Pertanyaan umum
**Muncul "Organization orgId already exists" atau "Organization name already exists".**
Org ID dan nama organisasi harus unik di seluruh platform Bagdja. Pilih Org ID atau nama lain.

**Muncul pesan bahwa Org ID "reserved for system use".**
Beberapa Org ID dicadangkan untuk sistem Bagdja. Pilih Org ID lain.

**Bisakah saya mengganti Org ID?**
Tidak. Formulir **Edit Organization** hanya mengubah nama, deskripsi, email kontak, dan logo.

**Kenapa tombol Edit dan Delete tidak muncul?**
Keduanya hanya untuk Owner organisasi. Server juga menolak perubahan dari selain Owner ("Only organization owners can update the organization").

**Bisakah organisasi yang sudah dihapus diaktifkan lagi?**
Penghapusan di console bersifat menonaktifkan; datanya tetap tersimpan. Console tidak menyediakan tombol untuk mengaktifkannya kembali, jadi hubungi tim Bagdja bila Anda membutuhkannya.

**Muncul "Please select an organization first" di halaman lain.**
Belum ada organisasi aktif di tab ini. Pilih organisasi di bilah atas atau lewat **Select** di **My Organizations**.

**Kenapa organisasi aktif kembali ke organisasi pertama?**
Pilihan organisasi aktif disimpan per tab browser. Tab baru, atau tab yang organisasi aktifnya sudah tidak ada di daftar Anda, memakai organisasi pertama di daftar.

**Kenapa daftar logo kosong ("No image assets available")?**
Pemilih logo hanya menampilkan file gambar di Assets organisasi aktif. Unggah gambarnya di menu **Assets**, sebaiknya ke grup bernama "logo".

## Terkait
- `anggota-dan-role.md`
- `masuk-dan-mendaftar.md`
- `membuat-dan-mengelola-app.md`
- `dashboard-dan-notifikasi.md`
