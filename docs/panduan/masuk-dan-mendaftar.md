---
title: Masuk, Mendaftar, dan Keluar dari Bagdja Console
audience: public
product: bagdja-console
updated: 2026-12-13
---

# Masuk, mendaftar, dan keluar dari Bagdja Console

> Di mana: halaman depan console.bagdja.com (**Masuk** / **Buat akun**), halaman Login console, menu avatar › **Sign out** · Siapa yang bisa: semua orang (mendaftar), pemilik akun Bagdja (masuk)

## Ringkasan
Bagdja Console tidak punya formulir password sendiri. Semua proses masuk, pendaftaran, lupa password, dan verifikasi email dilakukan di **Bagdja Login**, halaman login terpusat (SSO, satu akun untuk semua layanan Bagdja). Console hanya mengarahkan Anda ke Bagdja Login lalu menerima Anda kembali setelah berhasil. Akun yang sama dipakai untuk console dan untuk semua App yang memakai Bagdja Login. Setelah masuk pertama kali, console meminta Anda membuat organisasi bila Anda belum menjadi anggota organisasi mana pun.

## Konsep penting
- **Bagdja Login**: halaman login terpusat Bagdja. Password, pendaftaran, reset password, dan verifikasi email diurus di sini, bukan di console.
- **Sesi console**: tanda masuk disimpan di tab browser yang sedang Anda pakai. Menutup tab atau browser mengakhiri sesi di tab tersebut.
- **Organisasi**: wadah tim Anda. Console membutuhkan minimal satu organisasi untuk bisa dipakai (lihat `organisasi.md`).

## Cara menggunakan
### Mendaftar akun baru
1. Buka console.bagdja.com, lalu tekan **Buat akun** (atau **Buat akun & daftarkan aplikasi**).
2. Anda otomatis diarahkan ke halaman pendaftaran Bagdja Login. Bila tidak berpindah otomatis, tekan **Klik di sini bila tidak diarahkan otomatis**.
3. Isi formulir pendaftaran di Bagdja Login.
4. Buka email verifikasi yang dikirim ke alamat email Anda, lalu klik tautannya.
5. Bila tautan verifikasi membawa Anda kembali ke console dan verifikasi berhasil, console menampilkan **Email Verified Successfully!** dan mengarahkan Anda ke halaman login dalam 5 detik. Anda juga bisa menekan **Go to Login**.
6. Lanjutkan dengan langkah "Masuk ke console" di bawah.

### Masuk ke console
1. Buka console.bagdja.com lalu tekan **Masuk**, atau buka langsung halaman yang Anda butuhkan (console mengarahkan ke halaman login bila Anda belum masuk).
2. Di halaman **Welcome Back**, tekan **Sign in Now**.
3. Masuk di Bagdja Login dengan akun Bagdja Anda.
4. Anda dikembalikan ke console. Console membuka halaman yang tadi ingin Anda buka, atau **Dashboard** bila tidak ada.

### Login pertama tanpa organisasi
1. Setelah masuk, console memeriksa organisasi Anda.
2. Bila Anda belum menjadi anggota organisasi mana pun, console langsung membuka halaman **Create Organization**.
3. Isi formulir dan tekan **Create Organization** (detail kolom ada di `organisasi.md`). Organisasi baru langsung menjadi organisasi aktif dan Anda dibawa ke **Dashboard**.
4. Bila Anda akan bergabung ke organisasi rekan, Anda juga bisa meminta Owner organisasi tersebut menambahkan email Anda sebagai anggota (lihat `anggota-dan-role.md`).

### Lupa password
1. Di halaman login console, tekan **Forgot password?**.
2. Anda diarahkan ke halaman reset password Bagdja Login. Ikuti petunjuk di sana.
3. Setelah password diganti, kembali ke console dan tekan **Sign in Now**.

### Keluar (Sign out)
1. Klik avatar Anda di pojok kanan atas.
2. Pilih **Sign out**.
3. Console menghapus sesi di browser ini dan membuka halaman login.

## Pertanyaan umum
**Muncul pesan "Missing code_verifier. Session may have expired." atau "State parameter validation failed".**
Proses login dimulai di tab yang berbeda atau sesinya kedaluwarsa. Tekan **Back to Login**, lalu ulangi dari **Sign in Now** dan selesaikan login di tab yang sama.

**Muncul "No authentication data received" atau "Failed to process authentication".**
Console tidak menerima data login dari Bagdja Login. Tekan **Back to Login** dan coba lagi. Bila terus terjadi, hapus cookie situs console lalu ulangi.

**Muncul "Failed to initiate login. Please try again." saat menekan Sign in Now.**
Console gagal menyiapkan proses login. Muat ulang halaman lalu coba lagi.

**Kenapa saya diminta masuk lagi saat membuka console di tab baru?**
Sesi console disimpan per tab browser. Tab baru yang tidak membawa sesi tersebut akan diarahkan ke halaman login.

**Verifikasi email gagal. Apa yang harus saya lakukan?**
Halaman verifikasi menampilkan pesan kesalahan beserta tombol **Go to Login** dan **Register Again**. Coba masuk dulu; bila akun belum terverifikasi, daftar ulang atau minta tautan verifikasi baru di Bagdja Login.

**Apakah saya bisa mengganti password atau profil dari console?**
Tidak. Menu **Profile** di menu avatar belum berfungsi. Ganti password lewat **Forgot password?** di halaman login.

**Apakah Sign out juga mengeluarkan saya dari App lain?**
Sign out di console menghapus sesi console di browser ini. App lain yang memakai Bagdja Login punya sesinya sendiri.

## Terkait
- `organisasi.md`
- `dashboard-dan-notifikasi.md`
- `anggota-dan-role.md`
