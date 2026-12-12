---
title: Dompet Organisasi
audience: public
product: bagdja-console
updated: 2026-12-13
---

# Dompet Organisasi

> Di mana: **Payment › Org's Wallet** (halaman **Wallet**) · Siapa yang bisa: anggota organisasi aktif (data yang tampil mengikuti izin Anda di organisasi); **hanya Owner organisasi** yang bisa menarik dana organisasi

## Ringkasan

Dompet organisasi menyimpan dana milik organisasi yang sedang aktif di bilah atas Bagdja Console, misalnya hasil penjualan App Anda. Setiap mata uang punya dompet sendiri. Di halaman ini Anda bisa mengaktifkan dompet, melihat saldo, mengisi saldo (**Top Up**), mengajukan penarikan (**Withdraw**), serta melihat riwayat mutasi dan riwayat penarikan.

Dompet organisasi terpisah dari dompet pribadi Anda. Bila Anda berpindah organisasi di bilah atas, halaman ini otomatis memuat dompet organisasi yang baru dipilih.

## Konsep penting

- **Satu dompet per mata uang.** Kartu dompet ditampilkan untuk setiap mata uang yang didukung platform. Dompet yang belum diaktifkan berstatus **Inactive**.
- **Empat angka saldo** di setiap kartu:
  - **Available balance** — saldo yang bisa dipakai atau ditarik.
  - **Held balance** (Escrow) — dana yang masih ditahan, belum bisa dipakai.
  - **Withdrawal in progress** (Pending payout) — dana yang sedang dalam proses penarikan. Jumlah ini sudah keluar dari saldo tersedia, tetapi belum sampai ke rekening.
  - **Total withdrawn** (Paid out) — total penarikan yang berhasil, sepanjang waktu. Tampil sebagai "—" bila dompet belum aktif atau data belum termuat.
- **PIN dompet.** Setiap penarikan dikonfirmasi dengan PIN dompet 6 digit milik Anda sendiri (satu PIN per pengguna, dipakai juga untuk dompet pribadi).

## Cara menggunakan

### Mengaktifkan dompet organisasi
1. Buka **Payment › Org's Wallet**.
2. Pada kartu mata uang yang berstatus **Inactive**, klik **Activate**.
3. Setelah berhasil, status berubah menjadi **Active**, tombol berubah menjadi **Activated**, dan tombol **Withdraw** serta **Top Up** muncul.

### Mengisi saldo dompet organisasi (Top Up)
1. Pada kartu dompet yang aktif, klik **Top Up**.
2. Di jendela **Top Up Wallet**, isi **Top Up Amount** atau pilih salah satu nominal cepat.
3. Klik **Proceed to Payment**. Anda diarahkan ke halaman checkout untuk menyelesaikan pembayaran.
4. Setelah pembayaran selesai, kembali ke halaman **Wallet** dan klik ikon refresh di samping judul bila saldo belum berubah.

### Menarik dana dari dompet organisasi
Langkah lengkap ada di panduan **Penarikan Dana dan Persetujuan**. Singkatnya: klik **Withdraw** pada kartu dompet, pilih rekening tujuan, isi nominal, pilih **Metode transfer**, masukkan **Wallet PIN**, lalu klik **Confirm Withdrawal**. Hanya Owner organisasi yang bisa menarik dana organisasi.

### Melihat riwayat mutasi dompet organisasi
1. Klik kartu dompet mata uang yang ingin dilihat. Bagian **Details** menampilkan mata uang tersebut.
2. Pilih tab **Transaction**. Tabel **Wallet activity** menampilkan **Date**, **Description**, **Reference**, dan **Amount**. Uang masuk ditandai `+` hijau, uang keluar `-` merah.
3. Gunakan filter **Type** untuk menyaring jenis mutasi: **Payment received**, **Service fee**, **Withdrawal hold**, atau **Withdrawal completed**.
4. Klik sebuah baris untuk membuka **Transaction Detail** (deskripsi, referensi invoice, ID referensi internal, waktu, dan metadata).

### Melihat riwayat penarikan dompet organisasi
1. Pilih kartu dompet, lalu tab **Withdraw Request**.
2. Di bagian atas tampil ringkasan **Sedang diproses** (jumlah dan nominal) serta **Ditarik bulan ini**.
3. Tabel **Riwayat penarikan** menampilkan tanggal, rekening tujuan, metode, status, dan nominal. Klik ikon mata (**Detail**) untuk melihat rincian dan riwayat status.

## Pertanyaan umum

**Kenapa tombol Top Up dan Withdraw tidak muncul?**
Kedua tombol hanya tampil pada dompet yang sudah aktif. Klik **Activate** terlebih dahulu.

**Apa beda Available balance dan Held balance?**
**Available balance** bisa dipakai dan ditarik. **Held balance** adalah dana yang masih ditahan (escrow) sehingga belum bisa dipakai atau ditarik.

**Kenapa saldo tersedia berkurang padahal penarikan belum sampai ke rekening?**
Saat penarikan diajukan, nominalnya langsung dipindahkan dari saldo tersedia ke **Withdrawal in progress**. Bila penarikan ditolak, gagal, atau dibatalkan, dana dikembalikan ke saldo tersedia.

**Saya bukan Owner. Bisakah saya menarik dana organisasi?**
Tidak. Hanya Owner organisasi yang bisa menarik dana organisasi. Owner dapat memberi Anda izin untuk *membayar* dengan dompet organisasi saat checkout lewat **Wallet Access**, tetapi izin itu tidak mencakup penarikan.

**Saldo belum berubah setelah top up. Apa yang harus saya lakukan?**
Pastikan pembayaran di halaman checkout sudah selesai, lalu klik ikon refresh di samping judul **Wallet**. Halaman juga memuat ulang saldo otomatis saat Anda kembali ke tab browser ini.

**Kenapa saya melihat dompet organisasi lain?**
Halaman ini selalu menampilkan dompet organisasi yang aktif di bilah atas. Ganti organisasi aktif bila perlu.

**Mutasi apa saja yang tercatat?**
Semua kredit dan debit pada saldo dompet, antara lain pembayaran yang diterima, biaya layanan, penahanan dana penarikan, dan penarikan yang selesai.

## Terkait
- Dompet Pribadi
- Akses Dompet (Wallet Access)
- Rekening Pencairan (Payout Setup)
- Penarikan Dana dan Persetujuan
