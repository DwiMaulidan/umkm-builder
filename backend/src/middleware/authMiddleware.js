const supabase = require("../config/supabase");
const pool = require("../config/database");

const authenticateToken = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        message: "Token tidak ditemukan",
      });
    }

    const token = authHeader.split(" ")[1];

    // 1. Verifikasi access token melalui Supabase Auth
    const {
      data: { user: authUser },
      error: authError,
    } = await supabase.auth.getUser(token);

    if (authError || !authUser) {
      return res.status(401).json({
        message: "Token tidak valid atau sudah kedaluwarsa",
      });
    }

    // 2. Cari user dan keanggotaan bisnis
    const requestedBusinessId = req.headers["x-business-id"];

    let query = `
      SELECT
        u.id AS user_id,
        bm.business_id,
        bm.role,
        u.name,
        u.email,
        b.name AS business_name
      FROM public.users u
      JOIN public.business_members bm
        ON bm.user_id = u.id
      JOIN public.businesses b
        ON b.id = bm.business_id
      WHERE u.auth_user_id = $1
    `;

    const params = [authUser.id];

    // Jika frontend memilih bisnis tertentu, periksa aksesnya
    if (requestedBusinessId) {
      query += ` AND bm.business_id = $2`;
      params.push(requestedBusinessId);
    }

    query += ` ORDER BY bm.id ASC LIMIT 1`;

    const result = await pool.query(query, params);

    if (result.rows.length === 0) {
      return res.status(403).json({
        message: "Akun tidak memiliki akses ke bisnis ini",
      });
    }

    // 3. Pertahankan struktur req.user untuk controller lama
    const membership = result.rows[0];

    req.user = {
      userId: membership.user_id,
      businessId: membership.business_id,
      role: membership.role,
      name: membership.name,
      email: membership.email,
      businessName: membership.business_name,
      authUserId: authUser.id,
    };

    next();
  } catch (error) {
    console.error("Authentication error:", error);

    return res.status(500).json({
      message: "Terjadi kesalahan autentikasi",
    });
  }
};

module.exports = authenticateToken;
