// Membatasi endpoint berdasarkan role anggota bisnis.
// Dipakai setelah authenticateToken, yang mengisi req.user.role
// dari tabel business_members (bukan dari input pengguna).
const requireRole = (...allowedRoles) => (req, res, next) => {
  const role = req.user?.role;

  if (!role || !allowedRoles.includes(role)) {
    return res.status(403).json({
      message: "Kamu tidak memiliki izin untuk melakukan aksi ini",
    });
  }

  next();
};

module.exports = requireRole;
