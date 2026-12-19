# API Pelanggan

Semua endpoint memerlukan header `Authorization: Bearer <access token Supabase>`.
`business_id` selalu diambil dari keanggotaan bisnis yang diverifikasi di
`authMiddleware` (tabel `business_members`), bukan dari body atau query.

| Method | Endpoint | Role | Keterangan |
|---|---|---|---|
| GET | `/api/customers?search=` | semua anggota | Daftar pelanggan + statistik. `search` mencari nama, telepon, atau email. Maksimal 1000 baris. |
| GET | `/api/customers/:id` | semua anggota | Detail + statistik + produk favorit + 10 transaksi terakhir. |
| POST | `/api/customers` | owner, admin | Tambah pelanggan. |
| PUT | `/api/customers/:id` | owner, admin | Ubah pelanggan. Field yang tidak dikirim tidak berubah. Kirim `""` untuk mengosongkan telepon, email, atau alamat. |
| DELETE | `/api/customers/:id` | owner, admin | Hapus pelanggan. Ditolak (409) bila sudah punya transaksi. |

## Body (POST dan PUT)

| Field | Wajib | Aturan |
|---|---|---|
| `name` | ya (POST) | teks, maksimal 150 karakter |
| `phone` | tidak | angka, spasi, `+`, `-`, `(`, `)`, maksimal 30 karakter |
| `email` | tidak | format email valid, maksimal 150 karakter |
| `address` | tidak | teks, maksimal 500 karakter |

## Statistik

Dihitung dari tabel `transactions` dan `transaction_items`, tanpa kolom baru di `customers`:

- `transaction_count`: jumlah transaksi pelanggan
- `total_spent`: jumlah `total_amount` seluruh transaksi
- `last_transaction_at`: waktu transaksi terakhir (`null` bila belum ada)
- `favorite_product` (hanya di detail): produk dengan total kuantitas terbanyak

## Kode respons

| Kode | Arti |
|---|---|
| 200 / 201 | Berhasil |
| 400 | Input tidak valid, atau ID bukan angka |
| 401 | Token tidak ada atau tidak valid |
| 403 | Role tidak diizinkan |
| 404 | Pelanggan tidak ada di bisnis ini |
| 409 | Pelanggan punya riwayat transaksi, tidak bisa dihapus |
| 500 | Kesalahan server |
