---
title: Menangani Sengketa Transaksi Escrow
audience: public
product: bagdja-console
updated: 2026-12-13
---

# Menangani Sengketa Transaksi Escrow

> Di mana: **Applications › Owned Apps** › pilih App › tab **Disputes** · Siapa yang bisa: role **Owner** atau izin `payment.escrow-disputes.manage` di organisasi pemilik App

## Ringkasan

Saat pembeli mengajukan keluhan atas transaksi escrow, transaksi itu berstatus **DISPUTED** (disengketakan) dan dananya terkunci: tidak bisa di-release ke penjual sampai sengketa diselesaikan. Sebagai pemilik App, Anda yang memutuskan sengketa di App Anda sendiri, bukan tim Bagdja.

Tab **Disputes** menampilkan transaksi escrow App ini yang sedang disengketakan. Untuk setiap transaksi Anda bisa memilih satu dari tiga tindakan: mencabut kunci sengketa tanpa memindahkan dana (**Unfreeze**), memaksa pencairan ke penjual (**Release**), atau memaksa pengembalian dana ke pembeli (**Refund**). Setiap tindakan wajib disertai alasan yang dicatat sebagai jejak audit.

## Konsep penting

- **Escrow**: dana pembeli ditahan Bagdja sampai transaksi selesai. Status **HELD** berarti dana ditahan normal; **DISPUTED** berarti ditahan dan dikunci karena sengketa.
- **Kolom tabel**:
  - **Escrow ID**: ID transaksi escrow.
  - **Buyer**: nama, username, atau email pembeli bila ditemukan; bila tidak, ID dompet pembeli.
  - **Product**: nama Escrow Product beserta metadata-nya, dan `item:` (ID item dari App) bila ada.
  - **Amount**: total transaksi, dan **Held** = dana yang masih ditahan.
  - **Disputed Since**: waktu sengketa dimulai.
- **Tiga tindakan**:
  - **Unfreeze**: status kembali ke HELD. Dana **tidak** dikembalikan ke pembeli dan **tidak** dicairkan ke penjual. Pakai bila keluhan tidak valid atau sudah selesai di luar sistem (mis. lewat WhatsApp), lalu biarkan alur normal App berjalan.
  - **Release** (Force Release to Seller): mencabut sengketa lalu langsung mencairkan seluruh dana yang masih ditahan ke penjual, tanpa menunggu konfirmasi pembeli. Pakai bila keluhan pembeli terbukti tidak valid. Saat release, fee platform dan app fee dipotong seperti release biasa (lihat `produk-escrow.md`).
  - **Refund** (Force Refund to Buyer): mengembalikan seluruh dana yang masih ditahan ke dompet pembeli, tanpa menunggu aksi penjual. Pakai bila keluhan pembeli terbukti valid. Refund tidak dipotong biaya.
- **Alasan wajib**: alasan disimpan sebagai jejak audit kenapa Anda memutuskan sepihak.

## Cara menggunakan

### Melihat daftar sengketa transaksi

1. Buka **Applications › Owned Apps**, klik App Anda.
2. Pilih tab **Disputes**. Angka di samping nama tab menunjukkan jumlah sengketa yang dimuat.
3. Bila tidak ada sengketa, muncul "No active disputes for this app."

### Mencabut sengketa tanpa memindahkan dana (Unfreeze)

1. Di baris transaksi, tekan **Unfreeze**.
2. Pada jendela **Unfreeze Dispute**, isi **Reason for unfreezing**.
3. Tekan **Unfreeze Dispute**.
4. Muncul pesan "Dispute unfrozen — escrow is back to HELD." dan transaksi hilang dari daftar.

### Memaksa pencairan ke penjual (Release)

1. Di baris transaksi, tekan **Release**.
2. Periksa nominal yang akan dicairkan di jendela **Force Release to Seller**.
3. Isi **Reason for force release**, mis. bukti pengiriman menunjukkan barang sudah diterima.
4. Tekan **Force Release**.
5. Muncul pesan "Funds released to the seller."

### Memaksa pengembalian dana ke pembeli (Refund)

1. Di baris transaksi, tekan **Refund**.
2. Periksa nominal yang akan dikembalikan di jendela **Force Refund to Buyer**.
3. Isi **Reason for force refund**, mis. barang tidak pernah sampai.
4. Tekan **Force Refund**.
5. Muncul pesan "Funds refunded to the buyer."

## Pertanyaan umum

**Muncul pesan "A reason is required — it becomes the audit trail for this action."**
Kolom alasan wajib diisi untuk ketiga tindakan.

**Apakah Unfreeze mengembalikan uang pembeli?**
Tidak. Unfreeze hanya mengembalikan status ke HELD. Untuk mengembalikan dana pakai **Refund**; untuk mencairkan ke penjual pakai **Release**.

**Bisakah saya release atau refund sebagian saja?**
Tidak dari tab ini. **Release** dan **Refund** selalu memproses seluruh dana yang masih ditahan.

**Release gagal, lalu transaksi hilang dari daftar setelah halaman dimuat ulang. Kenapa?**
**Release** bekerja dua langkah: mencabut sengketa dulu, lalu mencairkan dana. Bila langkah kedua gagal (mis. "No held amount remains to release", atau dompet organisasi untuk mata uang tersebut belum aktif), sengketa sudah tercabut dan transaksi kembali berstatus HELD, sehingga tidak lagi tampil di tab **Disputes**. Dana masih ditahan; selesaikan lewat alur normal App Anda, dan perbaiki penyebab gagalnya.

**Muncul pesan bahwa saya tidak punya izin.**
Tab ini butuh role Owner atau izin `payment.escrow-disputes.manage` di organisasi pemilik App. Pastikan organisasi aktif di bilah atas adalah pemilik App.

**Berapa banyak sengketa yang ditampilkan?**
Tab menampilkan sengketa terbaru lebih dulu. Daftar ini hanya memuat halaman pertama (20 sengketa terbaru); selesaikan yang ada agar sengketa berikutnya muncul.

**Angka di tab Disputes tidak muncul sebelum saya membuka tab.**
Daftar sengketa baru dimuat saat tab **Disputes** dibuka, jadi angkanya muncul setelah itu.

## Terkait

- `produk-escrow.md`
- `partner-dan-pembagian-dana.md`
- `pembayaran-app.md`
