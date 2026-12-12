---
title: Kanal pencairan (payout channels)
audience: internal
product: bagdja-console
updated: 2026-12-13
---

# Kanal pencairan (payout channels)

> Di mana: Infrastructure › **Payout Channels** · Siapa yang bisa: owner organisasi sistem, atau anggota organisasi sistem dengan `payment.payout-channels.manage`

## Ringkasan

Halaman **Payout Channels** mengatur cara dana ditarik (withdraw) dari wallet ke rekening tujuan. Ada dua tab:

- **Channels & Fees**: channel = engine × metode tujuan, lengkap dengan biaya ke user, batas nominal, estimasi waktu, dan prioritas tampil.
- **Payout Methods**: katalog bank dan e-wallet tujuan (mis. BCA, DANA) yang dipakai rekening payout dan channel.

Biaya channel dipotong dari nominal penarikan, dan user memilih channel sendiri saat menarik dana.

## Konsep penting

- **Engine**:
  - **Manual**: transfer dilakukan tim Finance dan disetujui admin.
  - **Midtrans Iris**: disbursement otomatis lewat Midtrans.
  - **Duitku**: disbursement otomatis lewat Duitku.
- **Cakupan** `(orgId, appId)`, dengan `default` = semua. Teks bantuan di modal: bila org/App punya **satu saja** channel aktif di cakupannya, user di cakupan itu hanya melihat channel tersebut. Channel global tidak ikut ditampilkan.
- **Rumus biaya** (sama dengan **Simulasi biaya** di modal): `fee = Fixed Fee + ceil(nominal × Percentage Fee / 100)`, lalu dibatasi **Min Fee** dan **Max Fee** bila diisi. Yang diterima rekening = nominal − fee.
- **Provider Cost** adalah biaya riil ke provider yang ditanggung platform. Nilainya hanya untuk laporan margin dan tidak dibebankan ke user.
- **Snapshot**: biaya withdrawal yang sudah berjalan tersimpan sebagai snapshot, jadi mengubah atau menghapus channel tidak memengaruhi penarikan yang sedang diproses.
- **Kode metode permanen**: **Code** metode tidak bisa diubah setelah dibuat karena dipakai rekening dan channel.

## Cara menggunakan

### Menambah metode tujuan ke katalog
1. Buka tab **Payout Methods** lalu klik **+**.
2. Isi **Code** (huruf besar, angka, underscore, mis. `BCA`) dan **Name**.
3. Pilih **Type** (**Bank** / **E-wallet**) dan **Currency**.
4. Pilih **Status**, lalu simpan.

### Menambah channel
1. Buka tab **Channels & Fees** lalu klik **+**.
2. Pilih **Engine** dan **Destination Method**. Metode nonaktif ditandai "(inactive)".
3. Pilih **Organization** dan **App**, atau biarkan **Global default**.
4. Isi **Currency**, **Provider Bank Code** (kode bank versi provider, mis. kode numerik untuk Duitku atau kode huruf kecil untuk Midtrans; kosongkan untuk Manual), dan **Priority** (lebih tinggi tampil lebih dulu).
5. Di **Biaya ke user (dipotong dari nominal)**, isi **Fixed Fee**, **Percentage Fee (%)**, **Min Fee**, dan **Max Fee**. Kosong berarti tanpa batas.
6. Di **Batas & operasional**, isi **Min Amount**, **Max Amount**, **Provider Cost**, dan **Estimated Time** (mis. "Instan" atau "Maks. 1x24 jam kerja").
7. Cek hasilnya di **Simulasi biaya** dengan mengubah **Nominal contoh**. **Diterima rekening** berwarna merah bila hasilnya ≤ 0.
8. Pilih **Status**, lalu simpan.

### Mengubah channel
1. Klik ikon edit di baris.
2. **Engine**, **Destination Method**, **Organization**, **App**, dan **Currency** terkunci. Yang bisa diubah hanya kode provider, biaya, batas, estimasi waktu, prioritas, dan status.

### Menghapus atau menonaktifkan channel
1. Utamakan menonaktifkan: edit lalu set **Status** ke **Inactive** ("Disembunyikan dari user").
2. Bila tetap perlu dihapus, klik ikon tempat sampah lalu konfirmasi pada "Delete payout channel?".

## Hati-hati

- **Satu channel aktif di cakupan org/App menyembunyikan semua channel global** bagi user di cakupan itu.
- **Jangan hapus metode di katalog.** UI memang tidak menyediakan hapus metode. Nonaktifkan saja karena metode dipakai rekening dan channel.
- **Provider Bank Code yang salah** pada engine otomatis membuat disbursement gagal di sisi provider. Kosongkan hanya untuk engine Manual.
- **Biaya ≥ nominal** membuat user tidak menerima apa-apa. Selalu cek **Simulasi biaya** untuk nominal kecil, dan pertimbangkan **Min Amount**.
- Bila Anda tidak punya permission, halaman menampilkan peringatan "Halaman ini khusus anggota organisasi sistem dengan permission `payment.payout-channels.manage`" dan tab tidak ditampilkan.

## Pertanyaan umum

**Apakah mengubah biaya channel memengaruhi withdrawal yang sedang diproses?**
Tidak. Biaya withdrawal disimpan sebagai snapshot saat dibuat.

**User di App X tidak melihat channel BCA global. Kenapa?**
App X atau organisasinya punya minimal satu channel aktif di cakupan sendiri. Tambahkan BCA di cakupan itu juga.

**Apa fungsi Provider Cost?**
Untuk laporan margin: biaya riil ke provider yang ditanggung platform. Nilai ini tidak memengaruhi biaya ke user.

**Bisakah kode metode diganti?**
Tidak. Buat metode baru dan nonaktifkan yang lama.

**Di mana kredensial Midtrans/Duitku untuk disbursement diatur?**
Halaman ini tidak menyimpan kredensial. Lihat [Konfigurasi payment gateway](konfigurasi-payment-gateway.md) untuk kredensial yang dikelola Console.

## Terkait

- [Konfigurasi payment gateway](konfigurasi-payment-gateway.md)
- [Akses menu Infrastructure](akses-menu-infrastruktur.md)
