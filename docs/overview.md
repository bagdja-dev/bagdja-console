---
title: Overview Bagdja Console
audience: public
product: bagdja-console
updated: 2026-12-11
---

# Overview Bagdja Console

Bagdja Console (console.bagdja.com) adalah pusat kendali bagi pemilik dan pengembang aplikasi di platform Bagdja. Dari console Anda mengelola organisasi dan anggotanya, mendaftarkan aplikasi (App), menyiapkan login, pembayaran, langganan, event, email, file, dan basis pengetahuan (Knowledge) untuk chat AI.

Dokumen ini menjelaskan setiap menu secara singkat. Penjelasan teknis tiap layanan dan referensi API ada di dokumentasi layanan masing-masing.

## Istilah penting

- **Organisasi (org)**: wadah tim Anda. Semua App, file, dompet, dan rekening pencairan dimiliki oleh organisasi. Setiap pengguna minimal punya satu organisasi.
- **Organisasi aktif**: organisasi yang sedang Anda kelola. Ganti lewat pemilih organisasi di bilah atas. Semua halaman menampilkan data organisasi aktif.
- **Role**: kumpulan izin (permission) seseorang di sebuah organisasi. **Owner** selalu punya semua akses.
- **App (client app)**: aplikasi Anda yang memakai layanan Bagdja. Setiap App punya **App ID** dan **App Secret**.
- **Bagdja Login**: halaman login terpusat (SSO) yang dipakai console dan semua App Bagdja.

## Masuk dan mendaftar

- **Masuk**: buka console lalu tekan **Sign in Now**. Anda diarahkan ke Bagdja Login, lalu kembali ke console setelah berhasil. Console sendiri tidak meminta password.
- **Lupa password**: pakai tautan **Forgot password?** di halaman login. Reset dilakukan di Bagdja Login.
- **Daftar akun baru**: buka halaman Register. Anda diarahkan ke pendaftaran Bagdja Login. Setelah mendaftar, buka tautan verifikasi yang dikirim ke email Anda, lalu masuk.
- **Login pertama**: bila belum punya organisasi, console langsung membuka halaman **Create Organization**.
- **Gagal login** dengan pesan seperti "Session may have expired" atau "State parameter validation failed": tekan **Back to Login** dan ulangi dari awal, sebaiknya di tab yang sama.

## Bilah atas

- **Pemilih organisasi**: ganti organisasi aktif. Data di halaman yang terbuka ikut dimuat ulang.
- **Lonceng notifikasi**: notifikasi terbaru. Bisa ditandai sudah dibaca atau dihapus. Daftar lengkap ada di halaman Notifications.
- **Menu avatar**: **My Organizations**, **Wallet**, dan **Sign out**.

## Organisasi, anggota, dan role

Buka lewat menu avatar › **My Organizations**.

- **Create Organization**: isi **Org ID** (unik, huruf kecil, angka, dan tanda hubung; dipakai di URL dan API), nama, deskripsi, dan email kontak.
- **Select**: jadikan organisasi aktif.
- **Edit / Delete**: hanya Owner. Edit mengubah nama, deskripsi, email kontak, dan logo. Delete menonaktifkan organisasi.
- **Anggota & Role** membuka detail organisasi:
  - **Tambah anggota** dengan email dan role. Orang tersebut **harus sudah punya akun Bagdja**. Tidak ada email undangan; anggota langsung ditambahkan.
  - **Ganti role**, **nonaktifkan**, atau **aktifkan kembali** anggota. Anggota nonaktif kehilangan akses, tetapi data dan riwayatnya tetap ada.
  - **Role kustom**: nama, deskripsi, status aktif, dan daftar izin. Role nonaktif tidak memberi izin apa pun. Role Owner tidak bisa diubah. Role yang masih punya anggota tidak bisa dihapus; pindahkan dulu anggotanya.
- Perubahan anggota dan role berlaku paling lama dalam 30 detik.

Contoh izin yang sering dipakai:

