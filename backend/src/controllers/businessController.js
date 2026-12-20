const pool = require("../config/database");

// GET /api/business
const getBusinessProfile = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT id, name, address, phone, created_at
       FROM businesses
       WHERE id = $1`,
      [req.user.businessId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: "Data bisnis tidak ditemukan",
      });
    }

    return res.json({
      message: "Berhasil mengambil profil bisnis",
      business: result.rows[0],
    });
  } catch (error) {
    console.error("Get business profile error:", error);

    return res.status(500).json({
      message: "Gagal mengambil profil bisnis",
    });
  }
};

// PUT /api/business
const updateBusinessProfile = async (req, res) => {
  try {
    const { name, address, phone } = req.body;

    if (typeof name !== "string" || !name.trim()) {
      return res.status(400).json({
        message: "Nama bisnis wajib diisi",
      });
    }

    if (name.trim().length > 150) {
      return res.status(400).json({
        message: "Nama bisnis maksimal 150 karakter",
      });
    }

    if (
      address !== undefined &&
      address !== null &&
      typeof address !== "string"
    ) {
      return res.status(400).json({
        message: "Format alamat tidak valid",
      });
    }

    if (
      phone !== undefined &&
      phone !== null &&
      typeof phone !== "string"
    ) {
      return res.status(400).json({
        message: "Format nomor telepon tidak valid",
      });
    }

    const cleanPhone = phone?.trim() || null;

    if (cleanPhone && cleanPhone.length > 20) {
      return res.status(400).json({
        message: "Nomor telepon maksimal 20 karakter",
      });
    }

    const result = await pool.query(
      `UPDATE businesses
       SET name = $1,
           address = $2,
           phone = $3
       WHERE id = $4
       RETURNING id, name, address, phone, created_at`,
      [
        name.trim(),
        address?.trim() || null,
        cleanPhone,
        req.user.businessId,
      ]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: "Data bisnis tidak ditemukan",
      });
    }

    return res.json({
      message: "Profil bisnis berhasil diperbarui",
      business: result.rows[0],
    });
  } catch (error) {
    console.error("Update business profile error:", error);

    return res.status(500).json({
      message: "Gagal memperbarui profil bisnis",
    });
  }
};


// GET /api/business/members
const getBusinessMembers = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT
         bm.id AS membership_id,
         u.id AS user_id,
         u.name,
         u.email,
         bm.role
       FROM business_members bm
       JOIN users u ON u.id = bm.user_id
       WHERE bm.business_id = $1
       ORDER BY
         CASE bm.role
           WHEN 'owner' THEN 1
           WHEN 'admin' THEN 2
           ELSE 3
         END,
         u.name ASC`,
      [req.user.businessId]
    );

    return res.json({
      message: "Berhasil mengambil anggota bisnis",
      members: result.rows,
    });
  } catch (error) {
    console.error("Get business members error:", error);

    return res.status(500).json({
      message: "Gagal mengambil anggota bisnis",
    });
  }
};


// Default pengaturan bisnis
const DEFAULT_NOTIFICATIONS = {
  orders: true,
  stock: true,
  payments: true,
  whatsapp: true,
  email: false,
};

const DEFAULT_WORKFLOW_PREFERENCES = {
  autoStock: true,
  autoReport: false,
  autoInvoice: true,
};

// Validasi object pengaturan
const isValidSettings = (value, allowedKeys) => {
  if (
    !value ||
    typeof value !== "object" ||
    Array.isArray(value)
  ) {
    return false;
  }

  const keys = Object.keys(value);

  return (
    keys.length === allowedKeys.length &&
    allowedKeys.every(
      (key) =>
        Object.prototype.hasOwnProperty.call(value, key) &&
        typeof value[key] === "boolean"
    )
  );
};

// GET /api/business/settings
const getBusinessSettings = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT notifications, workflow_preferences, updated_at
       FROM business_settings
       WHERE business_id = $1`,
      [req.user.businessId]
    );

    const settings = result.rows[0] || {};

    return res.json({
      message: "Berhasil mengambil pengaturan bisnis",
      settings: {
        notifications:
          settings.notifications || DEFAULT_NOTIFICATIONS,
        workflow:
          settings.workflow_preferences ||
          DEFAULT_WORKFLOW_PREFERENCES,
        updatedAt: settings.updated_at || null,
      },
    });
  } catch (error) {
    console.error("Get business settings error:", error);

    return res.status(500).json({
      message: "Gagal mengambil pengaturan bisnis",
    });
  }
};

// PUT /api/business/settings
const updateBusinessSettings = async (req, res) => {
  try {
    const { notifications, workflow } = req.body;

    const validNotifications = isValidSettings(
      notifications,
      Object.keys(DEFAULT_NOTIFICATIONS)
    );

    const validWorkflow = isValidSettings(
      workflow,
      Object.keys(DEFAULT_WORKFLOW_PREFERENCES)
    );

    if (!validNotifications || !validWorkflow) {
      return res.status(400).json({
        message: "Format pengaturan notifikasi atau workflow tidak valid",
      });
    }

    const result = await pool.query(
      `INSERT INTO business_settings (
         business_id,
         notifications,
         workflow_preferences,
         updated_at
       )
       VALUES ($1, $2::jsonb, $3::jsonb, NOW())
       ON CONFLICT (business_id)
       DO UPDATE SET
         notifications = EXCLUDED.notifications,
         workflow_preferences = EXCLUDED.workflow_preferences,
         updated_at = NOW()
       RETURNING notifications, workflow_preferences, updated_at`,
      [
        req.user.businessId,
        JSON.stringify(notifications),
        JSON.stringify(workflow),
      ]
    );

    return res.json({
      message: "Pengaturan bisnis berhasil disimpan",
      settings: {
        notifications: result.rows[0].notifications,
        workflow: result.rows[0].workflow_preferences,
        updatedAt: result.rows[0].updated_at,
      },
    });
  } catch (error) {
    console.error("Update business settings error:", error);

    return res.status(500).json({
      message: "Gagal menyimpan pengaturan bisnis",
    });
  }
};

module.exports = {
  getBusinessProfile,
  updateBusinessProfile,
  getBusinessMembers,
  getBusinessSettings,
  updateBusinessSettings,
};