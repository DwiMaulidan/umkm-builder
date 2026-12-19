# API Produk & Stok

Semua endpoint memerlukan header `Authorization: Bearer <access token Supabase>`.
`business_id` selalu diambil dari keanggotaan bisnis yang diverifikasi di
`authMiddleware` (tabel `business_members`), bukan dari body atau query.
Semua query dibatasi ke `business_id` tersebut, sehingga bisnis lain tidak
bisa melihat, mengubah, atau menghapus produk bisnis ini.

Endpoint produk **tidak membatasi role**: semua anggota bisnis (`owner`, `admin`,
`staff`) boleh menambah, mengubah, dan menghapus produk.

| Method | Endpoint | Keterangan |
|---|---|---|
| GET | `/api/products` | Daftar produk aktif (`is_active = true`), urut dari yang terbaru. |
| GET | `/api/products/:id` | Detail satu produk. Produk nonaktif tetap bisa dibaca. |
| POST | `/api/products` | Tambah produk. Stok awal > 0 dicatat sebagai `stock_movements` tipe `IN`. |
| PUT | `/api/products/:id` | Ubah produk. Field yang tidak dikirim tidak berubah. |
| DELETE | `/api/products/:id` | Hapus produk (permanen atau nonaktifkan, lihat di bawah). |

## Field produk

| Field | Tipe | Keterangan |
|---|---|---|
| `id` | angka | |
| `name` | teks | wajib saat POST, maksimal 150 karakter |
| `category` | teks | kategori teks bebas, opsional |
| `category_id` | angka | relasi ke tabel `categories` bisnis yang sama, opsional |
| `price` | angka | tidak boleh negatif, default 0 |
| `stock` | bilangan bulat | tidak boleh negatif, default 0 |
| `unit` | teks | satuan, misalnya `pcs`, opsional |
| `min_stock` | bilangan bulat | batas stok minimum, tidak boleh negatif, default 0 |
| `created_at` | waktu | |

Teks kosong atau hanya spasi pada `category` dan `unit` disimpan sebagai `null`.
`category_id` yang bukan milik bisnis ini atau tidak ada ditolak dengan 400.

## Perubahan stok

Stok diubah lewat `PUT /api/products/:id` dengan mengirim nilai `stock` yang baru
(bukan selisih). Bila nilainya berbeda dari stok lama, server mencatat satu baris
di `stock_movements`:

- `IN` dengan catatan "Penambahan stok produk" bila stok naik
- `OUT` dengan catatan "Pengurangan stok produk" bila stok turun

Jumlah yang dicatat adalah selisihnya. Perubahan produk dan pencatatan stok
dilakukan dalam satu transaksi database, dan baris produk dikunci selama proses
supaya dua perubahan bersamaan tidak saling menimpa.

Penjualan lewat `POST /api/transactions` juga mengurangi stok dan mencatat
`stock_movements` tipe `OUT` dengan `transaction_id` (lihat dokumentasi transaksi).

## Hapus produk

`DELETE /api/products/:id` memeriksa riwayat produk di `stock_movements`,
`transaction_items`, dan `purchase_items`:

| Kondisi | Hasil | `action` di respons |
|---|---|---|
| Tidak punya riwayat apa pun | Baris dihapus permanen | `deleted` |
| Punya riwayat (stok, transaksi, atau pembelian) | `is_active` diubah menjadi `false` | `deactivated` |

Produk nonaktif tidak muncul di `GET /api/products` dan tidak bisa dijual, tetapi
riwayat stok dan transaksinya tetap utuh. Karena setiap produk dengan stok awal
sudah punya riwayat `stock_movements`, hampir semua produk akan dinonaktifkan,
bukan dihapus permanen.

Kolom `products.is_active` ditambahkan lewat
`database/migrations/2026-12-19_products_is_active.sql`.

## Kode respons

| Kode | Arti |
|---|---|
| 200 / 201 | Berhasil |
| 400 | Input tidak valid (nama kosong atau terlalu panjang, angka tidak valid atau negatif, stok bukan bilangan bulat, kategori bukan teks, `category_id` tidak valid atau bukan milik bisnis ini), atau ID bukan angka, atau tidak ada data yang diubah |
| 401 | Token tidak ada atau tidak valid |
| 404 | Produk tidak ada di bisnis ini (atau sudah nonaktif, untuk DELETE) |
| 500 | Kesalahan server |

## Catatan

- Kategori di UI saat ini berupa teks bebas (`category`). Endpoint `/api/categories` (lihat `docs/api-categories.md`)
  (tabel `categories`) tersedia di backend tetapi belum dipakai halaman mana pun.
- `GET /api/products` tidak memiliki pencarian atau paginasi.
