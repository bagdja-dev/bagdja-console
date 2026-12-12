---
title: Konfigurasi payment gateway (kredensial)
audience: internal
product: bagdja-console
updated: 2026-12-13
---

# Konfigurasi payment gateway (kredensial)

> Di mana: Infrastructure › **PG Credentials** · Siapa yang bisa: owner organisasi sistem, atau anggota organisasi sistem dengan `console.infra.payment-gateway-credentials.view` (lihat) / `.manage` (ubah)

## Ringkasan

Halaman **Payment Gateway Credentials** menyimpan merchant code dan API key per provider (Duitku, Midtrans) yang dipakai payment-service. Ada satu baris default global per provider, dan baris override per organisasi atau per App bila perlu. Data ini disimpan di payment-service lewat endpoint `/console/payment-gateway-credentials`.

Aturan biaya layanan dan fee escrow (menu **Payment Config**) dijelaskan terpisah di [Aturan biaya layanan dan fee escrow](aturan-biaya-layanan-dan-escrow.md).

## Konsep penting

- **Kunci baris**: `(provider, org_id, app_id)`. Nilai `default` berarti semua.
- **Urutan resolusi**: `(org, app)` dicoba dulu, lalu `(org, default)`, lalu `(default, default)`. Bila baris tidak ada sama sekali, payment-service jatuh ke nilai di `.env`. Pesan konfirmasi hapus menyebut fallback ini secara eksplisit.
- **Nilai rahasia write-only**: server tidak pernah mengirim balik nilai rahasia (API key, server key). Kolom **Fields Configured** hanya menampilkan nama field yang sudah terisi.
- **Field per provider** (sama dengan yang dibaca provider di payment-service):

| Provider | Field |
|---|---|
| Duitku | **Merchant Code**, **API Key**, **Base URL**, **Callback URL**, **Return URL** |
| Midtrans | **Server Key**, **Client Key**, **isProduction ('true' / 'false')** |

- **Environment**: **Production** berarti kredensial asli yang memindahkan uang sungguhan. **Sandbox** saat ini hanya penanda informatif; saldo sandbox belum dipisahkan dari saldo production.

## Cara menggunakan

### Menambah kredensial default untuk sebuah provider
1. Buka Infrastructure › **PG Credentials**, lalu klik tombol **+** di grid **Gateway Credentials**.
2. Pilih **Provider**.
3. Biarkan **Organization** dan **App** berisi **Global default**.
4. Isi field di bagian **Credentials**, mis. `<MERCHANT_CODE>` dan `<API_KEY>` untuk Duitku, atau `<SERVER_KEY>` dan `<CLIENT_KEY>` untuk Midtrans.
5. Pilih **Environment** dan **Status**, lalu klik **Add**.

### Menambah override untuk satu organisasi atau App
1. Klik **+**, pilih **Provider**.
2. Pilih **Organization** (bisa dicari). **App** baru aktif setelah organisasi dipilih. Biarkan **Global default** untuk override tingkat organisasi, atau pilih App tertentu.
3. Isi kredensial, **Environment**, **Status**, lalu klik **Add**.

### Mengubah kredensial
1. Klik ikon edit di baris.
2. **Provider**, **Organization**, dan **App** terkunci.
3. Field rahasia yang sudah tersimpan tampil kosong dengan placeholder "Tersimpan — kosongkan bila tidak diubah". Biarkan kosong untuk mempertahankan nilai lama, atau isi nilai baru untuk menggantinya.
4. Klik **Save**.

### Menghapus override
1. Klik ikon tempat sampah di baris override, lalu konfirmasi **Delete**.
2. Permintaan untuk provider/App itu jatuh ke baris default, atau ke `.env` bila tidak ada baris default.

## Hati-hati

- **Baris default global tidak bisa dihapus**, hanya diubah. Tombol hapus dinonaktifkan dan Console menampilkan peringatan "Cannot delete".
- **Environment Production memindahkan uang sungguhan.** Jangan menyimpan kredensial sandbox sebagai Production atau sebaliknya. Pemisahan saldo sandbox belum ada.
- **Field kredensial adalah input teks biasa**, bukan input password. Nilai yang Anda ketik terlihat di layar, jadi waspadai berbagi layar.
- **Error simpan tidak ditampilkan.** Bila penyimpanan gagal, modal tetap terbuka tanpa pesan (error hanya masuk ke console browser). Kalau modal tidak tertutup setelah **Add**/**Save**, periksa console browser.
- Mengganti provider di form tambah akan mengosongkan semua field kredensial yang sudah diketik.
- Filter **Provider** di grid hanya menyediakan Duitku dan Midtrans.

## Pertanyaan umum

**Kenapa API key saya tidak tampil saat edit?**
Memang begitu. Server tidak mengirim nilai rahasia. Field kosong saat disimpan berarti nilai lama dipertahankan.

**Baris mana yang dipakai untuk App X?**
Payment-service mencari `(org X, app X)`, lalu `(org X, default)`, lalu `(default, default)`, lalu `.env`.

**Apakah Sandbox memisahkan saldo test?**
Belum. Untuk saat ini Sandbox hanya penanda.

**Kenapa ada saran "moving off .env" di grid kosong?**
Kredensial lama dibaca dari `.env` payment-service. Membuat baris `default` per provider memindahkan sumber kredensial ke database, dan `.env` tinggal jadi fallback.

**Bisakah saya mengganti provider sebuah baris?**
Tidak. Hapus override lama lalu buat baris baru dengan provider lain.

## Terkait

- [Biaya payment gateway](biaya-payment-gateway.md)
- [Aturan biaya layanan dan fee escrow](aturan-biaya-layanan-dan-escrow.md)
- [Kanal pencairan](kanal-pencairan.md)
- [Akses menu Infrastructure](akses-menu-infrastruktur.md)
