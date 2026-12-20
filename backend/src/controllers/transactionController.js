const pool = require("../config/database");
const { randomBytes } = require("crypto");

const getTransactions = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT
        t.id,
        t.invoice_number,
        t.total_amount,
        t.payment_method,
        t.created_at,
        c.name AS customer,
        c.phone AS customer_phone,
        c.email AS customer_email,
        COALESCE(
          STRING_AGG(p.name, ', ' ORDER BY p.name),
          '-'
        ) AS product,
        COALESCE(SUM(ti.quantity), 0)::int AS quantity
      FROM transactions t
      LEFT JOIN customers c
        ON c.id = t.customer_id
       AND c.business_id = t.business_id
      LEFT JOIN transaction_items ti
        ON ti.transaction_id = t.id
       AND ti.business_id = t.business_id
      LEFT JOIN products p
        ON p.id = ti.product_id
       AND p.business_id = ti.business_id
      WHERE t.business_id = $1
      GROUP BY t.id, c.name, c.phone, c.email
      ORDER BY t.created_at DESC, t.id DESC`,
      [req.user.businessId]
    );

    res.json({ transactions: result.rows });
  } catch (error) {
    console.error("Get transactions error:", error);
    res.status(500).json({
      message: "Gagal mengambil riwayat transaksi",
    });
  }
};

const createTransaction = async (req, res) => {
  const client = await pool.connect();

  try {
    const {
      customer,
      customerId: requestedCustomerId,
      customerPhone,
      customerEmail,
      createNewCustomer,
      productId,
      quantity,
      paymentMethod,
    } = req.body;

    const trimmedCustomer = typeof customer === "string" ? customer.trim() : "";
    if (!trimmedCustomer) {
      return res.status(400).json({ message: "Nama pelanggan harus diisi" });
    }

    const parsedQuantity = Number(quantity);
    if (!Number.isInteger(parsedQuantity) || parsedQuantity < 1) {
      return res.status(400).json({ message: "Jumlah pembelian minimal 1" });
    }

    const businessId = req.user.businessId;

    await client.query("BEGIN");

    const productResult = await client.query(
      `SELECT id, name, price, stock, is_active
       FROM products
       WHERE id = $1
         AND business_id = $2
       FOR UPDATE`,
      [productId, businessId]
    );

    if (productResult.rows.length === 0) {
      throw Object.assign(new Error("Produk tidak ditemukan"), { status: 404 });
    }

    const product = productResult.rows[0];
    if (product.is_active === false) {
      throw Object.assign(new Error("Produk sudah tidak aktif"), { status: 400 });
    }

    if (parsedQuantity > Number(product.stock)) {
      throw Object.assign(
        new Error("Jumlah pembelian melebihi stok tersedia"),
        { status: 400 }
      );
    }

    let customerId = null;

    if (requestedCustomerId) {
      const byId = await client.query(
        `SELECT id
         FROM customers
         WHERE id = $1
           AND business_id = $2
         LIMIT 1`,
        [requestedCustomerId, businessId]
      );
      if (byId.rows.length > 0) {
        customerId = byId.rows[0].id;
      }
    }

    const normalizedPhone =
      typeof customerPhone === "string" ? customerPhone.trim() : "";
    const normalizedEmail =
      typeof customerEmail === "string"
        ? customerEmail.trim().toLowerCase()
        : "";

    if (!customerId && !createNewCustomer && (normalizedPhone || normalizedEmail)) {
      const byContact = await client.query(
        `SELECT id
         FROM customers
         WHERE business_id = $1
           AND (
             ($2 <> '' AND phone = $2)
             OR ($3 <> '' AND LOWER(email) = $3)
           )
         LIMIT 1`,
        [businessId, normalizedPhone, normalizedEmail]
      );
      if (byContact.rows.length > 0) {
        customerId = byContact.rows[0].id;
      }
    }

    if (!customerId) {
      const insertedCustomer = await client.query(
        `INSERT INTO customers (business_id, name, phone, email)
         VALUES ($1, $2, $3, $4)
         RETURNING id`,
        [
          businessId,
          trimmedCustomer,
          normalizedPhone || null,
          normalizedEmail || null,
        ]
      );
      customerId = insertedCustomer.rows[0].id;
    }

    const price = Number(product.price);
    const subtotal = price * parsedQuantity;
    const invoiceNumber = `INV-${Date.now()}-${randomBytes(3).toString("hex")}`;

    const transactionResult = await client.query(
      `INSERT INTO transactions (
        business_id,
        invoice_number,
        total_amount,
        payment_method,
        customer_id
      )
      VALUES ($1, $2, $3, $4, $5)
      RETURNING id, invoice_number, total_amount, payment_method, created_at`,
      [businessId, invoiceNumber, subtotal, paymentMethod || "Cash", customerId]
    );

    const transaction = transactionResult.rows[0];

    await client.query(
      `INSERT INTO transaction_items (
        business_id,
        transaction_id,
        product_id,
        quantity,
        price,
        subtotal
      )
      VALUES ($1, $2, $3, $4, $5, $6)`,
      [
        businessId,
        transaction.id,
        product.id,
        parsedQuantity,
        price,
        subtotal,
      ]
    );

    const nextStock = Number(product.stock) - parsedQuantity;
    await client.query(
      `UPDATE products
       SET stock = $1
       WHERE id = $2
         AND business_id = $3`,
      [nextStock, product.id, businessId]
    );

    await client.query(
      `INSERT INTO stock_movements (
        business_id,
        product_id,
        movement_type,
        quantity_change,
        reference_type,
        reference_id,
        note
      )
      VALUES ($1, $2, 'OUT', $3, 'transaction', $4, $5)`,
      [
        businessId,
        product.id,
        -parsedQuantity,
        transaction.id,
        `Penjualan ${invoiceNumber}`,
      ]
    );

    await client.query("COMMIT");

    res.status(201).json({
      message: "Transaksi berhasil disimpan",
      transaction: {
        ...transaction,
        customer: trimmedCustomer,
        customer_id: customerId,
        product: product.name,
        quantity: parsedQuantity,
      },
    });
  } catch (error) {
    await client.query("ROLLBACK");
    console.error("Create transaction error:", error);
    const status = error.status || 500;
    res.status(status).json({
      message:
        status === 400 || status === 404
          ? error.message
          : "Gagal menyimpan transaksi",
    });
  } finally {
    client.release();
  }
};

module.exports = {
  getTransactions,
  createTransaction,
};