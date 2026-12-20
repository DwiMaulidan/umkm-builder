import { useEffect, useState } from "react";
import { apiRequest } from "../services/api";
import { useAuth } from "../context/AuthContext";
import {
  Building2,
  MapPin,
  Store,
  Users,
  Bell,
  Workflow,
  Shield,
  Mail,
  Phone,
  Clock,
  Utensils,
  Download,
  Upload,
  Check,
  X,
  Edit3,
  UserPlus,
  Cloud,
  CalendarDays,
  Receipt,
  QrCode,
  ChevronDown,
  Settings,
  Save,
  Lock,
  MessageCircle,
  Trash2,
} from "lucide-react";

const tabs = [
  { id: "profil", label: "Profil Bisnis", icon: Building2 },
  { id: "staf", label: "Pengguna & Staf", icon: Users },
  { id: "notifikasi", label: "Notifikasi & Pesan", icon: Bell },
  { id: "workflow", label: "Preferensi Workflow", icon: Workflow },
  { id: "keamanan", label: "Keamanan Akun", icon: Shield },
];

const initialBusiness = {
  name: "",
  category: "",
  nib: "",
  npwp: "",
  description: "",
  address: "",
  phone: "",
  weekdayOpen: "",
  weekdayClose: "",
  weekendOpen: "",
  weekendClose: "",
  receiptHeader: "",
  receiptFooter: "",
};

function Toggle({ checked, onChange }) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      aria-pressed={checked}
      className={`relative h-6 w-11 rounded-full transition-colors ${
        checked ? "bg-teal-700" : "bg-slate-300"
      }`}
    >
      <span
        className={`absolute top-1 h-4 w-4 rounded-full bg-white shadow transition-all ${
          checked ? "left-6" : "left-1"
        }`}
      />
    </button>
  );
}

function Field({ label, value, onChange, placeholder, type = "text" }) {
  return (
    <label className="block min-w-0">
      <span className="mb-1.5 block text-xs font-semibold text-slate-700">
        {label}
      </span>
      <input
        type={type}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        className="w-full rounded-md border border-transparent bg-[#eef3ff] px-3 py-2.5 text-sm text-slate-800 outline-none transition focus:border-teal-500 focus:bg-white focus:ring-2 focus:ring-teal-100"
      />
    </label>
  );
}

function SectionTitle({ icon: Icon, title, subtitle, badge }) {
  return (
    <div className="mb-5 flex items-start justify-between gap-3">
      <div className="flex items-start gap-3">
        <div className="rounded-md bg-blue-100 p-2 text-teal-800">
          <Icon size={19} />
        </div>
        <div>
          <h2 className="text-base font-bold text-slate-900">{title}</h2>
          <p className="text-xs text-slate-500">{subtitle}</p>
        </div>
      </div>
      {badge && (
        <span className="shrink-0 rounded-full bg-blue-50 px-3 py-1 text-[10px] font-bold text-teal-800">
          {badge}
        </span>
      )}
    </div>
  );
}

function SettingCard({ children, className = "" }) {
  return (
    <section className={`rounded-lg border border-slate-100 bg-white p-5 shadow-sm sm:p-6 ${className}`}>
      {children}
    </section>
  );
}

