---
title: Aturan biaya layanan dan fee escrow
audience: internal
product: bagdja-console
updated: 2026-12-13
---

# Aturan biaya layanan dan fee escrow

> Di mana: Infrastructure › **Payment Config** · Siapa yang bisa: owner organisasi sistem, atau anggota organisasi sistem dengan `console.infra.payment-config.view` (lihat) / `console.infra.payment-config.manage` (ubah)

## Ringkasan

Halaman **Payment Configuration** punya dua tab:

- **Billing Settings**: aturan biaya layanan yang dihitung saat checkout, bertingkat dari aturan paling spesifik sampai **Global Default**.
- **Escrow Fee Config**: potongan yang diambil dari dana escrow saat dana di-*release* ke seller. Ini bukan biaya saat checkout.

Halaman ini **tidak** berisi kredensial payment gateway. Kredensial ada di **PG Credentials** ([Konfigurasi payment gateway](konfigurasi-payment-gateway.md)), sedangkan biaya per metode bayar ada di **PG Fees** ([Biaya payment gateway](biaya-payment-gateway.md)).

## Konsep penting

### Kunci aturan Billing Settings
Setiap aturan diidentifikasi oleh lima nilai: organisasi, aplikasi, tipe item (`PRODUCT`, `PLAN`, `LICENSE`), item, dan mata uang. Nilai `default` (mata uang: `DEFAULT`) berarti "semua". Aturan dengan semua kunci bernilai default adalah **Global Default**.

### Urutan prioritas (Priority #1–#10)
Urutan ini mengikuti `BillingService.getSettings()` di payment-service. Aturan paling spesifik yang aktif yang dipakai:

| # | Cakupan |
|---|---|
| 1 | Org + App + Item type + Item + Currency |
| 2 | Org + App + Item type + Item + All currencies |
| 3 | Org + App + Item type + All items + Currency |
| 4 | Org + App + Item type + All items + All currencies |
| 5 | Org + App + All types + All items + Currency |
| 6 | Org + App + All types + All items + All currencies |
| 7 | Org + All apps + All types + All items + Currency |
| 8 | Org + All apps + All types + All items + All currencies |
| 9 | System global + Currency |
| 10 | System global default |

Aturan berstatus **Inactive** dilewati sepenuhnya saat pencarian.

### Rumus biaya layanan
- Jika nominal transaksi ≤ **Threshold (transaction cap)**, yang dipakai **Fixed fee**.
- Jika lebih besar, yang dipakai persentase, lalu dibatasi oleh **Max service fee** bila diisi.
- Form menerima persen utuh (isi `1` untuk 1%). API menyimpannya sebagai desimal (`0.01`).

### Resolusi fee escrow
`(org, app, product) → (org, app, default) → (org, default, default) → (default, default, default)`. Bila tidak ada config di scope mana pun, fee = 0 dan seller menerima penuh.

Rumus yang tertulis di modal:
- `platform_fee` = 0 bila nominal di bawah **Minimum transaction amount** milik platform. Selain itu `clamp(fixed + persen × amount, minimum, maximum)`.
- `app_fee` dihitung dengan cara yang sama, memakai ambangnya sendiri.
- `seller_credit = amount − platform_fee − app_fee`.
- **Platform fee (Bagdja)** masuk ke wallet organisasi Bagdja. **App fee (aggregator)** masuk ke wallet organisasi App pemanggil (mis. Website Builder).

## Cara menggunakan

### Mengubah Global Default
1. Buka tab **Billing Settings**.
2. Di kartu **Global Default**, klik ikon edit (atau **Create Default Now** bila belum ada).
3. Isi **Default fixed fee**, **Default percentage**, **Default threshold**, dan **Default max fee**.
4. Klik **Save Global Settings**.

### Membuat aturan khusus
1. Di tab **Billing Settings**, klik tombol **+** di grid **Billing Rules**.
2. Pilih **Organization**, **Application**, **Item Type**, dan **Currency**. Pilih opsi "Default — …" untuk cakupan yang lebih luas.
3. **Item (…)** hanya bisa dipilih bila organisasi dan aplikasi spesifik sudah dipilih dan tipe item bukan default.
4. Cek kotak info. Kotak itu menampilkan label kunci dan "Hierarchy priority #N".
5. Isi **Fixed fee**, persentase, **Threshold (transaction cap)**, dan **Max service fee**, lalu pilih **Status**.
6. Klik **Create rule**. Untuk mengubah, klik baris lalu **Save changes**.

### Menghapus aturan
1. Klik ikon tempat sampah di baris aturan.
2. Konfirmasi dengan **Delete rule**. Transaksi selanjutnya jatuh ke aturan berikutnya dalam hierarki.

### Membuat atau mengubah fee escrow
1. Buka tab **Escrow Fee Config** lalu klik **Create Config**, atau klik baris yang ada.
2. Pilih **Organization**, **Application**, dan **Escrow Product** (opsi "Default — …" untuk semua).
3. Di **Platform fee (Bagdja)** dan **App fee (aggregator)**, isi **Fixed fee**, **Percentage fee**, **Minimum fee**, **Maximum fee** (kosong = tanpa cap), dan **Minimum transaction amount**.
4. Pilih **Status**, lalu klik **Create config** / **Save changes**.

## Hati-hati

- **Global Default tidak bisa dihapus**, hanya diubah. Tombol hapus di barisnya dinonaktifkan.
- **Menghapus aturan spesifik langsung mengubah biaya** untuk transaksi berikutnya di cakupan itu, karena transaksi jatuh ke aturan yang lebih umum.
- **Salah satuan persen**: isi persen utuh di form. Mengisi `0.01` berarti 0,01%, bukan 1%.
- **Fee escrow tidak bisa dihapus dari UI.** Untuk menghentikannya, set **Status** ke **Inactive**, maka config dilewati saat resolusi.
- Status Global Default tidak bisa diubah dari modal **Edit Global Default** karena field statusnya tidak ditampilkan.

## Pertanyaan umum

**Apa beda Billing Settings dan PG Fees?**
Billing Settings mengatur biaya layanan platform per org/app/item/mata uang. PG Fees mengatur biaya per metode pembayaran dan provider (Midtrans, Duitku, Internal).

**Apa beda Billing Settings dan Escrow Fee Config?**
Billing Settings dihitung saat checkout. Fee escrow dipotong dari dana escrow saat release ke seller.

**Kalau tidak ada fee escrow sama sekali?**
Fee = 0. Seller menerima penuh.

**Kenapa field Item tidak bisa dipilih?**
Field itu butuh organisasi dan aplikasi spesifik (bukan default) serta tipe item `PRODUCT`, `PLAN`, atau `LICENSE`.

**Bagaimana tahu aturan mana yang menang?**
Lihat label "Priority #N" di kolom **Organization** pada grid. Angka lebih kecil berarti lebih spesifik dan menang bila aktif.

## Terkait

- [Biaya payment gateway](biaya-payment-gateway.md)
- [Konfigurasi payment gateway](konfigurasi-payment-gateway.md)
- [Akses menu Infrastructure](akses-menu-infrastruktur.md)
