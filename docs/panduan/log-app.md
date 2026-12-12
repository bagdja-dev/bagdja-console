---
title: Melihat Log Aplikasi (App Logs)
audience: public
product: bagdja-console
updated: 2026-12-13
---

# Melihat Log Aplikasi (App Logs)

> Di mana: **Applications › Owned Apps** › pilih App › tab **Logs** · Siapa yang bisa: anggota organisasi pemilik App dengan izin `logs.app-logs.view` (Owner selalu bisa)

## Ringkasan

Tab Logs menampilkan log layanan dan infrastruktur yang terkait dengan satu App, dalam tabel **Application Logs**. Gunakan tab ini untuk menelusuri error, memeriksa alur proses (mis. login atau pembayaran), dan melihat data terstruktur yang menyertai setiap catatan log. Anda bisa mencari teks, menyaring berdasarkan level, tag, dan layanan, lalu membuka detail satu log beserta JSON-nya. Log di sini hanya untuk App yang sedang dibuka; log event dan log email punya tempat sendiri (lihat bagian Terkait).

## Konsep penting

- **Level**: tingkat kepentingan log. **Info** (informasi biasa), **Warning**/**Warn** (perlu perhatian), **Error** (kegagalan), dan **Debug** (detail teknis untuk pengembang).
- **Service**: nama layanan yang menulis log, mis. layanan auth atau payment.
- **Tag**: label pendek pada log (tampil dengan awalan `#`, mis. `#auth`) untuk mengelompokkan log sejenis.
- **Structured Data**: data JSON tambahan yang dilampirkan pada log, mis. ID transaksi atau parameter request.

## Cara menggunakan

### Membuka log App
1. Buka **Applications › Owned Apps**, lalu klik App Anda.
2. Pilih tab **Logs**. Tabel **Application Logs** menampilkan kolom **Timestamp**, **Level**, **Service**, dan **Message** (tag tampil di bawah pesan).
3. Tekan ikon segarkan (**Refresh Data**) untuk memuat log terbaru.

### Mencari dan menyaring log
1. Ketik kata kunci di kolom **Search...** untuk mencari teks log.
2. Tekan ikon filter di ujung kolom pencarian untuk membuka **Advanced Filters**:
   - **Log Level**: Info, Warning, Error, atau Debug.
   - **Tags**: satu atau beberapa tag dipisah koma, mis. `auth, login`. Bila Anda mengisi beberapa tag, hanya log yang memiliki **semua** tag tersebut yang ditampilkan.
   - **Service**: nama layanan.
3. Tekan **Apply Filters**. Filter aktif tampil di baris **Active Filters**; hapus satu per satu dengan tanda silang, atau tekan **Reset All** di panel filter.

### Melihat detail log
1. Klik baris log, atau ikon **View Details** di ujung baris.
2. Jendela **Log Details** menampilkan **Timestamp** lengkap dengan zona waktu, **Level**, **Service**, **App ID**, **Message** utuh, dan **Tags**.
3. Bagian **Structured Data** menampilkan JSON yang menyertai log. Tekan **Copy JSON** untuk menyalinnya, mis. untuk dilampirkan di laporan bug.
4. Tekan **Close** untuk menutup.

### Mengatur tampilan tabel
1. Tekan ikon pengaturan (**Grid Settings**) di atas tabel.
2. Atur **Show/Hide Columns**, **Rows per page** (10, 20, 50, atau 100), dan **Scrollable Table**.
3. Tekan **Apply Settings**.

## Pertanyaan umum

**Kenapa tabel log kosong ("No logs found")?**
Belum ada log yang tercatat untuk App ini, atau filter dan pencarian terlalu sempit. Tekan **Reset All** lalu coba lagi. Pastikan juga organisasi aktif di bilah atas adalah pemilik App.

**Filter tag saya tidak menemukan apa-apa padahal log-nya ada.**
Dengan beberapa tag, log harus memiliki semua tag yang Anda isi. Coba satu tag saja. Tulis tag tanpa tanda `#`.

**Apa beda Warning dan Warn?**
Sama. Di filter tertulis **Warning**, di tabel tampil sebagai **Warn**.

**Bisakah saya mengunduh atau mengekspor log?**
Console belum menyediakan ekspor. Gunakan **Copy JSON** di detail log untuk menyalin data satu log.

**Saya tidak bisa melihat log padahal tab Logs muncul.**
Tab terlihat oleh semua anggota, tetapi datanya butuh izin `logs.app-logs.view` di organisasi pemilik App. Minta Owner menambahkan izin ini ke role Anda.

**Di mana log pengiriman event dan email?**
Riwayat event ada di tab **Event › Log**, riwayat email di tab **Messaging › Email › Logs**. Tab Logs ini berisi log layanan umum.

## Terkait
- `event-contract.md`
- `messaging-app.md`
