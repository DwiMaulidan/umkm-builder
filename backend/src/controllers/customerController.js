const pool = require("../config/database");

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_PATTERN = /^[0-9+()\-\s]+$/;

const MAX_NAME = 150;
const MAX_PHONE = 30;
const MAX_EMAIL = 150;
const MAX_ADDRESS = 500;
const MAX_LIST = 1000;

const badRequest = (message) =>
  Object.assign(new Error(message), { status: 400 });

// Teks opsional: undefined -> pakai nilai lama, ""/null -> kosongkan
const optionalText = (incoming, fallback, label, maxLength) => {
  const value = incoming === undefined ? fallback : incoming;

  if (value === null || value === undefined) return null;

  if (typeof value !== "string") {
    throw badRequest(`${label} harus berupa teks`);
  }

  const trimmed = value.trim();

  if (!trimmed) return null;

  if (trimmed.length > maxLength) {
    throw badRequest(`${label} maksimal ${maxLength} karakter`);
  }

  return trimmed;
};

// Validasi dan normalisasi input pelanggan.
// existing diisi saat update, supaya field yang tidak dikirim tidak berubah.
const buildCustomerValues = (body, existing = null) => {
  const rawName = body.name === undefined ? existing?.name : body.name;

  if (typeof rawName !== "string" || !rawName.trim()) {
    throw badRequest("Nama pelanggan wajib diisi");
  }

  const name = rawName.trim();

  if (name.length > MAX_NAME) {
    throw badRequest(`Nama pelanggan maksimal ${MAX_NAME} karakter`);
  }

  const phone = optionalText(
    body.phone,
    existing?.phone,
    "Nomor telepon",
    MAX_PHONE
  );

  if (phone && !PHONE_PATTERN.test(phone)) {
    throw badRequest(
      "Nomor telepon hanya boleh berisi angka, spasi, +, -, dan tanda kurung"
    );
  }

  const email = optionalText(
    body.email,
    existing?.email,
    "Email",
    MAX_EMAIL
  );

  if (email && !EMAIL_PATTERN.test(email)) {
    throw badRequest("Format email tidak valid");
  }

  const address = optionalText(
    body.address,
    existing?.address,
    "Alamat",
    MAX_ADDRESS
  );

  return { name, phone, email, address };
};

const escapeLike = (text) => text.replace(/[\\%_]/g, "\\$&");

const mapCustomer = (row) => ({
  id: row.id,
  name: row.name,
  phone: row.phone,
  email: row.email,
  address: row.address,
  created_at: row.created_at,
  transaction_count: Number(row.transaction_count ?? 0),
  total_spent: Number(row.total_spent ?? 0),
  last_transaction_at: row.last_transaction_at ?? null,
});

const STATS_JOIN = `
  LEFT JOIN (
    SELECT customer_id,
           COUNT(*) AS transaction_count,
           SUM(total_amount) AS total_spent,
           MAX(created_at) AS last_transaction_at
    FROM transactions
    WHERE business_id = $1 AND customer_id IS NOT NULL
    GROUP BY customer_id
  ) t ON t.customer_id = c.id
`;

const SELECT_WITH_STATS = `
  SELECT c.id, c.name, c.phone, c.email, c.address, c.created_at,
         COALESCE(t.transaction_count, 0) AS transaction_count,
         COALESCE(t.total_spent, 0) AS total_spent,
         t.last_transaction_at
  FROM customers c
  ${STATS_JOIN}
`;

const isValidId = (id) => /^\d+$/.test(String(id));

// GET /api/customers?search=
const getCustomers = async (req, res) => {
  try {
    const params = [req.user.businessId];
    let where = "WHERE c.business_id = $1";

    const search =
      typeof req.query.search === "string" ? req.query.search.trim() : "";

    if (search) {
      params.push(`%${escapeLike(search.slice(0, 100))}%`);
      where += ` AND (
        c.name ILIKE $2 ESCAPE '\\'
        OR c.phone ILIKE $2 ESCAPE '\\'
        OR c.email ILIKE $2 ESCAPE '\\'
      )`;
    }

    const result = await pool.query(
      `${SELECT_WITH_STATS}
       ${where}
       ORDER BY c.id DESC
       LIMIT ${MAX_LIST}`,
      params
    );

    return res.json({
      message: "Berhasil mengambil data pelanggan",
      customers: result.rows.map(mapCustomer),
    });
  } catch (error) {
    console.error("Get customers error:", error);
    return res.status(500).json({
      message: "Gagal mengambil data pelanggan",
    });
  }
};

