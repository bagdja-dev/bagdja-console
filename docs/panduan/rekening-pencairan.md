---
title: Rekening Pencairan (Payout Setup)
audience: public
product: bagdja-console
updated: 2026-12-13
---

# Rekening Pencairan (Payout Setup)

> Di mana: **Payment › Payout Setup** · Siapa yang bisa: tab **Organization** untuk organisasi aktif (penarikan dana organisasi hanya oleh Owner); tab **Personal** untuk akun Anda sendiri

## Ringkasan

Payout Setup adalah tempat Anda mendaftarkan rekening tujuan pencairan dana, misalnya rekening bank atau e-wallet. Rekening ini dipilih saat Anda menarik dana dari dompet. Rekening untuk **Organization** dan **Personal** disimpan terpisah: rekening organisasi hanya bisa dipakai untuk dompet organisasi aktif, dan rekening personal hanya untuk dompet pribadi Anda.

Setiap rekening baru, atau rekening yang tujuan dananya diubah, wajib dikonfirmasi dengan kode verifikasi yang dikirim ke email Anda.

## Konsep penting

- **Tab Organization / Personal.** Pilih tab sesuai dompet yang akan memakai rekening tersebut.
- **Kolom wajib:** **Currency**, **Payout method**, **Account holder name**, dan **Account identifier**.
- **Currency** yang tersedia: IDR, USD, MYR.
- **Payout method:** `BANK_TRANSFER`, `CRYPTO`, atau `VIRTUAL_ACCOUNT`.
- **Bank / e-wallet.** Daftar bank dan e-wallet mengikuti mata uang yang dipilih. Pilihan ini menentukan metode transfer yang tersedia saat penarikan.
- **Lainnya (diproses manual).** Bila bank Anda tidak ada di daftar, pilih opsi ini lalu isi **Bank name**. Penarikan ke rekening seperti ini diproses manual.
- **Kode verifikasi email.** Kode 6 digit hanya berlaku untuk detail rekening yang persis sama saat kode dikirim. Bila Anda mengubah detail rekening setelah kode dikirim, kirim kode baru.
- **Verified / Unverified** di tabel menunjukkan status verifikasi rekening yang tercatat di sistem.

## Cara menggunakan

### Menambah rekening pencairan
1. Buka **Payment › Payout Setup**.
2. Pilih tab **Organization** (untuk dompet organisasi aktif) atau **Personal** (untuk dompet pribadi).
3. Klik **Add**. Jendela **Create payout account** terbuka.
4. Pilih **Currency** dan **Payout method**.
5. Isi **Account holder name** dan **Account identifier** (nomor rekening, nomor e-wallet, atau alamat crypto).
6. Pilih **Bank / e-wallet**. Bila tidak ada di daftar, pilih **Lainnya (diproses manual)** dan isi **Bank name**.
7. Isi kolom opsional bila perlu: **Provider name**, **SWIFT code**, **IBAN**, **Bank address**, **Network** (misalnya untuk crypto).
8. Di bagian **Email verification**, klik **Send verification code**.
9. Masukkan kode 6 digit dari email pada kolom **Code sent to …**.
10. Klik **Save**.

### Mengubah rekening pencairan
1. Pada tabel, klik **Edit** di baris rekening.
2. Ubah data yang diperlukan.
3. Bila Anda mengubah tujuan dana (mata uang, metode, bank/e-wallet, nama bank, nomor/identifier, atau nama pemilik), bagian **Email verification** muncul. Kirim dan masukkan kode verifikasi.
4. Klik **Save**.

Perubahan yang hanya menyentuh kolom tambahan (**Provider name**, **SWIFT code**, **IBAN**, **Bank address**, **Network**) tidak meminta kode verifikasi.

### Mengirim ulang kode verifikasi rekening
1. Bila kode tidak diterima atau kedaluwarsa, tunggu hitung mundur **Resend in …s** selesai.
2. Klik **Resend code**, lalu masukkan kode yang baru.

## Pertanyaan umum

**Kenapa saya diminta kode verifikasi?**
Untuk keamanan, setiap rekening baru atau perubahan tujuan dana harus dikonfirmasi dengan kode yang dikirim ke email akun Anda.

**Muncul pesan bahwa detail rekening berubah setelah kode dikirim.**
Kode hanya berlaku untuk detail yang sama persis. Kirim kode baru setelah detail rekening final.

**Kode saya ditolak. Apa penyebabnya?**
Kode bisa salah, kedaluwarsa, sudah pernah dipakai, atau terlalu banyak percobaan. Pesan kesalahan akan menjelaskan penyebabnya; minta kode baru dengan **Resend code**.

**Bank saya tidak ada di daftar.**
Pilih **Lainnya (diproses manual)** dan isi **Bank name**. Penarikan ke rekening ini diproses manual oleh tim Bagdja.

**Rekening yang saya tambahkan tidak muncul saat menarik dana.**
Pastikan rekening dibuat di tab yang sesuai: **Organization** untuk dompet organisasi, **Personal** untuk dompet pribadi. Pastikan juga organisasi aktif di bilah atas sudah benar.

**Bisakah saya menghapus rekening?**
Halaman ini tidak menyediakan tombol hapus. Anda dapat mengubah rekening dengan **Edit**.

**Saat menarik dana muncul pesan "Rekening ini belum terhubung ke daftar bank".**
Rekening tersebut dibuat tanpa memilih bank dari daftar. Penarikannya diproses manual tanpa biaya. Perbarui rekening dengan memilih **Bank / e-wallet** untuk melihat pilihan metode transfer lain.

## Terkait
- Penarikan Dana dan Persetujuan
- Dompet Organisasi
- Dompet Pribadi