| Izin | Untuk |
|---|---|
| `auth.*.org-members.manage` | mengelola anggota |
| `auth.*.org-roles.manage` | mengelola role |
| `auth.*.client-apps.create` | membuat App baru |
| `knowledge.documents.view` / `knowledge.documents.manage` | melihat / mengelola dokumen Knowledge |
| `knowledge.widgets.manage` | mengatur widget chat |
| `knowledge.usage.view` | melihat pemakaian Knowledge |

## Applications: membuat dan mengelola App

Menu **Applications › Owned Apps** menampilkan App milik organisasi aktif.

- **Create App**: isi **App ID** (huruf kecil, angka, tanda hubung), nama, deskripsi, email kontak, dan logo. Butuh role Owner atau izin `auth.*.client-apps.create`.
- **App Secret** hanya ditampilkan **sekali** setelah App dibuat atau secret dibuat ulang. Salin dan simpan di tempat aman. Bila hilang, tekan **Regenerate Secret**; secret lama berhenti berlaku.
- **Edit App** (ikon pensil di detail App): nama, email kontak, logo, **latar halaman login** (disarankan lanskap minimal 1920×1080), dan **Branding URL per brand** (https, wajib memuat `{brand}`). Ada pratinjau tampilan login.

## Detail App: tab-tab

Klik sebuah App untuk membuka detailnya. Tab yang tersedia:

### Users
Pengguna yang pernah login ke App ini lewat Bagdja Login, dengan login terakhir, login pertama, dan jumlah login. **Aktif** berarti login dalam 30 hari terakhir. Klik baris untuk detail pengguna.

### Product
Katalog produk App: nama, deskripsi, tipe (mis. Exam, Course, E-Book), harga dalam satu atau beberapa mata uang, metadata JSON, dan status.

### Escrow Product
Kebijakan pembayaran escrow (dana ditahan sampai transaksi selesai), biasanya satu per website tenant. Isinya: nama, mata uang, harga tetap atau dinamis, override biaya App (biaya platform tidak bisa diubah di sini), metode pembayaran yang diizinkan (kosong = semua), dan status.

### Partner
Bagi hasil ke partner tenant (outlet, driver, penulis, dll.):
- **Atap alokasi**: persentase maksimal per partner dan total untuk semua partner, per tipe partner. Tanpa atap, App bebas menentukan.
- **Partner per tenant**: lihat partner tiap tenant, lalu bekukan atau aktifkan. Partner beku tidak menerima alokasi atau bagian pencairan baru.

### Disputes
Transaksi escrow yang sedang disengketakan. Setiap aksi wajib diberi alasan:
- **Unfreeze**: kembali ke status ditahan, tanpa refund atau pencairan.
- **Release**: cairkan ke penjual (keluhan tidak valid).
- **Refund**: kembalikan ke pembeli (keluhan valid).

### Plan
Paket langganan: nama, kode, harga, mata uang, interval tagihan (harian, mingguan, bulanan, tahunan), tanggal perpanjangan, batas klaim per pengguna (isi 1 untuk paket trial), daftar fitur, dan status.

### License
Kunci lisensi bertipe Organization atau App: jumlah pengguna maksimal, masa berlaku (hari), harga, dan mata uang. Filter Available atau Sold. Hanya lisensi yang belum terjual yang bisa diubah atau dihapus.

### Subscriptions
Daftar pelanggan paket App (hanya baca): paket, status, nominal, periode berjalan, dan tagihan berikutnya.

### Event
Pertukaran event antar App:
- **Broadcast**: daftarkan kontrak event yang dikirim App Anda (mis. `user.created`) beserta JSON Schema payload-nya, Public atau Private.
- **Subscribe**: berlangganan event App lain dengan label dan **Webhook URL** opsional. Bagdja mengirim event lewat POST ke URL tersebut; bila kosong, event hanya dikirim lewat WebSocket. Status langganan bisa Pending sampai disetujui pemilik event.
- **Subscriber Request**: setujui, tolak, tangguhkan, atau kembalikan ke pending permintaan App lain yang ingin berlangganan event Anda.
- **Log**: riwayat pengiriman sukses atau gagal, payload, waktu respons, dan contoh perintah cURL untuk debugging.

