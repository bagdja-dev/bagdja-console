---
title: Dompet Pribadi
audience: public
product: bagdja-console
updated: 2026-12-13
---

# Dompet Pribadi

> Di mana: **Payment › Personal Wallet** (halaman **Personal Balance**) · Siapa yang bisa: setiap pengguna yang login, untuk dompetnya sendiri

## Ringkasan

Dompet pribadi adalah dompet milik akun Anda sendiri, terpisah dari dompet organisasi mana pun. Isinya tidak berubah saat Anda berganti organisasi aktif. Di halaman ini Anda bisa mengaktifkan dompet per mata uang, mengisi saldo (**Top Up**), menarik dana lewat halaman penarikan Bagdja, mengatur **Wallet PIN**, dan melihat riwayat mutasi serta penarikan.

## Konsep penting

- **Satu dompet per mata uang.** Setiap mata uang yang didukung platform tampil sebagai kartu **Personal Wallet** dengan status **Active** atau **Inactive**.
- **Empat angka saldo** di setiap kartu:
  - **Available balance** — saldo yang bisa dipakai atau ditarik.
  - **Held balance** (Escrow) — dana yang masih ditahan.
  - **Withdrawal in progress** (Pending payout) — dana yang sedang ditarik; sudah keluar dari saldo tersedia tetapi belum sampai ke rekening.
  - **Total withdrawn** (Paid out) — total penarikan yang berhasil sepanjang waktu.
- **Wallet PIN.** PIN 6 digit milik Anda. Satu PIN berlaku untuk semua transaksi dompet Anda, termasuk penarikan dari dompet organisasi bila Anda Owner, dan pembayaran dengan dompet organisasi bila Anda diberi akses.
- **Penarikan lewat halaman Bagdja.** Penarikan dari dompet pribadi tidak dilakukan di dalam Console, tetapi di halaman penarikan Bagdja yang terpisah. Setelah selesai Anda dikembalikan ke halaman ini.

## Cara menggunakan

### Mengaktifkan dompet pribadi
1. Buka **Payment › Personal Wallet**.
2. Pada kartu mata uang berstatus **Inactive**, klik **Activate**.
3. Setelah aktif, tombol **Withdraw** dan **Top Up** muncul di kartu tersebut.

### Mengisi saldo dompet pribadi (Top Up)
1. Klik **Top Up** pada kartu dompet yang aktif.
2. Isi **Top Up Amount** atau pilih nominal cepat.
3. Klik **Proceed to Payment**, lalu selesaikan pembayaran di halaman checkout.
4. Kembali ke **Personal Balance** dan klik ikon refresh bila saldo belum berubah.

### Membuat atau mengubah PIN dompet pribadi
1. Di halaman **Personal Balance**, klik **Wallet PIN** di bawah judul.
2. Anda diarahkan ke halaman PIN Bagdja. Ikuti petunjuk di sana untuk membuat, mengubah, atau mereset PIN.
3. Setelah selesai, Anda dikembalikan ke Console.

### Menarik dana dari dompet pribadi
1. Pastikan Anda sudah punya rekening di **Payment › Payout Setup**, tab **Personal**. Lihat panduan **Rekening Pencairan**.
2. Klik **Withdraw** pada kartu dompet. Console menampilkan "Opening the withdrawal page…" lalu membuka halaman penarikan Bagdja.
3. Di halaman tersebut pilih rekening, isi nominal, dan konfirmasi dengan PIN Anda.
4. Setelah selesai, Anda kembali ke **Personal Balance** dengan tab **Withdraw Request** terbuka untuk mata uang tersebut.

### Melihat riwayat mutasi dan penarikan dompet pribadi
1. Klik kartu mata uang yang ingin dilihat.
2. Tab **Transaction** menampilkan **Wallet activity** (tanggal, deskripsi, referensi, nominal). Filter **Type**: **Payment received**, **Service fee**, **Withdrawal hold**, **Withdrawal completed**. Klik baris untuk **Transaction Detail**.
3. Tab **Withdraw Request** menampilkan ringkasan **Sedang diproses** dan **Ditarik bulan ini**, serta tabel **Riwayat penarikan**.

## Pertanyaan umum

**Apa beda dompet pribadi dan dompet organisasi?**
Dompet pribadi milik akun Anda dan selalu sama di organisasi mana pun. Dompet organisasi milik organisasi yang aktif dan hanya bisa ditarik oleh Owner organisasi.

**Kenapa tombol Withdraw membuka halaman lain?**
Penarikan dompet pribadi diproses di halaman penarikan Bagdja yang terpisah. Pemilihan rekening, nominal, dan PIN dilakukan di sana.

**Muncul pesan error saat klik Withdraw. Apa sebabnya?**
Console gagal membuka sesi penarikan. Pesan kesalahannya tampil di bawah judul halaman. Coba lagi beberapa saat; bila tetap gagal, hubungi dukungan Bagdja dengan menyertakan pesan tersebut.

**Bisakah saya membatalkan penarikan pribadi?**
Bisa, selama penarikan masih berstatus **Menunggu verifikasi** (transfer manual yang belum diproses). Klik **Batalkan** di tab **Withdraw Request**. Dana yang ditahan kembali ke saldo tersedia. Penarikan otomatis atau yang sudah diproses tidak bisa dibatalkan.

**Saya lupa PIN dompet. Bagaimana?**
Klik **Wallet PIN** dan gunakan opsi reset di halaman PIN Bagdja. Setelah PIN direset, pembayaran dan penarikan ditahan sementara; waktu berakhirnya penahanan ditampilkan di formulir penarikan.

**Apakah PIN dompet pribadi berbeda dengan PIN untuk dompet organisasi?**
Tidak. Setiap pengguna hanya punya satu PIN dompet untuk semua transaksinya.

## Terkait
- Dompet Organisasi
- Rekening Pencairan (Payout Setup)
- Penarikan Dana dan Persetujuan
