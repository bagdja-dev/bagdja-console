---
title: Akses menu Infrastructure
audience: internal
product: bagdja-console
updated: 2026-12-13
---

# Akses menu Infrastructure

> Di mana: sidebar Bagdja Console › **Infrastructure** · Siapa yang bisa: owner organisasi sistem, atau anggota yang punya permission `console.infra.*` / `payment.payout-channels.manage`

## Ringkasan

Grup menu **Infrastructure** berisi pengaturan tingkat platform: aturan biaya, kredensial pihak ketiga (payment gateway, kurir, storage), konfigurasi model AI untuk knowledge-service, log platform, dan antrean billing. Perubahan di sini berlaku untuk semua tenant, bukan hanya untuk organisasi Anda. Menu ini khusus operator platform, bukan untuk tenant.

## Konsep penting

- **Organisasi sistem**: organisasi yang ditandai `isSystemOrg` oleh bagdja-auth. Owner organisasi sistem (role slug `owner` atau nama `Owner`) melihat semua item Infrastructure tanpa perlu permission satu per satu.
- **Permission per item**: selain owner, setiap item menu hanya tampil bila user punya permission yang tercantum di tabel di bawah.
- **Sidebar hanya kosmetik**: yang benar-benar menolak akses adalah service tujuan (payment-service, shipping-service, storage-service, knowledge-service, log-service, event-service). Service tersebut mewajibkan keanggotaan organisasi sistem **dan** permission yang sesuai; owner organisasi sistem selalu lolos.

| Item menu | Halaman | Permission minimum (lihat) |
|---|---|---|
| **Infra Settings** | `/infrastructure/settings` | `console.infra.settings.view` |
| **Payment Config** | `/infrastructure/payment-config` | `console.infra.payment-config.view` |
| **PG Fees** | `/infrastructure/payment-fees` | `console.infra.payment-fees.view` |
| **Payout Channels** | `/infrastructure/payout-channels` | `payment.payout-channels.manage` |
| **PG Credentials** | `/infrastructure/payment-gateway-credentials` | `console.infra.payment-gateway-credentials.view` |
| **Shipping Credentials** | `/infrastructure/shipping-gateway-credentials` | `console.infra.shipping-credentials.view` |
| **Storage Credentials** | `/infrastructure/storage-credentials` | `console.infra.storage-credentials.view` |
| **Knowledge Config** | `/infrastructure/knowledge-config` | `console.infra.llm-config.view` |
| **Platform Logs** | `/infrastructure/logs` | `console.infra.logs.view` |
| **Billing Queues** | tautan eksternal ke payment-service `/admin/queues` | `console.infra.billing-queues.view` |

Untuk mengubah data, service tujuan umumnya meminta pasangan `.manage` dari permission di atas (mis. `console.infra.payment-fees.manage`). Dua halaman lain, `/infrastructure/services` dan `/infrastructure/events`, ada tetapi tidak muncul di sidebar (lihat [Layanan dan event platform](layanan-dan-event-platform.md)).

## Cara menggunakan

### Memberi akses ke anggota tim operator
1. Pastikan orang tersebut adalah anggota organisasi sistem.
2. Beri role yang memuat permission yang dibutuhkan (`.view` untuk melihat, `.manage` untuk mengubah). Permission berawalan `console.infra.` dikelompokkan sebagai grup `console.infra` di pengaturan role organisasi.
3. Minta orang tersebut memuat ulang Console. Sidebar membaca daftar organisasi dan permission sekali saat halaman dimuat.

### Memeriksa kenapa menu tidak muncul
1. Cek apakah user owner organisasi sistem. Kalau ya, semua item tampil.
2. Kalau bukan owner, cek apakah role-nya memuat permission di tabel di atas.
3. Kalau grup **Infrastructure** tidak muncul sama sekali, artinya tidak ada satu pun item yang lolos; Console menyembunyikan grup yang kosong.

## Hati-hati

- **Infra Settings rusak**: item ini mengarah ke `/infrastructure/settings`, tetapi halaman itu tidak ada di repo. Mengkliknya menampilkan 404.
- **Sidebar menggabungkan permission dari semua organisasi** user, bukan hanya organisasi sistem. Item bisa saja tampil untuk user yang punya permission bernama sama di organisasi lain, lalu halamannya gagal memuat data karena service menolak (bukan anggota organisasi sistem). Penolakan itu memang perilaku yang benar.
- **Tidak ada guard di tingkat route.** Halaman Infrastructure bisa dibuka langsung lewat URL oleh siapa pun yang login; datanya tetap ditolak oleh service. Jangan mengandalkan tersembunyinya menu sebagai kontrol akses.
- Flag `isSystemOnly` ada di definisi menu, tetapi saat ini tidak dipakai oleh item mana pun.
- Error 401/403 dari service selain bagdja-auth tidak membuat Anda logout. Pesan error di halaman biasanya berarti izin di service itu kurang, bukan sesi habis.

## Pertanyaan umum

**Apakah tenant bisa melihat menu ini?**
Tidak dalam kondisi normal. Tenant tidak menjadi anggota organisasi sistem, jadi service menolak permintaannya walaupun halaman dibuka lewat URL.

**Saya owner organisasi sistem, tetapi halaman Payout Channels bilang tidak punya izin. Kenapa?**
Halaman itu memeriksa permission hanya di organisasi sistem (owner lolos otomatis). Pastikan daftar organisasi Anda sudah termuat dan organisasi sistem benar-benar memberi Anda role owner.

**Apakah perubahan permission langsung terlihat?**
Tidak. Sidebar memuat permission sekali per pemuatan halaman. Muat ulang browser.

**Apa itu Billing Queues?**
Tautan ke Bull Board milik payment-service yang dibuka di tab baru dan memakai login Basic Auth terpisah. Lihat [Log platform dan antrean billing](log-platform-dan-antrean-billing.md).

**Kenapa Infra Settings menampilkan 404?**
Halamannya belum dibuat. Item sidebar ini sisa dari rencana lama dan perlu dihapus atau dibuatkan halaman.

## Terkait

- [Aturan biaya layanan dan fee escrow](aturan-biaya-layanan-dan-escrow.md)
- [Konfigurasi payment gateway](konfigurasi-payment-gateway.md)
- [Biaya payment gateway](biaya-payment-gateway.md)
- [Kanal pencairan](kanal-pencairan.md)
- [Kredensial pengiriman](kredensial-pengiriman.md)
- [Kredensial penyimpanan](kredensial-penyimpanan.md)
- [Konfigurasi LLM knowledge](konfigurasi-llm-knowledge.md)
- [Batas pemakaian knowledge](batas-pemakaian-knowledge.md)
- [Layanan dan event platform](layanan-dan-event-platform.md)
- [Log platform dan antrean billing](log-platform-dan-antrean-billing.md)
