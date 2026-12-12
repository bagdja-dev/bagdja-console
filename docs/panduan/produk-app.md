---
title: Mengelola Produk App
audience: public
product: bagdja-console
updated: 2026-12-13
---

# Mengelola Produk App

> Di mana: **Applications › Owned Apps** › pilih App › tab **Product** · Siapa yang bisa: anggota organisasi pemilik App bisa melihat daftar; membuat, mengubah, dan menghapus produk butuh role **Owner** atau izin `payment.app-catalog.manage`

## Ringkasan

Tab **Product** adalah katalog barang atau layanan yang dijual App Anda, misalnya ujian, kursus, atau e-book. Setiap produk punya nama, tipe, harga (bisa dalam beberapa mata uang), metadata, dan status. Setiap produk juga mendapat **Product ID** yang dipakai App Anda saat memanggil API Bagdja untuk produk tersebut.

Gunakan tab ini saat Anda menambah barang baru di App, mengubah harga, atau menonaktifkan produk yang tidak dijual lagi. Produk di tab ini berbeda dari **Escrow Product** (kebijakan pembayaran dengan dana ditahan). Lihat `produk-escrow.md`.

## Konsep penting

- **App**: aplikasi milik organisasi Anda yang terdaftar di Bagdja. Produk selalu milik satu App.
- **Product ID**: ID unik produk. Salin dari kolom **Product ID** (ikon salin di sebelahnya) untuk dipakai di kode App Anda.
- **Product Type**: teks bebas, misalnya `Exam`, `Course`, `E-Book`, `Quiz`. Bila kosong, tabel menampilkan "Other".
- **Pricing Mode**:
  - **Fixed Pricing**: harga terkunci pada daftar harga yang Anda isi. Cocok untuk barang toko biasa.
  - **Dynamic Pricing**: harga dan item ditentukan App lewat API (metadata) saat transaksi. Cocok untuk integrasi kasir/POS. Daftar harga tidak dipakai dalam mode ini.
- **Price List (Multi-Currency)**: satu produk bisa punya harga dalam beberapa mata uang. Pilihan mata uang di form: IDR, MYR, USD, SGD. Setiap mata uang hanya boleh muncul sekali.
- **Metadata**: data tambahan dalam format JSON object, misalnya `{"questions": 50, "duration": 120}`. Isinya bebas dan dibaca oleh App Anda sendiri.

## Cara menggunakan

### Membuat produk App

1. Buka **Applications › Owned Apps**, lalu klik App Anda.
2. Pilih tab **Product**, lalu tekan **Create Product**.
3. Isi **Product Name** (wajib) dan **Description** (opsional).
4. Isi **Product Type** (wajib), misalnya `Course`.
5. Pilih **Pricing Mode**. Biarkan **Fixed Pricing** bila harga tetap.
6. Bila memakai Fixed Pricing, isi **Price List (Multi-Currency)**:
   - Baris pertama default IDR. Isi harganya.
   - Tekan **Add Currency** untuk menambah mata uang lain. Tombol nonaktif bila semua mata uang sudah dipakai.
   - Hapus baris dengan ikon tempat sampah (hanya muncul bila ada lebih dari satu baris).
7. Bila perlu, isi **Metadata (Optional)** dengan JSON object. Tekan **Format** untuk merapikan.
8. Atur **Status** (**Active** atau **Inactive**) dan centang **Is Active** sesuai kebutuhan.
9. Tekan **Create Product**.

### Mengubah produk App

1. Di tab **Product**, klik ikon pensil (**Edit**) di baris produk.
2. Ubah isian yang diperlukan, lalu tekan **Update Product**.

### Menonaktifkan produk App

1. Klik **Edit** pada produk.
2. Ubah **Status** menjadi **Inactive** dan/atau hilangkan centang **Is Active**.
3. Tekan **Update Product**. Produk tetap ada di daftar dengan status INACTIVE.

### Menghapus produk App

1. Klik ikon tempat sampah (**Delete**) di baris produk.
2. Konfirmasi pesan "Are you sure you want to delete this product? This action cannot be undone."
3. Produk dan semua harganya dihapus permanen.

## Pertanyaan umum

**Muncul pesan "Metadata must be a JSON object" atau "Please fix JSON errors in metadata".**
Metadata harus berupa JSON object (diawali `{` dan diakhiri `}`), bukan array atau teks biasa. Key dan string wajib memakai tanda kutip ganda. Kosongkan kolom atau isi `{}` bila tidak butuh metadata.

**Apa beda Status dan Is Active?**
Keduanya disimpan terpisah di produk. Kolom **Status** di tabel menampilkan nilai **Status** (ACTIVE/INACTIVE). Untuk menonaktifkan produk secara jelas, ubah keduanya sekaligus.

**Kenapa kolom Metadata di tabel hanya menampilkan sebagian isi?**
Tabel hanya meringkas key `questions` dan `duration` (ditampilkan sebagai "Questions" dan "Duration … min"). Key lain tetap tersimpan; buka **Edit** untuk melihat isi lengkapnya.

**Produk dengan Dynamic Pricing tidak punya harga di form. Apakah normal?**
Ya. Dalam mode dynamic, daftar harga disembunyikan dan dikosongkan saat disimpan. Harga dikirim oleh App lewat API saat transaksi.

**Saya mendapat pesan bahwa saya tidak punya izin.**
Membuat, mengubah, dan menghapus produk butuh role Owner atau izin `payment.app-catalog.manage` di organisasi pemilik App. Pastikan juga organisasi aktif di bilah atas adalah pemilik App tersebut.

**Bisakah produk yang dihapus dikembalikan?**
Tidak. Penghapusan bersifat permanen. Bila hanya ingin berhenti menjual, nonaktifkan produk saja.

## Terkait

- `produk-escrow.md`
- `paket-dan-langganan.md`
- `lisensi.md`
- `pembayaran-app.md`
