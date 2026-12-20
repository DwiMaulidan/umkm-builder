
const pool = require("../config/database");

// GET /api/profile
const getProfile = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT
        u.id AS user_id,
        u.name AS user_name,
        u.email,
        bm.role,
        b.id AS business_id,
        b.name AS business_name,
        b.address,
        b.phone
       FROM public.users u
       JOIN public.business_members bm ON bm.user_id = u.id
       JOIN public.businesses b ON b.id = bm.business_id
       WHERE u.id = $1 AND b.id = $2`,
      [req.user.userId, req.user.businessId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: "Profil tidak ditemukan",
      });
    }

    return res.json({
      message: "Profil berhasil diambil",
      profile: result.rows[0],
    });
  } catch (error) {
    console.error("Get profile error:", error);

    return res.status(500).json({
      message: "Gagal mengambil profil",
    });
  }
};

// PUT /api/profile
const updateProfile = async (req, res) => {
  const {
    name,
    business_name,
    address,
    phone,
  } = req.body;

  if (
    !name?.trim() ||
    !business_name?.trim()
  ) {
    return res.status(400).json({
      message: "Nama pengguna dan nama bisnis wajib diisi",
    });
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const userResult = await client.query(
      `UPDATE public.users
       SET name = $1
       WHERE id = $2
       RETURNING id, name, email`,
      [name.trim(), req.user.userId]
    );

    const businessResult = await client.query(
      `UPDATE public.businesses
       SET name = $1,
           address = $2,
           phone = $3
       WHERE id = $4
       RETURNING id, name, address, phone`,
      [
        business_name.trim(),
        address?.trim() || null,
        phone?.trim() || null,
        req.user.businessId,
      ]
    );

    if (
      userResult.rows.length === 0 ||
      businessResult.rows.length === 0
    ) {
      await client.query("ROLLBACK");

      return res.status(404).json({
        message: "Profil atau bisnis tidak ditemukan",
      });
    }

    await client.query("COMMIT");

    return res.json({
      message: "Profil berhasil diperbarui",
      profile: {
        ...userResult.rows[0],
        business: businessResult.rows[0],
      },
    });
  } catch (error) {
    await client.query("ROLLBACK");

    console.error("Update profile error:", error);

    return res.status(500).json({
      message: "Gagal memperbarui profil",
    });
  } finally {
    client.release();
  }
};

module.exports = {
  getProfile,
  updateProfile,
};
