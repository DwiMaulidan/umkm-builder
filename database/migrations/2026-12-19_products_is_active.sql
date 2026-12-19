-- Migration: tambah kolom is_active pada public.products
-- Tujuan : dipakai productController (filter produk aktif, soft-delete
--          produk yang punya riwayat transaksi) dan transactionController.
-- Aman   : if not exists + default true, data lama tidak berubah.
-- Catatan: dijalankan manual di Supabase SQL Editor setelah disetujui grup.

alter table public.products
  add column if not exists is_active boolean not null default true;
