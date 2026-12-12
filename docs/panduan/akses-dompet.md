---
title: Akses Dompet Organisasi (Wallet Access)
audience: public
product: bagdja-console
updated: 2026-12-13
---

# Akses Dompet Organisasi (Wallet Access)

> Di mana: **Payment › Wallet Access** · Siapa yang bisa: **hanya Owner organisasi**

## Ringkasan

Wallet Access memungkinkan Owner organisasi mengizinkan anggota lain **membayar dengan dompet organisasi saat checkout**, dalam batas nominal yang Owner tentukan. Setiap anggota mengonfirmasi setiap pembayaran dengan PIN dompet miliknya sendiri. Izin ini hanya untuk pembayaran: **penarikan dana organisasi tetap hanya bisa dilakukan oleh Owner**.

Pengaturan berlaku per dompet (per mata uang) di organisasi yang sedang aktif.

## Konsep penting

- **Owner tidak perlu diberi akses.** Owner sudah punya akses penuh, jadi Owner tidak muncul di daftar pilihan anggota.
- **Per transaction limit** — nominal maksimum untuk satu kali pembayaran.
- **Monthly limit** — total pembayaran maksimum dalam satu bulan.
- **Kosong = tanpa batas.** Bila kolom batas dikosongkan, tidak ada batas untuk jenis tersebut. Bila diisi, nilainya harus angka lebih dari nol.
- **Used this month** — total yang sudah dibelanjakan anggota dari dompet ini pada bulan berjalan.
- **Status**: **Active** (anggota bisa membayar) atau **Revoked** (akses dicabut, data tetap tersimpan dan bisa dipulihkan).
- Hanya dompet organisasi yang sudah aktif yang bisa dipilih.

## Cara menggunakan

### Memberi anggota akses dompet organisasi
1. Pastikan organisasi yang benar aktif di bilah atas.
2. Buka **Payment › Wallet Access**.
3. Pada **Organization wallet**, pilih dompet (mata uang) yang akan dibagikan.
4. Di bagian **Give a member access**, pilih anggota pada kolom **Member**. Anda bisa mencari berdasarkan username atau email.
5. Isi **Per transaction limit** dan **Monthly limit**, atau biarkan kosong untuk tanpa batas.
6. Klik **Grant access**. Anggota tersebut muncul di tabel dengan status **Active**.

### Mengubah batas akses dompet organisasi
1. Di tabel, klik **Edit limits** pada baris anggota.
2. Ubah **Per transaction limit** dan/atau **Monthly limit** (kosong = tanpa batas).
3. Klik **Save**.

Catatan: menyimpan batas lewat **Edit limits** juga mengaktifkan kembali akses anggota yang berstatus **Revoked**.

Anda juga bisa memilih anggota yang sudah punya akses di **Give a member access**; daftar pilihan menandainya dengan "has access — saving updates the limits", dan **Grant access** akan memperbarui batasnya.

### Mencabut atau memulihkan akses dompet organisasi
1. Klik **Revoke** pada baris anggota untuk mencabut akses. Status berubah menjadi **Revoked**.
2. Untuk mengaktifkan lagi, klik **Restore**. Batas sebelumnya tetap berlaku.

### Melihat riwayat belanja anggota dari dompet organisasi
1. Klik **History** pada baris anggota.
2. Jendela **Spending by …** menampilkan total bulan ini (dan batas bulanannya bila ada), serta daftar pembayaran beserta waktu dan nominalnya.

## Pertanyaan umum

**Muncul pesan "Only the organization owner can manage wallet access." Kenapa?**
Halaman ini khusus Owner organisasi. Bila Anda perlu memberi akses, minta Owner organisasi melakukannya.

**Muncul pesan "This organization has no active wallet yet."**
Organisasi belum punya dompet aktif. Owner perlu mengaktifkan dompet di **Payment › Org's Wallet** terlebih dahulu.

**Apakah anggota yang diberi akses bisa menarik dana organisasi?**
Tidak. Akses ini hanya untuk membayar saat checkout. Penarikan dana organisasi hanya bisa dilakukan Owner.

**Bagaimana anggota mengonfirmasi pembayaran?**
Dengan PIN dompet milik anggota itu sendiri, bukan PIN Owner. Anggota yang belum punya PIN perlu membuatnya terlebih dahulu.

**Anggota yang ingin saya beri akses tidak ada di daftar.**
Daftar hanya berisi anggota organisasi aktif selain Owner. Tambahkan orang tersebut sebagai anggota organisasi terlebih dahulu.

**Di tabel tertulis "Former member". Apa artinya?**
Orang tersebut pernah diberi akses tetapi sudah tidak lagi menjadi anggota organisasi ini. Anda tetap bisa mencabut aksesnya dengan **Revoke**.

**Apakah akses berlaku untuk semua mata uang?**
Tidak. Akses diberikan per dompet. Pilih dompet lain di **Organization wallet** untuk mengatur akses mata uang lain.

## Terkait
- Dompet Organisasi
- Dompet Pribadi (pengaturan Wallet PIN)
- Penarikan Dana dan Persetujuan