### Messaging
Saat ini channel **Email** (WhatsApp dan SMS segera hadir):
- **Setup**: secara default memakai infrastruktur Bagdja (noreply@bagdja.com), tanpa pengaturan. Atau pasang **SMTP sendiri**, lalu tes koneksi dengan email uji ke From Address.
- **Templates**: template Handlebars dengan editor visual. **Template Name** dipakai untuk memicu email lewat API.
- **Logs**: riwayat pengiriman, bisa **Resend**.

### Payment
- **Payment Methods**: nyalakan atau matikan metode checkout. Metode disiapkan oleh Bagdja; App hanya bisa mematikan, tidak menambah.
- **Payout Channels**: sembunyikan opsi pencairan yang tidak ingin ditawarkan ke pengguna App Anda.

### Knowledge
Basis pengetahuan untuk menjawab pertanyaan dengan AI dari dokumen App Anda. Tab ini muncul bila Anda punya izin `knowledge.documents.view`.
- **Dokumen**: susun folder, lalu upload PDF, DOCX, TXT, atau Markdown (bisa drag & drop). Setiap dokumen diproses (indexing) sebelum bisa dipakai. Tersedia unduh, reindex, ganti nama, pindah folder, dan hapus.
- **Playground**: coba bertanya dengan memilih folder sebagai sumber. AI hanya menjawab dari dokumen, bukan dari pengetahuan umum.
- **Widget**: buat widget chat untuk dipasang di website (lihat bagian berikut).
- **Pemakaian**: jumlah dokumen, penyimpanan, pertanyaan hari ini dibanding batas paket, dan grafik pertanyaan per hari.

### Logs
Log aplikasi: cari dan filter berdasarkan level (Info, Warning, Error, Debug), tag, dan layanan. Klik baris untuk detail dan salin JSON.

### Settings
**OAuth Redirect URIs**: daftar URL yang boleh menerima pengguna kembali setelah login lewat Bagdja Login. Tambahkan URL App Anda di sini, lalu tekan **Save Changes**. Login App akan gagal bila redirect URI belum terdaftar.

## Widget chat Knowledge

Widget menampilkan tombol chat di pojok website Anda. Pengunjung bertanya, dan AI menjawab dari folder dokumen yang Anda pilih.

1. Upload dokumen di tab **Knowledge › Dokumen** dan tunggu sampai statusnya siap.
2. Di **Knowledge › Widget**, tekan **Widget baru** dan atur:
   - **Umum**: nama dan status aktif.
   - **Sumber jawaban**: folder yang boleh dijawab. Pengunjung tidak bisa mengubahnya.
   - **Keamanan & batas**: website (origin) yang boleh memakai widget, satu per baris, mis. `https://contoh.com`. Pakai `https://*.contoh.com` untuk semua subdomain. Atur juga batas pertanyaan per menit dan kuota per hari.
   - **Perilaku AI**: bahasa, persona/instruksi tambahan, pesan sambutan, saran pertanyaan, dan jawaban bila tidak ditemukan.
   - **Tampilan**: judul, warna utama, posisi kiri atau kanan bawah, mode terang/gelap/otomatis, dan avatar.
3. Simpan, lihat **Preview**, lalu salin **snippet** dan tempel sebelum `</body>` di website:
   ```html
   <script src="https://knowledge.bagdja.com/widget.js" data-key="wk_…" async></script>
   ```
4. Untuk membuka widget dari kode Anda sendiri: `window.BagdjaKnowledge.open()`.

Catatan:
- Perubahan pengaturan berlaku di website dalam sekitar 30 detik.
- **Ganti key** membuat key lama langsung tidak berlaku; snippet di website harus diganti.
- Widget tidak muncul bila website tidak terdaftar di daftar origin, key salah, atau widget nonaktif.
- Isi dokumen di folder widget bisa ditanyakan siapa pun yang membuka website. Jangan masukkan dokumen rahasia ke folder tersebut.

## Assets: penyimpanan file

Menu **Assets** menyimpan file milik organisasi aktif.
- Buat **Group** dulu di **Assets › Groups**. Setiap file wajib masuk sebuah grup.
- **Create New**: upload file (semua tipe), pilih grup, dan beri nama (opsional).
- Di **My Assets**, filter per grup, buka file, atau **Copy URL**.
- File di Assets juga dipakai sebagai logo organisasi dan App.

