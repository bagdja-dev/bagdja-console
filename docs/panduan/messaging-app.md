---
title: Messaging App (Email Transaksional)
audience: public
product: bagdja-console
updated: 2026-12-13
---

# Messaging App (Email Transaksional)

> Di mana: **Applications › Owned Apps** › pilih App › tab **Messaging** › kartu **Email** (sub-tab **Setup**, **Templates**, **Logs**) · Siapa yang bisa: anggota organisasi pemilik App dengan izin `messaging.templates.manage` (Owner selalu bisa)

## Ringkasan

Tab Messaging mengatur cara App Anda mengirim pesan transaksional, misalnya email selamat datang, notifikasi pesanan, atau kode verifikasi. Saat ini channel yang bisa dipakai hanya **Email**; kartu **WhatsApp** dan **SMS** masih berlabel **Coming Soon**. Untuk email Anda bisa memakai infrastruktur Bagdja (pengirim `noreply@bagdja.com`) tanpa pengaturan, atau memasang provider sendiri (SMTP, SendGrid, Mailgun). Anda juga menyusun template email dengan editor visual, lalu memantau riwayat pengiriman dan mengirim ulang email yang gagal.

## Konsep penting

- **Channel**: jalur pengiriman pesan. Yang aktif sekarang: Email.
- **Provider**: layanan yang benar-benar mengirim email. Pilihannya **System Default (noreply@bagdja.com)**, **Custom SMTP**, **SendGrid API**, dan **Mailgun API**. Bila belum pernah diatur, App memakai System Default.
- **Template**: isi email yang bisa dipakai ulang, diidentifikasi dengan **Template Name** (mis. `welcome-user`). Nama inilah yang dipakai App untuk memicu pengiriman lewat API.
- **Handlebars**: sintaks variabel `{{nama_variabel}}` di subjek dan isi template. Nilainya diisi App saat mengirim, mis. `Welcome to Bagdja, {{name}}!`.
- **Delivery Logs**: riwayat setiap email yang dikirim App beserta status (`sent`, `delivered`, `failed`, `pending`).

## Cara menggunakan

### Membuka pengaturan email App
1. Buka detail App, lalu tab **Messaging**.
2. Tekan kartu **Email** (**Configure**). Sub-tab **Setup** terbuka.
3. Untuk kembali ke pilihan channel, tekan **Back to Channels**.

### Memakai provider email sendiri
1. Di sub-tab **Setup**, bagian **Provider Configuration** menunjukkan provider saat ini (lencana **System Default** atau nama provider kustom).
2. Tekan **Configure Custom SMTP**. Jendela **Configure Email Provider** terbuka.
3. Pilih **Provider Type**:
   - **Custom SMTP**: isi **SMTP Host**, **Port** (bawaan 587), centang **Use SSL/TLS** bila server memakainya (umumnya port 465), **Username**, **Password**, dan **From Address**.
   - **SendGrid API** atau **Mailgun API**: isi **API Key** dan **From Address**.
   - **System Default (noreply@bagdja.com)**: tanpa isian. Pilih ini untuk kembali ke infrastruktur Bagdja.
4. Untuk SMTP, tekan **Test Connection** sebelum menyimpan. Email uji dikirim ke alamat **From Address**, dan hasilnya tampil di atas formulir.
5. Tekan **Save Configuration**.

Password dan API Key tidak pernah ditampilkan lagi setelah disimpan. Saat mengedit, kolomnya kosong dengan petunjuk "Tersimpan — kosongkan untuk mempertahankan". Biarkan kosong bila tidak ingin menggantinya.

### Membuat template email
1. Buka sub-tab **Templates** (daftar **Email Templates**), lalu tekan tombol **+**.
2. Isi **Template Name**, mis. `welcome-user`. Nama ini tidak bisa diubah setelah template dibuat.
3. Isi **Email Subject**. Variabel `{{variable}}` didukung, mis. `Pesanan {{orderId}} diterima`.
4. Susun isi di **Content (Email Builder)**: seret blok dari panel builder ke kanvas, lalu ubah teks dan gaya. Hasilnya diekspor menjadi HTML yang aman untuk email (gaya inline).
5. Untuk menulis atau menempel HTML langsung, tekan **Edit HTML Source**, ubah kodenya, lalu tekan **Apply HTML**.
6. Tekan **Create Template**.

Ukuran jendela template bisa diperbesar dengan menyeret sudut kanan bawah.

### Mengubah atau menghapus template
1. Di **Templates**, cari template lewat pencarian atau filter (**Template Name**, **Subject**).
2. Tekan ikon pensil (**Edit Template**), ubah subjek atau isi, lalu tekan **Update Template**.
3. Tekan ikon tempat sampah (**Delete Template**) dan konfirmasi untuk menghapus. Pastikan App tidak lagi memakai nama template tersebut.

### Memantau dan mengirim ulang email
1. Buka sub-tab **Logs** (**Email Delivery Logs**). Kolom: **Status**, **Recipient**, **Template**, **Subject**, **Time**.
2. Saring dengan **Recipient**, **Template**, atau **Status** (Sent, Delivered, Failed, Pending).
3. Klik baris untuk membuka **Message Detail**: penerima, status, nama template, **Provider**, subjek, waktu, **Error Message** (bila gagal), dan pratinjau **Message Content (HTML)**.
4. Tekan **Resend** di baris tabel atau **Resend Email** di detail untuk mengirim ulang.

## Pertanyaan umum

**Apakah saya wajib mengatur provider email?**
Tidak. Tanpa pengaturan, App memakai layanan Bagdja dengan pengirim `noreply@bagdja.com`. Pasang provider sendiri bila ingin alamat pengirim dengan domain Anda dan batas pengiriman yang lebih tinggi.

**Test Connection gagal. Apa yang dicek?**
Isi **From Address** lebih dulu, karena email uji dikirim ke alamat itu. Lalu periksa host, port, pilihan **Use SSL/TLS** (umumnya aktif untuk port 465, nonaktif untuk 587), username, dan password. Tombol Test Connection hanya tersedia untuk Custom SMTP.

**Kenapa muncul "Template name is required" atau "Content is required"?**
Template wajib punya nama dan isi. Untuk email, subjek juga wajib diisi.

**Bisakah saya mengganti nama template?**
Tidak. **Template Name** terkunci setelah dibuat karena dipakai App untuk memicu email. Buat template baru dengan nama lain, perbarui App, lalu hapus template lama.

**Kenapa tombol Resend Email di detail pesan tidak bisa ditekan?**
Pesan yang berisi kode sekali pakai (mis. OTP) tidak bisa dikirim ulang. Minta kode baru dari layanan asalnya.

**Kapan WhatsApp dan SMS tersedia?**
Keduanya masih berlabel **Coming Soon** dan belum bisa dipilih.

**Apa beda tab Messaging dengan menu Email Service?**
Pengiriman email App diatur di tab Messaging ini. Menu **Email Service** di sidebar belum berfungsi. Lihat `email-service.md`.

## Terkait
- `email-service.md`
- `event-contract.md`
- `log-app.md`
