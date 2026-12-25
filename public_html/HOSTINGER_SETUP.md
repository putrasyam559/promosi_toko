# Menyiapkan panel produk di Hostinger

Panel admin menggunakan PHP 8+, MySQL, dan HTTPS. Produk yang disimpan di database akan tampil bersama untuk semua pengunjung situs.

## Setup satu kali

1. Unggah seluruh isi folder `toko` ke folder situs Hostinger, termasuk folder `api`, `images`, dan file `config.js`.
2. Dari hPanel, buat database MySQL beserta user database. Pastikan PHP 8+ aktif dan ekstensi PDO MySQL, Fileinfo, serta Mbstring tersedia.
3. Buka phpMyAdmin dari hPanel, pilih database tadi, lalu impor `api/schema.sql`.
4. Salin `api/config.example.php` menjadi `api/config.php`. Isi host, nama database, user, dan kata sandi database sesuai informasi Hostinger. Ganti `setup_token` dengan token acak panjang yang hanya kamu simpan. Jangan bagikan token atau kata sandi ini. `api/config.php` hanya untuk konfigurasi lokal/server dan diabaikan oleh Git; commit `api/config.example.php`, bukan file konfigurasi aslinya.
5. Aktifkan SSL/HTTPS untuk domain.
6. Buka `https://domainmu/admin.html`. Buat akun admin pertama menggunakan token setup, lalu masuk.
7. Tekan **Muat katalog awal** untuk menyalin produk Azlan yang sudah ada ke database. Setelah impor berhasil, hapus nilai `setup_token` dari `api/config.php`; endpoint setup pertama akan nonaktif, sedangkan login dan katalog tetap berjalan.

Folder `uploads` dibuat saat gambar produk pertama diunggah. Jika unggah gambar gagal, pastikan PHP di Hostinger dapat menulis ke folder situs.

## Mengelola produk

Buka `https://domainmu/admin.html`, lalu masuk menggunakan akun admin. Panel ini dapat menambah, mengedit, dan menghapus produk, mengatur varian/harga, mengunggah foto, memberi label favorit, serta menerapkan diskon 0–90%. Perubahan tersimpan ke database dan langsung dipakai oleh katalog customer.

Masukkan harga normal untuk setiap varian secara terpisah. Harga utama pada kartu katalog otomatis memakai varian termurah. Diskon berlaku untuk setiap varian dan panel admin menampilkan simulasi harga setelah diskon. Subtotal keranjang dan pesan WhatsApp mengikuti harga diskon; harga final tetap dikonfirmasi toko.

Jangan mengunggah `api/config.php` ke tempat publik lain atau memasukkan kredensial database ke file JavaScript. File konfigurasi dilindungi aturan `.htaccess` di folder `api`.
