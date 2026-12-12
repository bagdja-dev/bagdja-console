---
title: Menu Email Service
audience: public
product: bagdja-console
updated: 2026-12-13
---

# Menu Email Service

> Di mana: sidebar **Email Service** › **Create New** dan **My Service** · Siapa yang bisa: semua pengguna yang login (menu tidak dibatasi izin)

## Ringkasan

Menu **Email Service** di sidebar disiapkan untuk mengelola konfigurasi layanan email tingkat organisasi. **Saat ini menu ini belum berfungsi.** Formulir **Create New Email Service** bisa diisi, tetapi tidak menyimpan apa pun, dan halaman **My Email Services** selalu kosong. Untuk mengirim email dari App Anda (provider SMTP/SendGrid/Mailgun, template, dan riwayat pengiriman), gunakan tab **Messaging** di detail App.

## Konsep penting

- **Email Service (menu sidebar)**: halaman yang belum aktif. Tidak ada pengaturan pengirim, domain, atau kredensial di sini.
- **Messaging (tab di detail App)**: tempat pengaturan email yang benar-benar berjalan, per App. Lihat `messaging-app.md`.

## Cara menggunakan

### Mengatur pengiriman email untuk App (cara yang berlaku sekarang)
1. Buka **Applications › Owned Apps**, lalu klik App Anda.
2. Pilih tab **Messaging**, lalu kartu **Email**.
3. Di **Setup**, biarkan **System Default** (pengirim `noreply@bagdja.com`) atau tekan **Configure Custom SMTP** untuk memasang provider sendiri.
4. Buat template di **Templates** dan pantau pengiriman di **Logs**.

Langkah lengkapnya ada di `messaging-app.md`.

### Apa yang terjadi bila memakai menu Email Service
1. **Email Service › Create New** membuka formulir **Create New Email Service** dengan isian **Service Name** (wajib) dan **Description**.
2. Menekan **Create Service** hanya membawa Anda ke **My Service**. Data tidak tersimpan.
3. **Email Service › My Service** menampilkan "No email services configured yet".

## Pertanyaan umum

**Saya sudah menekan Create Service, kenapa layanan saya tidak muncul di My Service?**
Fitur ini belum diaktifkan, sehingga data formulir tidak disimpan. Gunakan tab **Messaging** di detail App.

**Di mana saya mengatur alamat pengirim (From) dan domain email?**
Di tab **Messaging › Email › Setup** pada detail App, lewat **Configure Custom SMTP**. Isi **From Address** dengan alamat di domain Anda, mis. `noreply@domainanda.com`. Verifikasi domain (SPF/DKIM) dilakukan di sisi provider email Anda; console tidak menyediakan pengaturan DNS.

**Apakah pengaturan email berlaku untuk semua App di organisasi?**
Tidak. Pengaturan di tab Messaging berlaku per App. Atur di setiap App yang perlu mengirim email.

**Bisakah saya mengirim email tanpa mengatur apa pun?**
Bisa. Tanpa pengaturan, App memakai infrastruktur Bagdja dengan pengirim `noreply@bagdja.com`.

## Terkait
- `messaging-app.md`
