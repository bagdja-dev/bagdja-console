---
title: Anggota dan Role Organisasi
audience: public
product: bagdja-console
updated: 2026-12-13
---

# Mengelola anggota dan role organisasi

> Di mana: menu avatar › **My Organizations** › **Anggota & Role** (tab **Anggota** dan **Role**) · Siapa yang bisa: semua anggota bisa melihat; mengelola anggota butuh **Owner** atau izin `auth.*.org-members.manage`; mengelola role butuh **Owner** atau izin `auth.*.org-roles.manage`

## Ringkasan
Halaman **Anggota & Role** mengatur siapa saja yang bisa bekerja di organisasi Anda dan apa yang boleh mereka lakukan. Anda menambahkan rekan sebagai anggota dengan email akun Bagdja mereka, lalu memberi setiap anggota satu role. Role adalah kumpulan permission (izin) yang menentukan menu, tab, dan aksi yang tersedia. Anggota tidak dihapus permanen; anggota dinonaktifkan sehingga riwayatnya tetap tersimpan dan bisa diaktifkan kembali.

## Konsep penting
- **Role**: kumpulan permission. Setiap anggota memegang tepat satu role di sebuah organisasi.
- **Permission**: izin satu aksi, ditulis sebagai key seperti `auth.*.client-apps.create` (membuat App) atau `knowledge.documents.view` (melihat dokumen Knowledge). Di editor role, permission dikelompokkan per awalan, misalnya `auth`, `knowledge`, `payment`.
- **Owner**: role bawaan dengan semua akses (label **Semua akses**). Role Owner tidak bisa diubah atau dihapus.
- **Role sistem**: role bawaan yang tidak bisa diubah dari console.
- **Anti-eskalasi**: selain Owner, pengelola hanya bisa memberikan permission yang ia miliki sendiri.
- **Waktu berlaku**: perubahan role dan anggota berlaku paling lambat 30 detik.

## Cara menggunakan
### Membuka halaman anggota dan role
1. Buka menu avatar › **My Organizations**.
2. Tekan **Anggota & Role** pada baris organisasi.
3. Judul halaman menampilkan nama organisasi dan role Anda (mis. "Anda: Owner").
4. Pilih tab **Anggota** atau **Role**. Angka di samping nama tab adalah jumlah datanya.

### Menambah anggota
1. Di tab **Anggota**, tekan **Tambah anggota**.
2. Isi **Email** orang tersebut. Orang itu harus sudah punya akun Bagdja dengan email yang sama.
3. Pilih **Role**. Role yang tidak bisa Anda pasang tampil nonaktif dengan alasannya: **(nonaktif)**, **(khusus owner)**, atau **(melebihi hak Anda)**.
4. Tekan **Tambah**. Orang tersebut langsung menjadi anggota; tidak ada email undangan yang perlu diterima.

### Mengganti role anggota
1. Di tab **Anggota**, cari anggotanya lalu tekan ikon kunci (**Ganti role**). Ikon ini hanya ada pada anggota aktif.
2. Pilih role baru di **Role**.
3. Tekan **Simpan**. Perubahan berlaku paling lambat 30 detik.

### Menonaktifkan atau mengaktifkan kembali anggota
1. Untuk melihat anggota nonaktif, centang **Tampilkan nonaktif**.
2. Tekan ikon orang dengan silang (**Nonaktifkan**) atau ikon orang dengan centang (**Aktifkan**) pada baris anggota.
3. Konfirmasi dengan **Nonaktifkan** atau **Aktifkan**. Anggota nonaktif kehilangan akses ke organisasi, tetapi data dan riwayatnya tetap tersimpan.

### Membuat role kustom
1. Di tab **Role**, tekan **Buat role**.
2. Isi **Nama role** (minimal 2 karakter, maksimal 50) dan **Deskripsi** (opsional, maksimal 255 karakter).
3. Centang permission yang diperlukan. Permission yang tidak Anda miliki tidak bisa dicentang. Permission berlabel **Khusus org sistem** hanya berlaku di org sistem.
4. Tekan **Buat role**. Role baru langsung aktif dan siap dipasang ke anggota.

### Mengubah role
1. Di tab **Role**, tekan ikon pensil (**Ubah**) pada kartu role.
2. Ubah nama, deskripsi, atau daftar permission.
3. Hapus centang **Aktif** bila ingin menonaktifkan role. Role nonaktif tidak memberi permission apa pun kepada anggota yang memegangnya.
4. Tekan **Simpan**. Perubahan berlaku paling lambat 30 detik.

### Menghapus role
1. Di tab **Role**, tekan ikon tempat sampah (**Hapus**) pada kartu role.
2. Konfirmasi dengan **Hapus**. Role dihapus permanen.
3. Bila role masih dipakai, pindahkan dulu semua anggotanya ke role lain.

## Pertanyaan umum
**Muncul "No registered user with this email".**
Email tersebut belum terdaftar di Bagdja. Minta orangnya mendaftar dulu (lihat `masuk-dan-mendaftar.md`), lalu tambahkan lagi. Huruf besar/kecil pada email tidak berpengaruh.

**Muncul "User is already a member of this organization".**
Orang itu sudah menjadi anggota aktif. Bila ingin mengganti role-nya, pakai **Ganti role**.

**Bagaimana bila saya menambahkan email anggota yang sudah nonaktif?**
Anggota tersebut diaktifkan kembali dengan role yang Anda pilih.

**Kenapa saya tidak bisa menurunkan atau menonaktifkan Owner?**
Organisasi harus selalu punya minimal satu Owner aktif. Pesan "The last owner cannot be removed or demoted" berarti Anda perlu menambahkan Owner lain dulu. Selain itu, hanya Owner yang boleh mengubah keanggotaan Owner atau memasang role Owner.

**Kenapa tombol aksi tidak muncul di baris saya sendiri?**
Selain Owner, pengelola tidak bisa mengubah keanggotaannya sendiri dan tidak bisa mengubah role yang sedang ia pakai (label **Role Anda**).

**Role tidak bisa dihapus padahal kartu menunjukkan "0 anggota aktif".**
Hitungan di kartu hanya anggota aktif, sedangkan penghapusan juga ditolak bila role masih dipegang anggota nonaktif. Centang **Tampilkan nonaktif** di tab **Anggota**, pindahkan anggota nonaktif itu ke role lain, lalu hapus role.

**Muncul "A role with this name already exists" atau "The Owner role is reserved".**
Nama role harus unik di organisasi dan nama Owner dicadangkan. Gunakan nama lain.

**Anggota baru belum melihat menu yang seharusnya.**
Perubahan berlaku paling lambat 30 detik. Pastikan juga anggota memilih organisasi yang benar di bilah atas dan memuat ulang halaman.

## Terkait
- `organisasi.md`
- `membuat-dan-mengelola-app.md`
- `masuk-dan-mendaftar.md`
