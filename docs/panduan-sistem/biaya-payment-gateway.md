---
title: Biaya payment gateway per metode bayar
audience: internal
product: bagdja-console
updated: 2026-12-13
---

# Biaya payment gateway per metode bayar

> Di mana: Infrastructure › **PG Fees** · Siapa yang bisa: owner organisasi sistem, atau anggota organisasi sistem dengan `console.infra.payment-fees.view` (lihat) / `console.infra.payment-fees.manage` (ubah)

## Ringkasan

Halaman **Payment Gateway Fees** mengatur metode pembayaran yang tersedia bagi pembeli beserta biayanya, per provider (Midtrans, Duitku, Internal), mata uang, dan cakupan organisasi/App. Setiap baris juga bisa memberi **Topup Reward** kepada organisasi pemicu saat user top-up lewat metode tersebut. Data disimpan di payment-service (`/console/payment-method-fees`).

## Konsep penting

- **Satu baris = satu metode bayar** untuk satu provider, mata uang, dan cakupan (`orgId` / `appId`, `default` = semua).
- **Cakupan menggantikan, tidak digabung.** Teks bantuan di modal berbunyi: bila sebuah org/App punya **minimal satu** metode aktif di cakupannya, pembeli di cakupan itu **hanya** melihat metode tersebut. Metode global disembunyikan, tidak digabungkan. Biarkan Organization dan App di **Global default** agar metode tersedia di mana-mana.
- **Daftar metode tergantung provider:**
  - **Midtrans**: `bank_transfer`, `credit_card`, `qris`, `gopay`, `shopeepay`, `ovo`, `dana`, `linkaja`, `indomaret`, `alfamart`, `akulaku`, `kredivo`.
  - **Duitku**: kode kanal Duitku (mis. `BC` BCA VA, `M2` Mandiri VA, `I1` BNI VA, `OV` OVO, `DA` DANA, `SP` ShopeePay/QRIS, `VC` Credit Card, `FT` Retail). Kode ini dikirim apa adanya ke API Duitku, jadi harus sama persis dengan dokumentasi Duitku.
  - **Internal**: `wallet` (bayar pakai wallet internal).
- **Topup Reward**: "Amount rewarded to the triggering organization when a user completes a topup via this method." Bisa nominal tetap, persen, atau keduanya.

## Cara menggunakan

### Menambah metode bayar global
1. Buka Infrastructure › **PG Fees**, lalu klik tombol **+** di grid **Payment Fees**.
2. Pilih **Provider**.
3. Biarkan **Organization** dan **App** berisi **Global default**.
4. Pilih **Payment Method** dan **Currency** (IDR atau USD).
5. Isi **Fixed Fee** dan **Percentage Fee (%)** (persen utuh, mis. `2.5`).
6. Opsional: isi **Reward Fixed (IDR)** dan **Reward Percentage (%)** di bagian **Topup Reward**.
7. Pilih **Status**, lalu klik **Add**. Tombol **Add** nonaktif sampai **Payment Method** dipilih.

### Membatasi metode untuk satu organisasi atau App
1. Klik **+**, lalu pilih **Organization**. **App** aktif setelah organisasi dipilih.
2. Tambahkan **setiap** metode yang boleh dipakai di cakupan itu. Ingat, metode global tidak ikut tampil begitu cakupan ini punya satu metode aktif.
3. Klik **Add** untuk setiap baris.

### Mengubah atau menonaktifkan metode
1. Klik ikon edit di baris, ubah nilai, lalu klik **Save**.
2. Untuk menyembunyikan metode sementara, set **Status** ke **Inactive**.

### Menghapus metode
1. Klik ikon tempat sampah, lalu konfirmasi **Delete** pada dialog "Delete payment fee?".

## Hati-hati

- **Menambah satu metode aktif di cakupan org/App langsung menyembunyikan semua metode global** bagi pembeli di cakupan itu. Ini sumber paling umum keluhan "metode bayar hilang".
- **Kode Duitku harus tepat.** Kode yang salah dikirim mentah ke Duitku dan transaksinya gagal di sisi provider.
- **Error simpan tidak ditampilkan.** Bila penyimpanan gagal, modal tetap terbuka tanpa pesan (error hanya masuk ke console browser).
- Filter **Provider** di grid hanya menyediakan Midtrans dan Internal. Untuk mencari baris Duitku, pakai pencarian atau kosongkan filter.
- Label **Reward Fixed (IDR)** selalu bertuliskan IDR walaupun baris bermata uang USD.

## Pertanyaan umum

**Pembeli di App X tidak melihat QRIS, padahal ada baris QRIS global. Kenapa?**
Kemungkinan App X (atau organisasinya) punya minimal satu metode aktif di cakupannya sendiri. Tambahkan QRIS juga di cakupan itu, atau nonaktifkan/hapus baris cakupan spesifiknya.

**Apa beda PG Fees dengan Billing Settings di Payment Config?**
PG Fees adalah biaya per metode bayar dan provider. Billing Settings adalah biaya layanan platform per org/app/item/mata uang.

**Siapa yang menerima Topup Reward?**
Organisasi pemicu topup, sesuai teks bantuan di modal.

**Di mana kredensial Midtrans/Duitku diatur?**
Di **PG Credentials**. Lihat [Konfigurasi payment gateway](konfigurasi-payment-gateway.md).

**Bisakah saya mengisi persen sebagai desimal (0.025)?**
Jangan. Field **Percentage Fee (%)** menerima persen utuh: `2.5` berarti 2,5%.

## Terkait

- [Konfigurasi payment gateway](konfigurasi-payment-gateway.md)
- [Aturan biaya layanan dan fee escrow](aturan-biaya-layanan-dan-escrow.md)
- [Akses menu Infrastructure](akses-menu-infrastruktur.md)
