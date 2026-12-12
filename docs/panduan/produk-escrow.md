---
title: Escrow Product dan Biaya Escrow App
audience: public
product: bagdja-console
updated: 2026-12-13
---

# Escrow Product dan Biaya Escrow App

> Di mana: **Applications › Owned Apps** › pilih App › tab **Escrow Product** · Siapa yang bisa: anggota organisasi pemilik App bisa melihat daftar; membuat, mengubah, dan menghapus butuh role **Owner** atau izin `payment.app-catalog.manage`; mengatur **Override fee khusus produk ini** butuh Owner atau izin `payment.escrow-fee-configs.manage`

## Ringkasan

**Escrow** adalah cara bayar di mana dana pembeli ditahan dulu oleh Bagdja, lalu baru diteruskan (**release**) ke penjual setelah transaksi selesai, atau dikembalikan (**refund**) ke pembeli. **Escrow Product** adalah kebijakan escrow milik App Anda yang dipakai saat checkout. Biasanya dibuat satu Escrow Product per website tenant (toko atau klien yang memakai App Anda), lalu dipakai untuk semua produk tenant tersebut.

Di tab ini Anda menentukan nama, mata uang, harga tetap atau dinamis, kebijakan escrow, metode pembayaran, metadata, status, dan bila perlu biaya App (app fee) khusus untuk Escrow Product tersebut. Tanpa Escrow Product, checkout escrow untuk App Anda belum bisa dipakai.

## Konsep penting

- **Escrow Product ID**: ID unik yang dipakai App Anda saat membuat transaksi escrow lewat API. Salin dari kolom **Escrow Product ID**.
- **Pricing**:
  - **Fixed Price**: nominal tetap per transaksi.
  - **Dynamic amount (set per escrow, e.g. cart total)**: nominal ditentukan setiap transaksi, misalnya total keranjang. Tabel menampilkan "Dynamic amount".
- **Escrow Policy**: dua pilihan yang disimpan bersama produk, **Dispute enabled** dan **Full payment required** (keduanya aktif secara default). Escrow Product dengan **Dispute enabled** diberi label "dispute" di kolom **Policy**.
- **Biaya saat release**: setiap kali dana escrow di-release, dua biaya dihitung dari nominal yang di-release:
  - **Fee platform** (Bagdja): diatur Bagdja, **tidak bisa diubah** dari tab ini.
  - **App fee** (aggregator): bagian untuk organisasi pemilik App. Bisa diatur khusus per Escrow Product lewat **Override fee khusus produk ini**.
  - Penjual menerima nominal release dikurangi fee platform dan app fee (dan dikurangi bagian partner bila ada, lihat `partner-dan-pembagian-dana.md`).
  - Refund ke pembeli tidak dipotong biaya.
- **Rumus app fee** per release:
  - Bila nominal release di bawah **Minimum transaction amount**, app fee = 0.
  - Selain itu, app fee = **Fixed fee** + (nominal × **Percentage fee** / 100, dibulatkan ke atas), lalu dinaikkan ke **Minimum fee** bila lebih kecil, dan dibatasi **Maximum fee** bila diisi.
- **App fee masuk ke dompet organisasi pemilik App** dalam mata uang transaksi.
- **Urutan berlaku biaya**: override khusus Escrow Product ini → pengaturan App → pengaturan organisasi → pengaturan default platform. Yang paling spesifik yang dipakai.

## Cara menggunakan

### Membuat Escrow Product