// GET /api/customers/:id  (detail + statistik + riwayat transaksi)
const getCustomerById = async (req, res) => {
  const { id } = req.params;

  if (!isValidId(id)) {
    return res.status(400).json({ message: "ID pelanggan tidak valid" });
  }

  try {
    const customerResult = await pool.query(
      `${SELECT_WITH_STATS}
       WHERE c.business_id = $1 AND c.id = $2`,
      [req.user.businessId, id]
    );

    if (customerResult.rows.length === 0) {
      return res.status(404).json({ message: "Pelanggan tidak ditemukan" });
    }

    const [recent, favorite] = await Promise.all([
      pool.query(
        `SELECT id, invoice_number, total_amount, payment_method, created_at
         FROM transactions
         WHERE business_id = $1 AND customer_id = $2
         ORDER BY created_at DESC, id DESC
         LIMIT 10`,
        [req.user.businessId, id]
      ),
      pool.query(
        `SELECT p.name, SUM(ti.quantity) AS total_quantity
         FROM transaction_items ti
         JOIN transactions tr
           ON tr.id = ti.transaction_id
          AND tr.business_id = ti.business_id
         JOIN products p
           ON p.id = ti.product_id
          AND p.business_id = ti.business_id
         WHERE tr.business_id = $1 AND tr.customer_id = $2
         GROUP BY p.id, p.name
         ORDER BY total_quantity DESC, p.name ASC
         LIMIT 1`,
        [req.user.businessId, id]
      ),
    ]);

    return res.json({
      message: "Berhasil mengambil detail pelanggan",
      customer: {
        ...mapCustomer(customerResult.rows[0]),
        favorite_product: favorite.rows[0]?.name ?? null,
        recent_transactions: recent.rows.map((row) => ({
          id: row.id,
          invoice_number: row.invoice_number,
          total_amount: Number(row.total_amount),
          payment_method: row.payment_method,
          created_at: row.created_at,
        })),
      },
    });
  } catch (error) {
    console.error("Get customer error:", error);
    return res.status(500).json({
      message: "Gagal mengambil detail pelanggan",
    });
  }
};

// POST /api/customers  (owner/admin)
const createCustomer = async (req, res) => {
  try {
    const values = buildCustomerValues(req.body ?? {});

    const result = await pool.query(
      `INSERT INTO customers (business_id, name, phone, email, address)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, name, phone, email, address, created_at`,
      [
        req.user.businessId,
        values.name,
        values.phone,
        values.email,
        values.address,
      ]
    );

    return res.status(201).json({
      message: "Pelanggan berhasil ditambahkan",
      customer: mapCustomer(result.rows[0]),
    });
  } catch (error) {
    if (error.status) {
      return res.status(error.status).json({ message: error.message });
    }

    console.error("Create customer error:", error);
    return res.status(500).json({
      message: "Gagal menambahkan pelanggan",
    });
  }
};

// PUT /api/customers/:id  (owner/admin)
const updateCustomer = async (req, res) => {
  const { id } = req.params;

  if (!isValidId(id)) {
    return res.status(400).json({ message: "ID pelanggan tidak valid" });
  }

  if (!req.body || Object.keys(req.body).length === 0) {
    return res.status(400).json({ message: "Tidak ada data yang diubah" });
  }

  try {
    const existing = await pool.query(
      `SELECT id, name, phone, email, address
       FROM customers
       WHERE id = $1 AND business_id = $2`,
      [id, req.user.businessId]
    );

    if (existing.rows.length === 0) {
      return res.status(404).json({ message: "Pelanggan tidak ditemukan" });
    }

    const values = buildCustomerValues(req.body, existing.rows[0]);

    const result = await pool.query(
      `UPDATE customers
       SET name = $1, phone = $2, email = $3, address = $4
       WHERE id = $5 AND business_id = $6
       RETURNING id, name, phone, email, address, created_at`,
      [
        values.name,
        values.phone,
        values.email,
        values.address,
        id,
        req.user.businessId,
      ]
    );

    return res.json({
      message: "Pelanggan berhasil diperbarui",
      customer: mapCustomer(result.rows[0]),
    });
  } catch (error) {
    if (error.status) {
      return res.status(error.status).json({ message: error.message });
    }

    console.error("Update customer error:", error);
    return res.status(500).json({
      message: "Gagal memperbarui pelanggan",
    });
  }
};

// DELETE /api/customers/:id  (owner/admin)
// Pelanggan yang sudah punya transaksi tidak dihapus, supaya riwayat tetap utuh.
const deleteCustomer = async (req, res) => {
  const { id } = req.params;

  if (!isValidId(id)) {
    return res.status(400).json({ message: "ID pelanggan tidak valid" });
  }

  const hasTransactionsMessage =
    "Pelanggan tidak bisa dihapus karena sudah memiliki riwayat transaksi";

  try {
    const existing = await pool.query(
      `SELECT id, name FROM customers
       WHERE id = $1 AND business_id = $2`,
      [id, req.user.businessId]
    );

    if (existing.rows.length === 0) {
      return res.status(404).json({ message: "Pelanggan tidak ditemukan" });
    }

    const history = await pool.query(
      `SELECT EXISTS (
         SELECT 1 FROM transactions
         WHERE customer_id = $1 AND business_id = $2
       ) AS has_transactions`,
      [id, req.user.businessId]
    );

    if (history.rows[0].has_transactions) {
      return res.status(409).json({ message: hasTransactionsMessage });
    }

    await pool.query(
      `DELETE FROM customers WHERE id = $1 AND business_id = $2`,
      [id, req.user.businessId]
    );

    return res.json({
      message: "Pelanggan berhasil dihapus",
      customer: existing.rows[0],
    });
  } catch (error) {
    // Transaksi baru bisa masuk di antara pengecekan dan penghapusan
    if (error.code === "23503") {
      return res.status(409).json({ message: hasTransactionsMessage });
    }

    console.error("Delete customer error:", error);
    return res.status(500).json({
      message: "Gagal menghapus pelanggan",
    });
  }
};

module.exports = {
  getCustomers,
  getCustomerById,
  createCustomer,
  updateCustomer,
  deleteCustomer,
  buildCustomerValues,
};
