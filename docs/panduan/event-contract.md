---
title: Event Contract dan Langganan Event App
audience: public
product: bagdja-console
updated: 2026-12-13
---

# Event Contract dan Langganan Event App

> Di mana: **Applications › Owned Apps** › pilih App › tab **Event** (sub-tab **Broadcast**, **Subscribe**, **Subscriber Request**, **Log**) · Siapa yang bisa: anggota organisasi pemilik App dengan izin `event.contracts.manage` (Owner selalu bisa)

## Ringkasan

Fitur Event memungkinkan App saling bertukar kejadian (event), misalnya `user.created` atau `payment.paid`, lewat hub event Bagdja. App yang mengirim event wajib mendaftarkan **event contract** lebih dulu: nama event dan JSON Schema yang menjadi aturan bentuk payload. App lain bisa berlangganan (subscribe) event tersebut dan menerimanya lewat webhook atau WebSocket. Di tab ini Anda mengelola kontrak milik App Anda, langganan App Anda ke event App lain, permintaan langganan dari App lain, dan riwayat pengiriman untuk debugging.

## Konsep penting

- **Event contract**: pendaftaran satu jenis event yang dikirim App Anda. Isinya **Event Name**, **JSON Schema** payload, status **Public/Private**, dan status **Active/Inactive**.
- **JSON Schema**: format standar untuk mendeskripsikan struktur JSON (tipe field, field wajib, format). Setiap event yang dikirim App divalidasi terhadap schema ini; payload yang tidak cocok ditolak dan tercatat sebagai gagal di **Log**.
- **Public**: App lain yang berlangganan langsung berstatus aktif (approved) tanpa persetujuan Anda.
- **Private**: langganan App lain berstatus **pending** sampai Anda menyetujuinya di **Subscriber Request**. Event Private tetap terlihat di katalog event yang bisa dilanggani; yang berbeda hanya alur persetujuannya.
- **Active/Inactive**: kontrak nonaktif tidak muncul di katalog langganan, dan event dengan nama itu ditolak saat dikirim.
- **Label langganan**: nama pembeda bila satu App berlangganan event yang sama ke beberapa endpoint (mis. `dev` dan `prod`). Bawaannya `default`.
- **Webhook URL**: alamat yang dikirimi event lewat HTTP POST. Bila dikosongkan, event hanya bisa diterima lewat WebSocket.
- **Broadcast vs Delivery** (di Log): *Broadcast* adalah event yang dikirim App Anda ke hub; *Delivery* adalah pengiriman event ke webhook pelanggan.

## Cara menggunakan

### Mendaftarkan event contract baru
1. Buka tab **Event** › sub-tab **Broadcast** (daftar **Your Event Contracts**).
2. Tekan tombol **+** di kanan atas tabel. Jendela **Register New Event** terbuka.
3. Isi **Event Name**, mis. `user.created`.
4. Centang **Public** bila App lain boleh langsung berlangganan tanpa persetujuan. Biarkan kosong untuk Private.
5. Biarkan **Active** tercentang agar kontrak langsung bisa dipakai.
6. Tulis schema di **JSON Schema (Payload Validation)**. Sudah ada contoh awal (objek dengan `id` wajib dan `timestamp`). Tekan **Format JSON** untuk merapikan.
7. Tekan **Register Event**.

Contoh schema sederhana:
```json
{
  "type": "object",
  "properties": {
    "id": { "type": "string" },
    "email": { "type": "string" },
    "timestamp": { "type": "string", "format": "date-time" }
  },
  "required": ["id"]
}
```

### Mengubah atau menghapus event contract
1. Di sub-tab **Broadcast**, cari kontrak. Gunakan kolom pencarian atau ikon filter (**Advanced Filters**: Event Name, Status, Privacy).
2. Tekan ikon pensil (**Edit Contract**) untuk membuka **Update Event Contract**. Ubah nama, Public, Active, atau schema, lalu tekan **Update Event**.
3. Tekan ikon tempat sampah (**Delete Contract**) untuk menghapus. Konfirmasi muncul; penghapusan tidak bisa dibatalkan.

### Berlangganan event App lain
1. Buka sub-tab **Subscribe** (daftar **Your Subscriptions**), lalu tekan tombol **+**.
2. Di jendela **Subscribe to Events**, daftar **Available Events** menampilkan semua kontrak aktif. Saring dengan **Event Name** atau **Service Slug** (App ID penerbit).
3. Tekan **View Contract** untuk melihat schema payload; ikon salin menyalin schema.
4. Klik baris event yang dipilih.
5. Isi **Subscription Label** (wajib, bawaan `default`) dan **Webhook URL (Optional)**, mis. `https://api.domainanda.com/webhooks/events`.
6. Tekan **Confirm Subscription**.