1. Buka **Applications › Owned Apps**, klik App Anda, lalu pilih tab **Escrow Product**.
2. Tekan **Create Escrow Product**.
3. Isi **Name** (wajib). Disarankan memakai nama website tenant agar mudah dicari.
4. Isi **Description** bila perlu.
5. Pilih **Currency**: IDR, USD, MYR, atau SGD.
6. Centang **Dynamic amount (set per escrow, e.g. cart total)** bila nominal berbeda tiap transaksi. Bila tidak, isi **Fixed Price**.
7. Di **Escrow Policy**, atur **Dispute enabled** dan **Full payment required**.
8. Bila perlu, isi **Allowed Payment Methods (optional)**: kode metode dipisah koma, misalnya `QRIS, VA, INTERNAL_WALLET`. Kosongkan untuk mengizinkan semua metode. Isian otomatis diubah ke huruf besar.
9. Bila perlu, isi **Metadata (Optional)** dengan JSON object, misalnya `{"website_id": "..."}`.
10. Atur **Status** dan **Is Active**.
11. Tekan **Create**.

### Mengatur app fee khusus untuk satu Escrow Product

1. Saat membuat atau mengubah Escrow Product, centang **Override fee khusus produk ini**.
2. Form **App fee (aggregator)** muncul, sudah terisi nilai yang sedang berlaku. Isi:
   - **Fixed fee**: biaya tetap per release.
   - **Percentage fee**: persen, tulis angka biasa (mis. `2.5` untuk 2,5%).
   - **Minimum fee**: batas bawah app fee.
   - **Maximum fee**: batas atas; kosongkan bila tanpa batas.
   - **Minimum transaction amount**: di bawah nominal ini app fee = 0.
3. Tekan **Create** atau **Update**. Override disimpan setelah Escrow Product berhasil disimpan.

### Kembali memakai app fee default

1. Buka **Edit** pada Escrow Product.
2. Hilangkan centang **Override fee khusus produk ini**.
3. Tekan **Update**. Override dinonaktifkan dan release berikutnya memakai app fee yang berlaku untuk App atau default platform.

### Mengubah atau menghapus Escrow Product

1. Klik ikon pensil (**Edit**) untuk mengubah, lalu tekan **Update**.
2. Klik ikon tempat sampah (**Delete**) untuk menghapus, lalu konfirmasi "Are you sure you want to delete this escrow product? This action cannot be undone."

### Melihat partner tenant dari Escrow Product

1. Klik ikon **Partner tenant** di baris Escrow Product.
2. Jendela **Partner Tenant** terbuka. Penjelasan lengkap ada di `partner-dan-pembagian-dana.md`.

## Pertanyaan umum

**Bisakah saya mengubah fee platform Bagdja?**
Tidak. Fee platform diatur Bagdja. Form override hanya menampilkan app fee; fee platform yang sedang berlaku ikut tersimpan apa adanya.

**Kotak "Override fee khusus produk ini" sudah tercentang saat saya membuka Edit. Kenapa?**
Escrow Product tersebut sudah punya override aktif. Hilangkan centang dan simpan bila ingin kembali ke app fee default.

**Muncul error saat menyimpan dengan override, padahal Escrow Product-nya tersimpan.**
Escrow Product disimpan lebih dulu, baru override biaya. Bila Anda tidak punya izin `payment.escrow-fee-configs.manage`, penyimpanan override gagal. Cek daftar: bila Escrow Product sudah muncul, minta Owner mengatur override-nya.

**Berapa yang diterima penjual?**
Untuk setiap release: nominal release − fee platform − app fee − bagian partner (bila App membagi ke partner). Refund ke pembeli tidak dipotong biaya.

**Release gagal dengan pesan "App wallet not found for escrow fee".**
App fee dikirim ke dompet organisasi pemilik App dalam mata uang transaksi. Aktifkan dompet organisasi untuk mata uang itu di **Payment › Org's Wallet**.

**Apa arti "No escrow products found. Create one to enable escrow checkout for this app."?**
App belum punya Escrow Product, sehingga checkout escrow belum bisa dipakai. Buat minimal satu.

**Metadata ditolak.**
Metadata harus JSON object yang valid. Kosongkan atau isi `{}` bila tidak dipakai.

## Terkait

- `sengketa-transaksi.md`
- `partner-dan-pembagian-dana.md`
- `produk-app.md`
- `pembayaran-app.md`
