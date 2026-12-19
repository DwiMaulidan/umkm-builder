# API Kategori

Semua endpoint memerlukan header `Authorization: Bearer <access token Supabase>`.
`business_id` selalu diambil dari keanggotaan bisnis yang diverifikasi di
`authMiddleware` (tabel `business_members`), bukan dari body atau query.
Semua query dibatasi ke `business_id` tersebut.

Endpoint kategori **tidak membatasi role**: semua anggota bisnis boleh
menambah, mengubah, dan menghapus kategori.

> Endpoint ini belum dipakai halaman mana pun. Form produk saat ini memakai
> kategori teks bebas (`products.category`). Kolom `products.category_id`
> adalah relasi opsional ke tabel `categories`.

| Method | Endpoint | Keterangan |
|---|---|---|
| GET | `/api/categories` | Daftar kategori bisnis, urut nama A-Z. |
| POST | `/api/categories` | Tambah kategori. |
| PUT | `/api/categories/:id` | Ubah nama kategori. |
| DELETE | `/api/categories/:id` | Hapus kategori. |

## Body (POST dan PUT)

| Field | Wajib | Aturan |
|---|---|---|
| `name` | ya | teks, maksimal 100 karakter, unik per bisnis |

Respons berisi `id`, `name`, dan `created_at`.

## Relasi dengan produk

Foreign key `products(category_id, business_id)` mengacu ke `categories(id, business_id)`,
sehingga produk tidak bisa memakai kategori milik bisnis lain.
Kategori yang masih dipakai produk tidak bisa dihapus.

## Kode respons

| Kode | Arti |
|---|---|
| 200 / 201 | Berhasil |
| 400 | Nama kosong atau lebih dari 100 karakter, atau ID bukan angka |
| 401 | Token tidak ada atau tidak valid |
| 404 | Kategori tidak ada di bisnis ini |
| 409 | Nama kategori sudah ada di bisnis ini, atau kategori masih dipakai produk (DELETE) |
| 500 | Kesalahan server |
