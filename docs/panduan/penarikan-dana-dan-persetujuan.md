---
title: Penarikan Dana dan Persetujuan Penarikan
audience: public
product: bagdja-console
updated: 2026-12-13
---

# Penarikan Dana dan Persetujuan Penarikan

> Di mana: **Payment › Org's Wallet › Withdraw**, **Payment › Personal Wallet › Withdraw**, tab **Withdraw Request** di kedua halaman dompet; **Payment › Withdrawal Approvals** (khusus tim platform Bagdja) · Siapa yang bisa: dompet organisasi hanya **Owner organisasi**; dompet pribadi pemiliknya sendiri; persetujuan hanya anggota organisasi sistem Bagdja dengan izin `payment.withdrawals.view-all`

## Ringkasan

Penarikan (withdrawal) memindahkan dana dari dompet Bagdja ke rekening pencairan Anda. Anda mengajukan penarikan, dana langsung ditahan dari saldo tersedia, lalu penarikan diproses secara otomatis atau manual tergantung metode transfer. Penarikan manual ditinjau dan disetujui atau ditolak oleh tim keuangan platform Bagdja, bukan oleh organisasi Anda.

## Konsep penting

- **Rekening tujuan wajib ada.** Daftarkan rekening dulu di **Payment › Payout Setup** (tab **Organization** atau **Personal**).
- **Metode transfer.** Pilihan yang muncul tergantung bank tujuan dan nominal: **Transfer manual** atau **Transfer otomatis**. Setiap pilihan menampilkan perkiraan waktu, **Biaya** (atau "gratis"), dan nominal **Diterima**. Metode yang tidak bisa dipakai untuk nominal tersebut tampil redup beserta alasannya. Bila ada nominal minimum, angkanya tampil sebagai **Min:** di atas kolom nominal.
- **Biaya dipotong dari nominal.** Nominal yang Anda isi adalah jumlah yang keluar dari dompet. Rekening menerima nominal tersebut dikurangi biaya.
- **Rekening tanpa bank dari daftar** (lama, atau dibuat dengan **Lainnya (diproses manual)**) diproses manual tanpa biaya.
- **Wallet PIN 6 digit** wajib untuk setiap penarikan. Satu PIN per pengguna, dikelola di halaman PIN Bagdja.
- **Dana ditahan saat pengajuan.** Nominal pindah dari **Available balance** ke **Withdrawal in progress**. Bila ditolak, gagal, atau dibatalkan, dana kembali ke saldo tersedia.

### Status penarikan

| Status | Label di Console | Arti |
|---|---|---|
| PENDING (manual) | **Menunggu verifikasi** | Menunggu ditinjau tim keuangan Bagdja. Masih bisa dibatalkan. |
| PENDING (otomatis) / PROCESSING | **Sedang diproses** | Transfer sedang berjalan. |
| PAID | **Berhasil** | Dana sudah ditransfer. |
| REJECTED | **Ditolak** | Ditolak tim Bagdja; alasan ditampilkan dan dana dikembalikan ke saldo. |
| FAILED | **Gagal** | Transfer gagal. |
| CANCELLED | **Dibatalkan** | Penarikan dibatalkan; dana kembali ke saldo. |

Status **Berhasil**, **Ditolak**, **Gagal**, dan **Dibatalkan** bersifat final dan tidak berubah lagi.

## Cara menggunakan

### Mengajukan penarikan dari dompet organisasi
1. Buka **Payment › Org's Wallet**. Pastikan organisasi aktif sudah benar.
2. Klik **Withdraw** pada kartu dompet yang aktif. Jendela **Withdraw Funds** terbuka.
3. Pilih rekening pada **Destination Payout Account**. Klik **Manage accounts** bila perlu menambah rekening.
4. Isi **Withdrawal Amount**, atau klik **25%**, **50%**, **75%**, atau **Max (100%)** dari saldo tersedia. Nominal tidak boleh melebihi **Available Balance**.
5. Pilih **Metode transfer** dan periksa **Biaya** serta nominal **Diterima**.
6. Isi **Notes / Reference (Optional)** bila perlu.
7. Masukkan **Wallet PIN**. Bila belum punya PIN, klik **Set up PIN**; bila lupa, klik **Forgot PIN?**.
8. Klik **Confirm Withdrawal**. Muncul pesan **Withdrawal Request Submitted!**; klik **Done**.