## Payment: dompet dan pencairan

### Dompet organisasi (Org's Wallet)
- Satu dompet per mata uang. **Activate** dompet yang belum aktif.
- **Top Up**: isi nominal lalu bayar di halaman checkout.
- **Withdraw**: pilih rekening tujuan, isi nominal (biaya channel dipotong dari nominal), lalu konfirmasi dengan **PIN dompet 6 digit**. Bila belum punya PIN, buat dulu lewat **Set up PIN**.
- Tab **Transaction** berisi riwayat mutasi. Tab **Withdraw Request** berisi riwayat penarikan dengan status PENDING, PROCESSING, PAID, REJECTED, FAILED, atau CANCELLED.
- Penarikan yang belum diproses bisa dibatalkan; dana kembali ke saldo.
- Setelah reset PIN, penarikan ditahan sementara sampai waktu yang ditampilkan.

### Dompet pribadi (Personal Wallet)
Dompet milik Anda sendiri, terpisah dari organisasi. Tersedia aktivasi, top up, pengaturan PIN, dan penarikan lewat halaman penarikan Bagdja.

### Wallet Access (khusus Owner)
Izinkan anggota organisasi membayar memakai dompet organisasi saat checkout, dengan **batas per transaksi** dan **batas bulanan** (kosong = tanpa batas). Anggota mengonfirmasi setiap pembayaran dengan PIN mereka sendiri. Akses bisa diubah, dicabut, atau dipulihkan, dan riwayat belanja per anggota bisa dilihat. **Hanya Owner yang bisa menarik dana organisasi.**

### Payout Setup
Rekening tujuan pencairan, terpisah untuk **Organization** dan **Personal**. Isinya: mata uang (IDR, USD, MYR), metode (transfer bank, crypto, virtual account), nama pemilik, nomor rekening, dan bank/e-wallet. Bank yang tidak ada di daftar dapat dipilih sebagai "Lainnya (diproses manual)". Menambah atau mengubah rekening wajib diverifikasi dengan **kode OTP yang dikirim ke email**.

## Menu Infrastructure (operator platform)

Menu **Infrastructure** hanya terlihat oleh tim operator platform Bagdja dengan izin khusus. Isinya pengaturan tingkat platform: biaya pembayaran, kredensial payment gateway, pengiriman, penyimpanan, konfigurasi model AI untuk Knowledge, channel pencairan, persetujuan penarikan, dan log platform. Pengguna biasa tidak perlu mengakses menu ini.

## Pertanyaan umum

**Saya tidak melihat menu atau tab tertentu.**
Menu dan tab mengikuti izin role Anda di organisasi aktif. Minta Owner organisasi menambahkan izin ke role Anda, atau pastikan organisasi aktif sudah benar di bilah atas.

**Anggota yang saya tambahkan tidak ditemukan.**
Orang tersebut harus mendaftar akun Bagdja dulu dengan email yang sama.

**Login App saya gagal setelah kembali dari Bagdja Login.**
Pastikan URL App Anda terdaftar di tab **Settings › OAuth Redirect URIs** pada detail App.

**App Secret saya hilang.**
Secret tidak bisa ditampilkan lagi. Buat ulang dengan **Regenerate Secret** di Owned Apps, lalu perbarui konfigurasi server App Anda.

**Widget chat tidak muncul di website saya.**
Periksa bahwa origin website (mis. `https://contoh.com`, tanpa path) terdaftar di pengaturan widget, widget dalam status aktif, dan snippet memakai key terbaru.

**Kenapa AI menjawab "tidak menemukan di dokumen"?**
AI hanya menjawab dari dokumen di folder yang dipilih. Tambahkan dokumen yang memuat jawabannya, pastikan statusnya siap, dan cek folder sumber widget atau Playground.

**Bagaimana menarik saldo organisasi?**
Siapkan rekening di **Payment › Payout Setup** (verifikasi OTP email), buat PIN dompet, lalu tekan **Withdraw** di **Org's Wallet**. Hanya Owner yang bisa menarik dana organisasi.