Status langganan: **Active** (sudah disetujui), **pending** (menunggu persetujuan pemilik event Private), atau **rejected**. Kolom **Webhook/Label** menampilkan **WebSocket Only** bila tanpa webhook.

### Mengubah atau menghentikan langganan
1. Di sub-tab **Subscribe**, tekan **Edit** pada baris langganan.
2. Ubah **Subscription Label** atau **Webhook URL**, lalu tekan **Confirm Subscription**. Tombol **View Contract** tersedia untuk melihat schema.
3. Untuk berhenti, tekan **Unsubscribe** lalu konfirmasi.

### Menyetujui permintaan langganan dari App lain
1. Buka sub-tab **Subscriber Request** (daftar **Subscription Requests**). Kolom **Subscriber App** menampilkan App ID dan org pemohon.
2. Untuk permintaan **pending**: tekan **Approve** atau **Reject**.
3. Untuk langganan **approved**: **Suspend** mengembalikannya ke pending (pengiriman berhenti sampai disetujui lagi), **Reject** memblokirnya.
4. Untuk langganan **rejected**: **Reset to Pending** membuka kembali peninjauan.
5. Saring dengan **Event Name**, **Subscriber App**, atau **Status**.

### Memeriksa riwayat event dan mengirim ulang
1. Buka sub-tab **Log** (**Event Logs**). Kolom: **Type** (Broadcast/Delivery), **Event Name**, **Status** (Success atau gagal), **Target/Response** (URL webhook, waktu respons, ringkasan error), dan **Time**.
2. Saring dengan **Event Name**, **Status** (Success/Failed), **Log Type**, atau **App Slug**.
3. Klik baris untuk membuka **Log Detail**: Event Name, Status, Timestamp, Response Time, **Target Webhook URL**, **Error Details**, dan **Payload (JSON)** (bisa disalin).
4. Untuk log Delivery, bagian **CURL Debugger (Simulate Request)** berisi perintah cURL siap salin untuk menguji endpoint webhook Anda secara manual. Perintah ini memuat header `X-Bagdja-Event` dan `X-Bagdja-Delivery`.
5. Untuk baris Delivery, tekan **Resend** agar event dimasukkan lagi ke antrean pengiriman.

## Pertanyaan umum

**Kenapa muncul "Please fix JSON errors in schema" atau "Event name is required"?**
Schema harus JSON yang valid dan nama event tidak boleh kosong. Periksa koma, kutip, dan kurung; pesan error JSON tampil di bawah kotak schema.

**Event yang dikirim App saya ditolak. Kenapa?**
Penyebab umumnya: payload tidak cocok dengan JSON Schema kontrak, kontrak berstatus Inactive, atau nama event berbeda dari yang didaftarkan. Broadcast yang gagal validasi schema tercatat di **Log** dengan status gagal dan detail error.

**Apa beda Public dan Private?**
Keduanya terlihat di katalog event. Langganan ke event Public langsung aktif; langganan ke event Private harus disetujui pemilik event di **Subscriber Request**.

**Saya mengubah webhook langganan, kenapa statusnya kembali pending?**
Untuk event Private, setiap perubahan langganan mengembalikan status ke pending dan perlu disetujui ulang. Untuk event Public, langganan yang sebelumnya rejected juga kembali ke pending saat diubah.

**Bisakah satu App berlangganan event yang sama dua kali?**
Bisa, dengan **Subscription Label** berbeda (mis. `dev` dan `prod`). Label yang sama untuk event yang sama tidak bisa dipakai dua kali.

**Webhook saya tidak menerima event. Apa yang dicek?**
Pastikan status langganan **Active**, Webhook URL benar dan bisa diakses dari internet, lalu lihat **Log** tipe Delivery untuk error dan waktu respons. Salin perintah dari **CURL Debugger** untuk menguji endpoint Anda, lalu tekan **Resend** setelah diperbaiki.

**Saya tidak bisa membuka data di tab Event.**
Data tab ini butuh izin `event.contracts.manage` di organisasi pemilik App. Minta Owner menambahkannya ke role Anda, dan pastikan organisasi aktif sudah benar.

## Terkait
- `log-app.md`
- `messaging-app.md`
