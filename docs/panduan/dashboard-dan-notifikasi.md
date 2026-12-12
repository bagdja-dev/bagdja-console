---
title: Dashboard dan Notifikasi
audience: public
product: bagdja-console
updated: 2026-12-13
---

# Dashboard dan notifikasi

> Di mana: menu **Dashboard**; ikon lonceng di bilah atas; halaman **Notifications** (lonceng › **View All Notifications**) · Siapa yang bisa: semua pengguna yang sudah masuk

## Ringkasan
**Dashboard** adalah halaman pertama setelah Anda masuk ke console. Saat ini isinya sapaan, email akun yang sedang dipakai, dan kartu fitur yang akan datang; belum ada statistik atau ringkasan data. Notifikasi memberi tahu Anda tentang kejadian yang berkaitan dengan akun Anda. Lonceng di bilah atas menampilkan notifikasi terbaru dan jumlah yang belum dibaca, sedangkan halaman **Notifications** menampilkan daftar lengkap. Notifikasi melekat pada akun Anda, bukan pada organisasi, sehingga tidak berubah saat Anda mengganti organisasi aktif.

## Konsep penting
- **Unread / Read**: status notifikasi. Notifikasi baru berstatus **Unread** sampai Anda menandainya sudah dibaca.
- **Pembaruan otomatis**: lonceng terhubung ke layanan event Bagdja. Saat ada event yang relevan untuk akun Anda, daftar di lonceng dimuat ulang tanpa perlu me-refresh halaman.

## Cara menggunakan
### Membaca Dashboard
1. Pilih **Dashboard** di sidebar (atau masuk ke console; Dashboard terbuka otomatis).
2. Bagian atas menampilkan **Welcome, <nama Anda>** dan **Signed in as <email>**. Pastikan email ini adalah akun yang ingin Anda pakai.
3. Kartu **Ecommerce Connect** dan **Email Processing** berlabel **Coming soon** dan belum bisa diklik.
4. Untuk pekerjaan sehari-hari, gunakan menu di sidebar, misalnya **Applications › Owned Apps** untuk mengelola App.

### Melihat notifikasi terbaru lewat lonceng
1. Klik ikon lonceng di bilah atas. Angka merah di lonceng menunjukkan jumlah notifikasi yang belum dibaca (ditampilkan **9+** bila lebih dari sembilan).
2. Panel **Notifications** menampilkan judul, isi singkat, dan waktu relatif (mis. "5 minutes ago"). Notifikasi yang belum dibaca ditulis tebal.
3. Arahkan kursor ke sebuah notifikasi untuk memunculkan tombol aksinya:
   - ikon centang (**Mark as read**) untuk menandai sudah dibaca;
   - ikon tempat sampah (**Delete**) untuk menghapus.
4. Tekan **View All Notifications** untuk membuka halaman lengkap.

### Mengelola notifikasi di halaman Notifications
1. Buka lonceng › **View All Notifications**.
2. Tabel menampilkan kolom **Title**, **Message**, **Status** (**Read** / **Unread**), **Created**, dan **Actions**. Jumlah yang belum dibaca tampil di bawah judul halaman (mis. "3 unread").
3. Di kolom **Actions**, tekan ikon centang (**Mark as read**) atau ikon tempat sampah (**Delete**).
4. Halaman memuat 20 notifikasi sekaligus. Tekan **Load More** untuk memuat berikutnya; tombol berubah menjadi **No More Notifications** bila semuanya sudah tampil.
5. Tekan **Refresh** untuk memuat ulang dari awal.

## Pertanyaan umum
**Kenapa Dashboard saya kosong selain sapaan?**
Dashboard saat ini memang hanya berisi sapaan dan kartu fitur yang akan datang. Data App, dompet, dan lainnya ada di menu masing-masing di sidebar.

**Apakah ada tombol "tandai semua sudah dibaca"?**
Belum. Tandai satu per satu dengan ikon centang.

**Apakah notifikasi yang dihapus bisa dikembalikan?**
Tidak. Penghapusan langsung dijalankan tanpa dialog konfirmasi, jadi pastikan Anda memang tidak membutuhkannya lagi.

**Kenapa jumlah "unread" di halaman Notifications berbeda dengan angka di lonceng?**
Halaman Notifications menghitung notifikasi yang belum dibaca dari data yang sudah dimuat saja. Tekan **Load More** sampai habis untuk melihat jumlah keseluruhan.

**Saya mengganti organisasi aktif, tetapi notifikasinya sama.**
Itu normal. Notifikasi milik akun Anda, bukan milik organisasi.

**Notifikasi baru tidak muncul di lonceng.**
Lonceng diperbarui otomatis bila koneksi ke layanan event berhasil. Bila tidak muncul, muat ulang halaman atau buka **View All Notifications** lalu tekan **Refresh**.

**Halaman Notifications menampilkan "No notifications".**
Belum ada notifikasi untuk akun Anda. Notifikasi akan muncul di sana ketika event berhasil dikirimkan ke akun Anda.

## Terkait
- `masuk-dan-mendaftar.md`
- `organisasi.md`