### Mengajukan penarikan dari dompet pribadi
1. Buka **Payment › Personal Wallet** dan klik **Withdraw** pada kartu dompet.
2. Console membuka halaman penarikan Bagdja. Pilih rekening, isi nominal, dan konfirmasi dengan PIN di sana.
3. Setelah selesai, Anda dikembalikan ke tab **Withdraw Request** di **Personal Balance**.

### Memantau dan membatalkan penarikan
1. Di halaman dompet, pilih kartu mata uang lalu tab **Withdraw Request**.
2. Lihat ringkasan **Sedang diproses** dan **Ditarik bulan ini**, lalu tabel **Riwayat penarikan**. Gunakan filter **Status** bila perlu.
3. Klik ikon mata untuk membuka **Detail Penarikan**: nominal **Ditarik**, **Biaya**, **Diterima**, rekening tujuan, alasan penolakan, nomor referensi, tautan **Bukti transfer** (bila ada), dan **Riwayat** status.
4. Untuk membatalkan, klik **Batalkan** lalu **Batalkan penarikan**. Tombol ini hanya muncul untuk penarikan berstatus **Menunggu verifikasi**. Pada dompet organisasi, yang bisa membatalkan adalah pengaju penarikan atau Owner organisasi.

### Menyetujui atau menolak penarikan (tim platform Bagdja)
Menu **Withdrawal Approvals** hanya untuk anggota organisasi sistem Bagdja dengan izin terkait. Pengguna lain melihat pesan bahwa halaman ini khusus organisasi sistem.
1. Buka **Payment › Withdrawal Approvals**. Saring dengan **Currency**, **Status**, **Engine**, **Organization**, **From**, dan **To**.
2. Tombol setujui dan tolak hanya muncul pada penarikan **manual** berstatus **Pending**, dan hanya bagi pemegang izin `payment.withdrawals.approve` atau `payment.withdrawals.reject`.
3. Untuk menyetujui: transfer **Transfer amount** (nominal diterima) ke rekening tujuan, lalu klik ikon centang (**Approve manual transfer**) untuk membuka **Approve Withdrawal**. Isi **Bank Reference No / Transfer ID (Optional)**, unggah **Proof Attachment (Optional)** (JPG, PNG, WEBP, atau PDF, maks. 5 MB), isi **Admin Notes (Optional)**, lalu klik **Confirm Approval**. Biaya menjadi pendapatan platform.
4. Untuk menolak: klik ikon silang (**Reject and release funds**) untuk membuka **Reject Withdrawal**, isi **Rejection Reason** (wajib), lalu klik **Reject & Refund**. Dana langsung dikembalikan ke saldo tersedia pemohon.

## Pertanyaan umum

**Siapa yang menyetujui penarikan organisasi saya?**
Tim keuangan platform Bagdja, bukan anggota organisasi Anda. Penarikan otomatis diproses tanpa persetujuan manual.

**Kenapa tombol Confirm Withdrawal tidak aktif?**
Periksa bahwa rekening sudah dipilih, nominal lebih dari nol dan tidak melebihi saldo tersedia, metode transfer yang dipilih bisa dipakai untuk nominal tersebut, dan PIN 6 digit sudah diisi.

**Saya anggota (bukan Owner). Bisakah saya menarik dana organisasi?**
Tidak. Hanya Owner organisasi yang bisa menarik dana organisasi.

**Muncul pesan penarikan ditahan setelah reset PIN.**
Setelah PIN direset, pembayaran dan penarikan ditahan sementara. Formulir penarikan menampilkan sampai kapan penahanan berlaku.

**PIN saya terkunci.**
PIN terkunci setelah terlalu banyak percobaan salah. Coba lagi nanti atau reset PIN lewat **Forgot PIN?**.

**Kenapa penarikan saya ditolak?**
Alasan penolakan tampil di kolom status dan di **Detail Penarikan**. Dana sudah dikembalikan ke saldo tersedia; perbaiki data rekening bila perlu lalu ajukan lagi.

**Muncul pesan "Belum ada metode transfer untuk bank tujuan ini".**
Belum tersedia metode transfer untuk bank tersebut. Pilih rekening lain atau hubungi admin Bagdja.

**Bisakah penarikan yang sudah dibatalkan diaktifkan lagi?**
Tidak. Ajukan penarikan baru.

## Terkait
- Rekening Pencairan (Payout Setup)
- Dompet Organisasi
- Dompet Pribadi