export default function SettingsPage() {
  const { user, business: authBusiness, refreshProfile } = useAuth();

  const [activeTab, setActiveTab] = useState("profil");
  const [business, setBusiness] = useState(initialBusiness);
  const [savedBusiness, setSavedBusiness] = useState(initialBusiness);
  const [businessLoading, setBusinessLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [staff, setStaff] = useState([]);
  const [staffLoading, setStaffLoading] = useState(true);
  const [staffError, setStaffError] = useState("");
  const [acceptOrders, setAcceptOrders] = useState(true);
  const [qris, setQris] = useState(true);
  const [notifications, setNotifications] = useState({
    orders: true,
    stock: true,
    payments: true,
    whatsapp: true,
    email: false,
  });
  const [workflow, setWorkflow] = useState({
    autoStock: true,
    autoReport: false,
    autoInvoice: true,
  });
  const [savedNotifications, setSavedNotifications] = useState({
  orders: true,
  stock: true,
  payments: true,
  whatsapp: true,
  email: false,
});

const [savedWorkflow, setSavedWorkflow] = useState({
  autoStock: true,
  autoReport: false,
  autoInvoice: true,
});

const [currentPassword, setCurrentPassword] = useState("");
const [newPassword, setNewPassword] = useState("");
const [confirmPassword, setConfirmPassword] = useState("");
const [passwordSaving, setPasswordSaving] = useState(false);

const [settingsLoading, setSettingsLoading] = useState(true);
  const [security, setSecurity] = useState({
    twoFactor: false,
    loginAlert: true,
  });
  const [showStaffForm, setShowStaffForm] = useState(false);
  const [newStaffName, setNewStaffName] = useState("");
  const [newStaffRole, setNewStaffRole] = useState("Kasir");
  const [message, setMessage] = useState("");
  const [messageError, setMessageError] = useState(false);

  // Mengambil profil bisnis dari backend
  useEffect(() => {
    let mounted = true;

    const loadBusiness = async () => {
      try {
        setBusinessLoading(true);

        const data = await apiRequest("/business");

        if (!mounted) return;

        const businessData = {
          ...initialBusiness,
          name: data.business.name || "",
          address: data.business.address || "",
          phone: data.business.phone || "",
        };

        setBusiness(businessData);
        setSavedBusiness(businessData);
      } catch (error) {
        if (mounted) {
          setMessage(error.message || "Gagal mengambil profil bisnis");
          setMessageError(true);
        }
      } finally {
        if (mounted) setBusinessLoading(false);
      }
    };

    loadBusiness();

    return () => {
      mounted = false;
    };
  }, []);

  const updateBusiness = (key, value) => {
    setBusiness((prev) => ({ ...prev, [key]: value }));
  };

  useEffect(() => {
  let mounted = true;

  const loadMembers = async () => {
    try {
      setStaffLoading(true);
      setStaffError("");

      const data = await apiRequest("/business/members");

      if (!mounted) return;

      const mappedMembers = (data.members || []).map((member) => {
        const name = member.name || "Tanpa nama";

        return {
          id: member.membership_id,
          userId: member.user_id,
          name,
          email: member.email || "",
          role: member.role || "staff",
          initials: name
            .split(/\s+/)
            .filter(Boolean)
            .map((word) => word[0])
            .join("")
            .slice(0, 2)
            .toUpperCase(),
          color:
            member.role === "owner"
              ? "bg-teal-100 text-teal-800"
              : member.role === "admin"
                ? "bg-orange-100 text-orange-800"
                : "bg-indigo-100 text-indigo-800",
        };
      });

      setStaff(mappedMembers);
    } catch (error) {
      console.error("Gagal mengambil anggota bisnis:", error);

      if (mounted) {
        setStaffError(error.message || "Gagal memuat anggota bisnis");
      }
    } finally {
      if (mounted) {
        setStaffLoading(false);
      }
    }
  };

  loadMembers();

  return () => {
    mounted = false;
  };
}, []);

// Mengambil preferensi notifikasi dan workflow
useEffect(() => {
  let mounted = true;

  const loadSettings = async () => {
    try {
      setSettingsLoading(true);

      const data = await apiRequest("/business/settings");

      if (!mounted) return;

      const loadedNotifications = {
        ...savedNotifications,
        ...data.settings.notifications,
      };

      const loadedWorkflow = {
        ...savedWorkflow,
        ...data.settings.workflow,
      };

      setNotifications(loadedNotifications);
      setSavedNotifications(loadedNotifications);

      setWorkflow(loadedWorkflow);
      setSavedWorkflow(loadedWorkflow);
    } catch (error) {
      console.error("Gagal mengambil pengaturan bisnis:", error);

      if (mounted) {
        setMessage(error.message || "Gagal memuat pengaturan bisnis");
        setMessageError(true);
      }
    } finally {
      if (mounted) setSettingsLoading(false);
    }
  };

  loadSettings();

  return () => {
    mounted = false;
  };
}, []);

  // Menyimpan profil dan preferensi bisnis
const saveChanges = async () => {
  try {
    setSaving(true);
    setMessage("");
    setMessageError(false);

    const [businessData] = await Promise.all([
      apiRequest("/business", {
        method: "PUT",
        body: JSON.stringify({
          name: business.name,
          address: business.address,
          phone: business.phone,
        }),
      }),

      apiRequest("/business/settings", {
        method: "PUT",
        body: JSON.stringify({
          notifications,
          workflow,
        }),
      }),
    ]);

    const updatedBusiness = {
      ...business,
      name: businessData.business.name || "",
      address: businessData.business.address || "",
      phone: businessData.business.phone || "",
    };

    setBusiness(updatedBusiness);
    setSavedBusiness(updatedBusiness);

    setSavedNotifications({ ...notifications });
    setSavedWorkflow({ ...workflow });

    await refreshProfile();

    setMessage("Pengaturan bisnis berhasil disimpan!");
  } catch (error) {
    setMessage(error.message || "Gagal menyimpan pengaturan bisnis");
    setMessageError(true);
  } finally {
    setSaving(false);
  }
};

  const cancelChanges = () => {
  setBusiness({ ...savedBusiness });
  setNotifications({ ...savedNotifications });
  setWorkflow({ ...savedWorkflow });

  setMessage("Perubahan dibatalkan.");
  setMessageError(false);
};

  const addStaff = () => {
    if (!newStaffName.trim()) return;

    const initials = newStaffName
      .trim()
      .split(" ")
      .map((word) => word[0])
      .join("")
      .slice(0, 2)
      .toUpperCase();

    setStaff((prev) => [
      ...prev,
      {
        id: Date.now(),
        name: newStaffName,
        role: newStaffRole,
        access: newStaffRole === "Kasir" ? "POS" : "Operasional",
        initials,
        color: "bg-teal-100 text-teal-800",
      },
    ]);

    setNewStaffName("");
    setShowStaffForm(false);
  };

  const removeStaff = (id) => {
    setStaff((prev) => prev.filter((person) => person.id !== id));
  };

  const ToggleRow = ({ icon: Icon, title, description, checked, onChange }) => (
    <div className="flex items-center justify-between gap-4 rounded-md bg-[#eef3ff] p-3">
      <div className="flex min-w-0 items-start gap-3">
        <Icon size={18} className="mt-0.5 shrink-0 text-teal-800" />
        <div>
          <p className="text-xs font-semibold text-slate-800">{title}</p>
          <p className="text-[11px] text-slate-500">{description}</p>
        </div>
      </div>
      <Toggle checked={checked} onChange={onChange} />
    </div>
  );

  const renderProfil = () => (
    <>
      <SettingCard>
        <SectionTitle
          icon={Building2}
          title="Identitas Resmi Usaha"
          subtitle="Informasi legalitas dan identifikasi gerai Anda"
          badge="TERVERIFIKASI"
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field
            label={<>Nama Usaha / Merk Dagang <span className="text-red-500">*</span></>}
            value={business.name}
            onChange={(e) => updateBusiness("name", e.target.value)}
          />

          <label className="block">
            <span className="mb-1.5 block text-xs font-semibold text-slate-700">
              Kategori Industri / Bidang *
            </span>
            <select
              value={business.category}
              onChange={(e) => updateBusiness("category", e.target.value)}
              className="w-full rounded-md border border-transparent bg-[#eef3ff] px-3 py-2.5 text-sm outline-none focus:border-teal-500"
            >
              <option>Kuliner & Restoran Cepat Saji</option>
              <option>Fashion & Pakaian</option>
              <option>Kerajinan & Souvenir</option>
              <option>Perdagangan & Retail</option>
              <option>Jasa & Layanan</option>
              <option>Pertanian & Peternakan</option>
              <option>Lainnya</option>
            </select>
          </label>

          <Field
            label="Nomor Induk Berusaha (NIB) · Wajib UMKM"
            value={business.nib}
            onChange={(e) => updateBusiness("nib", e.target.value)}
          />

          <Field
            label="NPWP & Status Skema Pajak"
            value={business.npwp}
            onChange={(e) => updateBusiness("npwp", e.target.value)}
          />

          <div className="sm:col-span-2">
            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold text-slate-700">
                Deskripsi Singkat Gerai
              </span>
              <textarea
                rows={2}
                value={business.description}
                onChange={(e) => updateBusiness("description", e.target.value)}
                className="w-full resize-none rounded-md border border-transparent bg-[#eef3ff] px-3 py-2.5 text-sm outline-none focus:border-teal-500 focus:bg-white"
              />
              <span className="mt-1 block text-[11px] text-slate-500">
                Deskripsi akan ditampilkan pada struk digital WhatsApp dan profil katalog publik.
              </span>
            </label>
          </div>
        </div>
      </SettingCard>

      <SettingCard>
        <SectionTitle
          icon={MapPin}
          title="Lokasi & Jam Operasional"
          subtitle="Atur alamat fisik dan jam layanan aktif penerimaan pesanan"
          badge="● GERAI AKTIF"
        />

        <div className="space-y-4">
          <Field
            label="Alamat Gerai Utama"
            value={business.address}
            onChange={(e) => updateBusiness("address", e.target.value)}
          />
          <Field
            label="Telepon & WhatsApp CS Utama"
            value={business.phone}
            onChange={(e) => updateBusiness("phone", e.target.value)}
          />

          <div>
            <p className="mb-2 text-xs font-semibold text-slate-700">
              Jadwal Jam Buka Reguler
            </p>
            <div className="space-y-2 rounded-md bg-[#eef3ff] p-2">
              <div className="flex flex-wrap items-center gap-2 rounded bg-white p-2.5">
                <Clock size={15} className="text-teal-700" />
                <span className="mr-auto text-xs font-semibold text-slate-800">
                  Senin – Jumat
                </span>
                <span className="rounded bg-cyan-100 px-2 py-1 text-[10px] font-semibold text-cyan-800">
                  Hari Kerja
                </span>
                <input
                  type="time"
                  value={business.weekdayOpen}
                  onChange={(e) => updateBusiness("weekdayOpen", e.target.value)}
                  className="rounded bg-blue-50 px-2 py-1.5 text-xs"
                />
                <span className="text-xs">–</span>
                <input
                  type="time"
                  value={business.weekdayClose}
                  onChange={(e) => updateBusiness("weekdayClose", e.target.value)}
                  className="rounded bg-blue-50 px-2 py-1.5 text-xs"
                />
                <span className="text-[10px] text-slate-500">WIB</span>
                <span className="rounded-full bg-blue-100 px-2 py-1 text-[10px] font-semibold text-teal-800">
                  Aktif
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2 rounded bg-white p-2.5">
                <span className="text-base">☀️</span>
                <span className="mr-auto text-xs font-semibold text-slate-800">
                  Sabtu – Minggu
                </span>
                <span className="rounded bg-orange-100 px-2 py-1 text-[10px] font-semibold text-orange-800">
                  Akhir Pekan
                </span>
                <input
                  type="time"
                  value={business.weekendOpen}
                  onChange={(e) => updateBusiness("weekendOpen", e.target.value)}
                  className="rounded bg-blue-50 px-2 py-1.5 text-xs"
                />
                <span className="text-xs">–</span>
                <input
                  type="time"
                  value={business.weekendClose}
                  onChange={(e) => updateBusiness("weekendClose", e.target.value)}
                  className="rounded bg-blue-50 px-2 py-1.5 text-xs"
                />
                <span className="text-[10px] text-slate-500">WIB</span>
                <span className="rounded-full bg-blue-100 px-2 py-1 text-[10px] font-semibold text-teal-800">
                  Aktif
                </span>
              </div>
            </div>
          </div>

          <ToggleRow
            icon={Utensils}
            title="Status Penerimaan Pesanan Hari Ini"
            description="Jika dimatikan, pesanan baru lewat POS & WA builder otomatis dijeda sementara."
            checked={acceptOrders}
            onChange={setAcceptOrders}
          />
        </div>
      </SettingCard>

      <SettingCard>
        <SectionTitle
          icon={Receipt}
          title="Preferensi Struk & Nota Kasir"
          subtitle="Sesuaikan tampilan struk thermal 58mm / 80mm dan PDF tagihan"
        />

        <div className="space-y-4">
          <Field
            label="Header Struk (Teks Utama Atas)"
            value={business.receiptHeader}
            onChange={(e) => updateBusiness("receiptHeader", e.target.value)}
          />
          <Field
            label="Pesan Kaki Nota (Catatan Bawah Struk)"
            value={business.receiptFooter}
            onChange={(e) => updateBusiness("receiptFooter", e.target.value)}
          />
          <ToggleRow
            icon={QrCode}
            title="Cetak Otomatis QRIS Statis di Struk Kasir"
            description="Memudahkan pembeli scan pembayaran langsung di kertas struk meja."
            checked={qris}
            onChange={setQris}
          />
        </div>
      </SettingCard>
    </>
  );

  const renderStaf = () => (
  <SettingCard>
    <SectionTitle
      icon={Users}
      title="Pengguna & Hak Akses Staf"
      subtitle="Daftar anggota yang terdaftar pada bisnis ini"
      badge={`${staff.length} ANGGOTA`}
    />

    {staffLoading ? (
      <p className="py-6 text-center text-sm text-slate-500">
        Memuat anggota bisnis...
      </p>
    ) : staffError ? (
      <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">
        {staffError}
      </p>
    ) : staff.length === 0 ? (
      <p className="py-6 text-center text-sm text-slate-500">
        Belum ada anggota bisnis.
      </p>
    ) : (
      <div className="space-y-3">
        {staff.map((person) => (
          <div
            key={person.id}
            className="flex items-center gap-3 rounded-lg bg-[#eef3ff] p-3"
          >
            <div
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-bold ${person.color}`}
            >
              {person.initials}
            </div>

            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-slate-800">
                {person.name}
              </p>
              <p className="text-xs text-slate-500">
                {person.email}
              </p>
              <p className="mt-1 text-xs font-semibold capitalize text-teal-800">
                {person.role}
              </p>
            </div>
          </div>
        ))}
      </div>
    )}

    <p className="mt-4 rounded-lg bg-amber-50 p-3 text-xs text-amber-800">
      Fitur undang anggota, ubah role, dan hapus anggota belum
      tersedia. Daftar ini menampilkan data anggota dari database.
    </p>
  </SettingCard>
);

  const renderNotifikasi = () => (
    <SettingCard>
      <SectionTitle
        icon={Bell}
        title="Notifikasi & Pesan"
        subtitle="Atur pemberitahuan aktivitas bisnis dan komunikasi"
      />
      <div className="space-y-3">
        {[
          ["orders", Receipt, "Notifikasi Pesanan Baru", "Terima pemberitahuan setiap ada pesanan masuk."],
          ["stock", Store, "Peringatan Stok Menipis", "Informasi ketika stok produk mencapai batas minimum."],
          ["payments", Check, "Konfirmasi Pembayaran", "Pemberitahuan ketika pembayaran berhasil diterima."],
          ["whatsapp", MessageCircle, "Notifikasi WhatsApp", "Kirim pemberitahuan melalui WhatsApp."],
          ["email", Mail, "Notifikasi Email", "Kirim ringkasan aktivitas melalui email."],
        ].map(([key, Icon, title, description]) => (
          <ToggleRow
            key={key}
            icon={Icon}
            title={title}
            description={description}
            checked={notifications[key]}
            onChange={(value) => setNotifications((prev) => ({ ...prev, [key]: value }))}
          />
        ))}
      </div>
    </SettingCard>
  );

  const renderWorkflow = () => (
    <SettingCard>
      <SectionTitle
        icon={Workflow}
        title="Preferensi Workflow"
        subtitle="Atur otomatisasi proses operasional bisnis"
      />
      <div className="space-y-3">
        <ToggleRow
          icon={Store}
          title="Sinkronisasi Stok Otomatis"
          description="Perbarui stok produk secara otomatis setelah transaksi."
          checked={workflow.autoStock}
          onChange={(value) => setWorkflow((prev) => ({ ...prev, autoStock: value }))}
        />
        <ToggleRow
          icon={Receipt}
          title="Laporan Penjualan Otomatis"
          description="Buat ringkasan laporan penjualan secara otomatis."
          checked={workflow.autoReport}
          onChange={(value) => setWorkflow((prev) => ({ ...prev, autoReport: value }))}
        />
        <ToggleRow
          icon={Download}
          title="Pembuatan Invoice Otomatis"
          description="Buat nota tagihan ketika transaksi berhasil."
          checked={workflow.autoInvoice}
          onChange={(value) => setWorkflow((prev) => ({ ...prev, autoInvoice: value }))}
        />
      </div>
    </SettingCard>
  );

  const handleChangePassword = async () => {
  if (!currentPassword || !newPassword || !confirmPassword) {
    setMessage("Semua kolom password wajib diisi.");
    setMessageError(true);
    return;
  }

  if (newPassword.length < 8) {
    setMessage("Password baru minimal 8 karakter.");
    setMessageError(true);
    return;
  }

  if (newPassword !== confirmPassword) {
    setMessage("Konfirmasi password tidak cocok.");
    setMessageError(true);
    return;
  }

  try {
    setPasswordSaving(true);
    setMessage("");
    setMessageError(false);

    await apiRequest("/auth/password", {
      method: "PUT",
      body: JSON.stringify({
        currentPassword,
        newPassword,
      }),
    });

    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");

    setMessage("Password berhasil diperbarui!");
    setMessageError(false);
  } catch (error) {
    setMessage(error.message || "Gagal memperbarui password.");
    setMessageError(true);
  } finally {
    setPasswordSaving(false);
  }
};

  const renderKeamanan = () => (
    <SettingCard>
      <SectionTitle
        icon={Shield}
        title="Keamanan Akun"
        subtitle="Kelola perlindungan akun dan aktivitas login"
      />
      <div className="space-y-3">
        <ToggleRow
          icon={Lock}
          title="Autentikasi Dua Faktor (2FA)"
          description="Tambahkan lapisan keamanan saat masuk ke akun."
          checked={security.twoFactor}
          onChange={(value) => setSecurity((prev) => ({ ...prev, twoFactor: value }))}
        />
        <ToggleRow
          icon={Bell}
          title="Peringatan Login Baru"
          description="Terima notifikasi ketika akun login dari perangkat baru."
          checked={security.loginAlert}
          onChange={(value) => setSecurity((prev) => ({ ...prev, loginAlert: value }))}
        />
      </div>
      <div className="mt-6 border-t border-slate-100 pt-5">
  <h3 className="mb-2 text-sm font-bold text-slate-800">
    Ganti Password
  </h3>

  <div className="grid gap-3 sm:grid-cols-2">
    <Field
  label="Password Lama"
  value={currentPassword}
  placeholder="Masukkan password saat ini"
  type="password"
  onChange={(e) => setCurrentPassword(e.target.value)}
/>

    <Field
      label="Password Baru"
      value={newPassword}
      placeholder="Minimal 8 karakter"
      type="password"
      onChange={(e) => setNewPassword(e.target.value)}
    />

    <Field
      label="Konfirmasi Password"
      value={confirmPassword}
      placeholder="Ulangi password baru"
      type="password"
      onChange={(e) => setConfirmPassword(e.target.value)}
    />
  </div>

  <button
    type="button"
    onClick={handleChangePassword}
    disabled={passwordSaving}
    className="mt-4 rounded-md bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-50"
  >
    {passwordSaving ? "Memperbarui..." : "Perbarui Password"}
  </button>

  <p className="mt-2 text-[11px] text-slate-500">
    Gunakan password minimal 8 karakter untuk menjaga keamanan akun.
  </p>
</div>
    </SettingCard>
  );

  return (
    <div className="min-h-screen bg-[#f7f8fd] text-slate-800">
    

      {/* PAGE CONTENT */}
      <main className="mx-auto max-w-[1440px] px-4 py-6 sm:px-7 lg:px-8">
        {/* TITLE AND ACTION */}
        <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="mb-2 text-xs text-slate-500">
              Pengaturan <span className="mx-1">›</span>{" "}
              <span className="font-semibold text-teal-800">Profil Bisnis & Operasional</span>
            </p>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Pengaturan Sistem
            </h1>
            <p className="mt-1 max-w-md text-sm leading-5 text-slate-500">
              Konfigurasi identitas profil usaha, hak akses karyawan, preferensi operasional, dan keamanan akun.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={cancelChanges}
              className="flex items-center gap-2 rounded-md bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50"
            >
              <X size={15} /> Batal
            </button>
            <button
              onClick={saveChanges}
              disabled={saving || businessLoading || settingsLoading}
              className="flex items-center gap-2 rounded-md bg-teal-700 px-4 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Check size={16} />
              {saving
                ? "Menyimpan..."
                : businessLoading || settingsLoading
                  ? "Memuat..."
                  : "Simpan Perubahan"}
            </button>
          </div>
        </div>

        {message && (
          <div
            className={`mb-4 flex items-center gap-2 rounded-md border px-4 py-3 text-sm ${
              messageError
                ? "border-red-200 bg-red-50 text-red-700"
                : "border-teal-200 bg-teal-50 text-teal-800"
            }`}
          >
            {messageError ? <X size={16} /> : <Check size={16} />}
            {message}
          </div>
        )}

        {/* TABS */}
        <div className="mb-6 flex gap-2 overflow-x-auto pb-1">
          {tabs.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setActiveTab(id)}
              className={`flex shrink-0 items-center gap-2 rounded-md px-4 py-2.5 text-xs font-semibold transition ${
                activeTab === id
                  ? "bg-teal-700 text-white shadow-sm"
                  : "border border-slate-100 bg-white text-slate-600 hover:bg-teal-50"
              }`}
            >
              <Icon size={15} />
              {label}
              {id === "staf" && (
                <span className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                  activeTab === id ? "bg-white/20 text-white" : "bg-blue-100 text-blue-800"
                }`}>
                  {staff.length}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* MAIN GRID */}
        <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_280px]">
          <div className="min-w-0 space-y-5">
            {activeTab === "profil" && renderProfil()}
            {activeTab === "staf" && renderStaf()}
            {activeTab === "notifikasi" && renderNotifikasi()}
            {activeTab === "workflow" && renderWorkflow()}
            {activeTab === "keamanan" && renderKeamanan()}
          </div>

          {/* RIGHT SIDEBAR */}
          <aside className="space-y-5">
            <SettingCard>
              <div className="mb-4 flex items-center justify-between">
                <h3 className="text-[11px] font-bold uppercase tracking-wide text-slate-600">
                  Pemilik Akun Utama
                </h3>
                <span className="rounded-full bg-teal-100 px-2 py-1 text-[10px] font-bold text-teal-800">
                  Super Admin
                </span>
              </div>

              <div className="mb-4 flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-orange-100 text-lg font-bold text-orange-800">
                  {user?.name?.charAt(0)?.toUpperCase() || "U"}
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">{user?.name || "Pengguna"}</h3>
                  <p className="text-xs text-slate-500">{user?.role || "Anggota"} UMKM Builder</p>
                </div>
              </div>

              <div className="space-y-2 rounded-md bg-[#eef3ff] p-3 text-xs">
                <div className="flex items-center gap-2">
                  <Mail size={14} className="text-teal-800" />
                  <span className="break-all">{user?.email || "-"}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Phone size={14} className="text-teal-800" />
                  <span>{business.phone || "Belum diisi"}</span>
                </div>
              </div>

              <button
                onClick={() => alert("Fitur edit profil pribadi akan dihubungkan ke backend.")}
                className="mt-3 w-full rounded-md bg-blue-100 py-2.5 text-xs font-semibold text-blue-900 hover:bg-blue-200"
              >
                Edit Profil Pribadi
              </button>
            </SettingCard>

            <SettingCard>
  <div className="mb-4 flex items-center justify-between">
    <div>
      <h3 className="font-bold text-slate-900">
        Hak Akses Staf
      </h3>
      <p className="text-xs text-slate-500">
        {staff.length} Anggota Bisnis
      </p>
    </div>
    <Users size={17} className="text-teal-800" />
  </div>

  {staffLoading ? (
    <p className="py-3 text-xs text-slate-500">
      Memuat anggota...
    </p>
  ) : staffError ? (
    <p className="py-3 text-xs text-red-600">
      Gagal memuat anggota.
    </p>
  ) : staff.length === 0 ? (
    <p className="py-3 text-xs text-slate-500">
      Belum ada anggota bisnis.
    </p>
  ) : (
    <div className="space-y-2">
      {staff.slice(0, 3).map((person) => (
        <div
          key={person.id}
          className="flex items-center gap-2 rounded-md bg-[#eef3ff] p-2"
        >
          <div
            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${person.color}`}
          >
            {person.initials}
          </div>

          <div className="min-w-0 flex-1">
            <p className="truncate text-[11px] font-bold">
              {person.name}
            </p>
            <p className="truncate text-[10px] capitalize text-slate-500">
              {person.role}
            </p>
          </div>
        </div>
      ))}
    </div>
  )}

  <button
    onClick={() => setActiveTab("staf")}
    className="mt-3 w-full rounded-md bg-teal-700 py-2.5 text-xs font-semibold text-white hover:bg-teal-800"
  >
    Lihat Semua Anggota
  </button>
</SettingCard>

            <SettingCard>
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Cloud size={18} className="text-teal-800" />
                  <h3 className="font-bold text-slate-900">Cadangan Data</h3>
                </div>
                <span className="h-2 w-2 rounded-full bg-teal-700" />
              </div>

              <div className="flex items-center justify-between rounded-md bg-[#eef3ff] p-2.5 text-xs">
                <span className="text-slate-600">Sinkronisasi Cloud:</span>
                <span className="font-semibold text-slate-800">2 menit lalu</span>
              </div>

              <p className="my-3 text-[11px] leading-4 text-slate-600">
                Unduh salinan riwayat transaksi, buku kas, resep dapur, dan daftar pelanggan dalam format aman (.JSON / .CSV) untuk arsip pembukuan mandiri.
              </p>

              <button
                onClick={() => {
                  const backup = {
                    business,
                    staff,
                    acceptOrders,
                    qris,
                    notifications,
                    workflow,
                    security,
                    exportedAt: new Date().toISOString(),
                  };
                  const blob = new Blob(
                    [JSON.stringify(backup, null, 2)],
                    { type: "application/json" }
                  );
                  const url = URL.createObjectURL(blob);
                  const link = document.createElement("a");
                  link.href = url;
                  link.download = "umkm-builder-backup.json";
                  link.click();
                  URL.revokeObjectURL(url);
                }}
                className="flex w-full items-center justify-center gap-2 rounded-md bg-blue-100 py-2.5 text-xs font-semibold text-blue-900 hover:bg-blue-200"
              >
                <Download size={14} /> Unduh Draf Cadangan
              </button>
            </SettingCard>
          </aside>
        </div>
      </main>
    </div>
  );
}
