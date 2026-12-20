
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  UserRound,
  Mail,
  ShieldCheck,
  Store,
  LogOut,
  Building2,
  Phone,
  MapPin,
  Pencil,
  Save,
  X,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";
import { apiRequest } from "../services/api";

function Profile() {
  const { user, business, logout, refreshProfile } = useAuth();
  const navigate = useNavigate();

  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [formData, setFormData] = useState({
    name: user?.name || "",
    business_name: business?.name || "",
    address: "",
    phone: "",
  });

  // Mengambil data profil lengkap dari backend
  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const data = await apiRequest("/profile");

        const profile = data.profile;

        setFormData({
          name: profile.user_name || "",
          business_name: profile.business_name || "",
          address: profile.address || "",
          phone: profile.phone || "",
        });
      } catch (err) {
        setError(err.message || "Gagal mengambil data profil.");
      }
    };

    fetchProfile();
  }, []);

  const name = user?.name || "Pengguna";

  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase();

  const roleLabels = {
    owner: "Pemilik Usaha",
    admin: "Administrator",
    staff: "Staf",
  };

  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleEdit = () => {
    setError("");
    setSuccess("");
    setEditing(true);
  };

  const handleCancel = async () => {
    setEditing(false);
    setError("");
    setSuccess("");

    try {
      const data = await apiRequest("/profile");
      const profile = data.profile;

      setFormData({
        name: profile.user_name || "",
        business_name: profile.business_name || "",
        address: profile.address || "",
        phone: profile.phone || "",
      });
    } catch (err) {
      setError(err.message || "Gagal memuat ulang profil.");
    }
  };

  const handleSave = async (event) => {
    event.preventDefault();

    if (!formData.name.trim() || !formData.business_name.trim()) {
      setError("Nama lengkap dan nama bisnis wajib diisi.");
      return;
    }

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      await apiRequest("/profile", {
        method: "PUT",
        body: JSON.stringify({
          name: formData.name,
          business_name: formData.business_name,
          address: formData.address,
          phone: formData.phone,
        }),
      });

      await refreshProfile();

      setEditing(false);
      setSuccess("Profil berhasil diperbarui!");
    } catch (err) {
      setError(err.message || "Gagal memperbarui profil.");
    } finally {
      setSaving(false);
    }
  };

  async function handleLogout() {
    try {
      setLoggingOut(true);
      setError("");

      await logout();
      navigate("/login", { replace: true });
    } catch (err) {
      setError(err.message || "Gagal logout.");
      setLoggingOut(false);
    }
  }

  const cardStyle = {
    background: "var(--card-bg, #ffffff)",
    border: "1px solid var(--border-color, #e5e7eb)",
    borderRadius: "12px",
    padding: "22px",
    marginBottom: "20px",
  };

  const infoStyle = {
    display: "flex",
    alignItems: "center",
    gap: "14px",
    padding: "16px 0",
    borderBottom: "1px solid var(--border-color, #eeeeee)",
  };

  const inputStyle = {
    width: "100%",
    boxSizing: "border-box",
    padding: "11px 12px",
    marginTop: "7px",
    border: "1px solid #d1d5db",
    borderRadius: "8px",
    fontSize: "14px",
    outline: "none",
  };

  const labelStyle = {
    display: "block",
    fontSize: "13px",
    fontWeight: 600,
    marginBottom: "14px",
  };

  return (
    <div style={{ maxWidth: "900px", margin: "0 auto" }}>
      <div
        style={{
          marginBottom: "24px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: "12px",
          flexWrap: "wrap",
        }}
      >
        <div>
          <h1 style={{ marginBottom: "6px" }}>Profil Saya</h1>
          <p style={{ color: "#6b7280", margin: 0 }}>
            Informasi akun dan bisnis yang sedang digunakan.
          </p>
        </div>

        {!editing && (
          <button
            onClick={handleEdit}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              padding: "11px 16px",
              background: "#4f46e5",
              color: "#ffffff",
              border: "none",
              borderRadius: "8px",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            <Pencil size={16} />
            Edit Profil
          </button>
        )}
      </div>

      {error && (
        <div
          style={{
            padding: "12px 15px",
            marginBottom: "18px",
            borderRadius: "8px",
            background: "#fee2e2",
            color: "#b91c1c",
          }}
        >
          {error}
        </div>
      )}

      {success && (
        <div
          style={{
            padding: "12px 15px",
            marginBottom: "18px",
            borderRadius: "8px",
            background: "#dcfce7",
            color: "#166534",
          }}
        >
          {success}
        </div>
      )}

      <section style={cardStyle}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "20px",
            flexWrap: "wrap",
          }}
        >
          <div
            style={{
              width: "82px",
              height: "82px",
              borderRadius: "50%",
              background: "#e0e7ff",
              color: "#4338ca",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "26px",
              fontWeight: 700,
            }}
          >
            {initials}
          </div>

          <div>
            <h2 style={{ margin: "0 0 6px" }}>{name}</h2>
            <p style={{ color: "#6b7280", margin: "0 0 10px" }}>
              {user?.email || "-"}
            </p>
            <span
              style={{
                background: "#dcfce7",
                color: "#166534",
                padding: "5px 11px",
                borderRadius: "20px",
                fontSize: "12px",
                fontWeight: 600,
              }}
            >
              Akun Aktif
            </span>
          </div>
        </div>
      </section>

      {editing ? (
        <form onSubmit={handleSave}>
          <section style={cardStyle}>
            <h3 style={{ marginTop: 0 }}>Edit Informasi Pribadi</h3>

            <label style={labelStyle}>
              Nama Lengkap
              <input
                style={inputStyle}
                name="name"
                value={formData.name}
                onChange={handleChange}
                required
              />
            </label>

            <label style={labelStyle}>
              Alamat Email
              <input
                style={{ ...inputStyle, background: "#f3f4f6" }}
                value={user?.email || ""}
                disabled
              />
              <small style={{ color: "#6b7280" }}>
                Email tidak dapat diubah melalui halaman ini.
              </small>
            </label>

            <div>
              <ShieldCheck color="#64748b" size={17} />
              <span style={{ marginLeft: "8px", fontWeight: 600 }}>
                {roleLabels[user?.role] || user?.role || "-"}
              </span>
            </div>
          </section>

          <section style={cardStyle}>
            <h3 style={{ marginTop: 0 }}>Edit Informasi Bisnis</h3>

            <label style={labelStyle}>
              Nama Bisnis
              <input
                style={inputStyle}
                name="business_name"
                value={formData.business_name}
                onChange={handleChange}
                required
              />
            </label>

            <label style={labelStyle}>
              Alamat Bisnis
              <textarea
                style={{
                  ...inputStyle,
                  minHeight: "90px",
                  resize: "vertical",
                }}
                name="address"
                value={formData.address}
                onChange={handleChange}
                placeholder="Masukkan alamat bisnis"
              />
            </label>

            <label style={labelStyle}>
              Nomor Telepon
              <input
                style={inputStyle}
                name="phone"
                type="tel"
                value={formData.phone}
                onChange={handleChange}
                placeholder="Masukkan nomor telepon"
              />
            </label>

            <div style={{ color: "#6b7280", fontSize: "13px" }}>
              <Building2 size={16} style={{ verticalAlign: "middle" }} />
              <span style={{ marginLeft: "8px" }}>
                ID Bisnis: {business?.id || "-"}
              </span>
            </div>
          </section>

          <div
            style={{
              display: "flex",
              gap: "10px",
              flexWrap: "wrap",
              marginBottom: "20px",
            }}
          >
            <button
              type="submit"
              disabled={saving}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                padding: "11px 18px",
                border: "none",
                borderRadius: "8px",
                background: "#16a34a",
                color: "#ffffff",
                fontWeight: 600,
                cursor: saving ? "not-allowed" : "pointer",
                opacity: saving ? 0.7 : 1,
              }}
            >
              <Save size={17} />
              {saving ? "Menyimpan..." : "Simpan Perubahan"}
            </button>

            <button
              type="button"
              onClick={handleCancel}
              disabled={saving}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                padding: "11px 18px",
                border: "1px solid #d1d5db",
                borderRadius: "8px",
                background: "#ffffff",
                color: "#374151",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              <X size={17} />
              Batal
            </button>
          </div>
        </form>
      ) : (
        <>
          <section style={cardStyle}>
            <h3 style={{ marginTop: 0 }}>Informasi Pribadi</h3>

            <div style={infoStyle}>
              <UserRound color="#64748b" />
              <div>
                <small style={{ color: "#6b7280" }}>Nama Lengkap</small>
                <div style={{ fontWeight: 600 }}>{name}</div>
              </div>
            </div>

            <div style={infoStyle}>
              <Mail color="#64748b" />
              <div>
                <small style={{ color: "#6b7280" }}>Alamat Email</small>
                <div style={{ fontWeight: 600 }}>
                  {user?.email || "-"}
                </div>
              </div>
            </div>

            <div style={{ ...infoStyle, borderBottom: "none" }}>
              <ShieldCheck color="#64748b" />
              <div>
                <small style={{ color: "#6b7280" }}>Hak Akses</small>
                <div style={{ fontWeight: 600 }}>
                  {roleLabels[user?.role] || user?.role || "-"}
                </div>
              </div>
            </div>
          </section>

          <section style={cardStyle}>
            <h3 style={{ marginTop: 0 }}>Informasi Bisnis</h3>

            <div style={infoStyle}>
              <Store color="#64748b" />
              <div>
                <small style={{ color: "#6b7280" }}>Nama Bisnis</small>
                <div style={{ fontWeight: 600 }}>
                  {business?.name || "-"}
                </div>
              </div>
            </div>

            <div style={infoStyle}>
              <MapPin color="#64748b" />
              <div>
                <small style={{ color: "#6b7280" }}>Alamat Bisnis</small>
                <div style={{ fontWeight: 600 }}>
                  {formData.address || "-"}
                </div>
              </div>
            </div>

            <div style={infoStyle}>
              <Phone color="#64748b" />
              <div>
                <small style={{ color: "#6b7280" }}>Nomor Telepon</small>
                <div style={{ fontWeight: 600 }}>
                  {formData.phone || "-"}
                </div>
              </div>
            </div>

            <div style={{ ...infoStyle, borderBottom: "none" }}>
              <Building2 color="#64748b" />
              <div>
                <small style={{ color: "#6b7280" }}>ID Bisnis</small>
                <div style={{ fontWeight: 600 }}>
                  {business?.id || "-"}
                </div>
              </div>
            </div>
          </section>
        </>
      )}

      <section style={cardStyle}>
        <h3 style={{ marginTop: 0 }}>Pengaturan Akun</h3>

        <p style={{ color: "#6b7280", fontSize: "14px" }}>
          Keluar dari akun UMKM-Builder pada perangkat ini.
        </p>

        <button
          onClick={handleLogout}
          disabled={loggingOut || saving}
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: "9px",
            padding: "11px 18px",
            border: "none",
            borderRadius: "8px",
            background: "#dc2626",
            color: "#ffffff",
            fontWeight: 600,
            cursor: loggingOut ? "not-allowed" : "pointer",
            opacity: loggingOut ? 0.7 : 1,
          }}
        >
          <LogOut size={17} />
          {loggingOut ? "Sedang keluar..." : "Logout"}
        </button>
      </section>
    </div>
  );
}

export default Profile;
