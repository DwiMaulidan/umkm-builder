import { useEffect, useMemo, useState } from "react";
import {
  Users,
  Tag,
  ReceiptText,
  Search,
  Plus,
  Megaphone,
  MessageCircle,
  Filter,
  History,
  X,
  UserPlus,
  Pencil,
  Trash2,
} from "lucide-react";
import { apiRequest } from "../services/api";
import { useAuth } from "../context/AuthContext";
import "./Customers.css";

const LOYAL_MIN_TRANSACTIONS = 5;
const FILTERS = ["Semua", "Pelanggan Setia", "Pelanggan Baru"];
const EMPTY_FORM = { name: "", phone: "", email: "", address: "" };

const formatRupiah = (value) =>
  "Rp" + Number(value || 0).toLocaleString("id-ID");

const formatDateTime = (value) =>
  value
    ? new Date(value).toLocaleString("id-ID", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "Belum ada";

const getInitials = (name) =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join("");

// Nomor yang diawali 0 diubah ke format internasional untuk link wa.me
const toWhatsAppNumber = (phone) => {
  const digits = phone.replace(/\D/g, "");
  return digits.startsWith("0") ? `62${digits.slice(1)}` : digits;
};

function Customers() {
  const { user, business } = useAuth();
  const canManage = user?.role === "owner" || user?.role === "admin";

  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const [selectedId, setSelectedId] = useState(null);
  const [detail, setDetail] = useState(null); // { id, data, error }

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("Semua");
  const [sort, setSort] = useState("transactions");

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  // Daftar pelanggan (pencarian dikirim ke backend dengan jeda singkat)
  useEffect(() => {
    let ignore = false;

    const timer = setTimeout(
      async () => {
        try {
          const query = search.trim()
            ? `?search=${encodeURIComponent(search.trim())}`
            : "";
          const data = await apiRequest(`/customers${query}`);

          if (ignore) return;
          setCustomers(data.customers || []);
          setError("");
        } catch (err) {
          if (!ignore) setError(err.message);
        } finally {
          if (!ignore) setLoading(false);
        }
      },
      search ? 300 : 0
    );

    return () => {
      ignore = true;
      clearTimeout(timer);
    };
  }, [search, reloadKey]);

  const filteredCustomers = useMemo(() => {
    const result = customers.filter((customer) => {
      if (filter === "Pelanggan Setia") {
        return customer.transaction_count > LOYAL_MIN_TRANSACTIONS;
      }
      if (filter === "Pelanggan Baru") {
        return customer.transaction_count <= LOYAL_MIN_TRANSACTIONS;
      }
      return true;
    });

    return result.sort((a, b) =>
      sort === "transactions"
        ? b.transaction_count - a.transaction_count
        : b.total_spent - a.total_spent
    );
  }, [customers, filter, sort]);

  const selectedCustomer =
    filteredCustomers.find((customer) => customer.id === selectedId) ||
    filteredCustomers[0] ||
    null;
  const selectedCustomerId = selectedCustomer?.id;

  // Detail: produk favorit dan riwayat transaksi
  useEffect(() => {
    if (!selectedCustomerId) return;

    let ignore = false;

    apiRequest(`/customers/${selectedCustomerId}`)
      .then((data) => {
        if (!ignore) {
          setDetail({ id: selectedCustomerId, data: data.customer });
        }
      })
      .catch((err) => {
        if (!ignore) {
          setDetail({ id: selectedCustomerId, error: err.message });
        }
      });

    return () => {
      ignore = true;
    };
  }, [selectedCustomerId, reloadKey]);

  const currentDetail =
    detail && detail.id === selectedCustomerId ? detail : null;

  const totalTransactions = customers.reduce(
    (sum, customer) => sum + customer.transaction_count,
    0
  );
  const totalSpent = customers.reduce(
    (sum, customer) => sum + customer.total_spent,
    0
  );
  const loyalCount = customers.filter(
    (customer) => customer.transaction_count > LOYAL_MIN_TRANSACTIONS
  ).length;
  const loyalPercent = customers.length
    ? Math.round((loyalCount / customers.length) * 100)
    : 0;
  const averageSpent = totalTransactions
    ? Math.round(totalSpent / totalTransactions)
    : 0;

  function openAddForm() {
    setForm(EMPTY_FORM);
    setEditingId(null);
    setFormError("");
    setShowForm(true);
  }

  function openEditForm(customer) {
    setForm({
      name: customer.name || "",
      phone: customer.phone || "",
      email: customer.email || "",
      address: customer.address || "",
    });
    setEditingId(customer.id);
    setFormError("");
    setShowForm(true);
  }

  function closeForm() {
    setShowForm(false);
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFormError("");
  }

  async function saveCustomer(e) {
    e.preventDefault();

    if (!form.name.trim()) {
      setFormError("Nama pelanggan wajib diisi.");
      return;
    }

    try {
      setSaving(true);
      setFormError("");

      const payload = {
        name: form.name.trim(),
        phone: form.phone.trim(),
        email: form.email.trim(),
        address: form.address.trim(),
      };

      if (editingId) {
        await apiRequest(`/customers/${editingId}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
        setNotice("Pelanggan berhasil diperbarui.");
      } else {
        const data = await apiRequest("/customers", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        setSelectedId(data.customer.id);
        setSearch("");
        setFilter("Semua");
        setNotice("Pelanggan berhasil ditambahkan.");
      }

      closeForm();
      setError("");
      setReloadKey((key) => key + 1);
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function deleteCustomer(customer) {
    const confirmed = window.confirm(
      `Hapus pelanggan "${customer.name}"?`
    );

    if (!confirmed) return;

    try {
      setDeletingId(customer.id);
      setError("");
      setNotice("");

      await apiRequest(`/customers/${customer.id}`, {
        method: "DELETE",
      });

      setSelectedId(null);
      setNotice("Pelanggan berhasil dihapus.");
      setReloadKey((key) => key + 1);
    } catch (err) {
      setError(err.message);
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="customers-page">
      <div className="customers-heading">
        <div>
          <div className="customers-title">
            <h1>Pelanggan</h1>
            {business?.name && (
              <span className="customer-store-badge">{business.name}</span>
            )}
          </div>
          <p>
            Catatan kontak dan riwayat belanja pelanggan
            {business?.name ? ` ${business.name}` : ""} tanpa CRM rumit.
          </p>
        </div>

        <div className="customer-actions">
          <button
            className="btn-secondary"
            onClick={() =>
              window.open(
                "https://wa.me/?text=Halo%20pelanggan%20setia%20kami!",
                "_blank"
              )
            }
          >
            <Megaphone size={15} />
            Kirim Pesan Promo WA
          </button>

          {canManage && (
            <button className="btn-primary" onClick={openAddForm}>
              <Plus size={16} />
              Tambah Pelanggan
            </button>
          )}
        </div>
      </div>

      {error && (
        <p role="alert" style={{ color: "red", marginBottom: 16 }}>
          {error}
        </p>
      )}

      {notice && (
        <p role="status" style={{ color: "green", marginBottom: 16 }}>
          {notice}
        </p>
      )}

      <div className="customer-stats">
        <div className="customer-stat-card">
          <div className="customer-stat-heading">
            TOTAL PELANGGAN TERDAFTAR
            <span className="customer-stat-icon">
              <Users size={18} />
            </span>
          </div>
          <h2>{customers.length}</h2>
          <small className="customer-positive">
            {search.trim() ? "Hasil pencarian" : "Terdaftar di bisnis ini"}
          </small>
          <p>Tercatat di buku kontak toko</p>
        </div>

        <div className="customer-stat-card">
          <div className="customer-stat-heading">
            PELANGGAN SETIA (&gt;{LOYAL_MIN_TRANSACTIONS} TRANSAKSI)
            <span className="customer-stat-icon orange">
              <Tag size={18} />
            </span>
          </div>
          <h2>{loyalCount}</h2>
          <small className="customer-orange">{loyalPercent}% dari total</small>
          <p>Sering kembali berbelanja</p>
        </div>

        <div className="customer-stat-card">
          <div className="customer-stat-heading">
            RATA-RATA NILAI BELANJA
            <span className="customer-stat-icon">
              <ReceiptText size={18} />
            </span>
          </div>
          <h2>
            {formatRupiah(averageSpent)} <small>/ transaksi</small>
          </h2>
          <p>Dihitung dari transaksi pelanggan terdaftar</p>
        </div>
      </div>

      <div className="customer-toolbar">
        <div className="customer-search">
          <Search size={17} />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama, nomor telepon, atau email"
          />
        </div>

        <div className="customer-toolbar-right">
          <div className="customer-filters">
            {FILTERS.map((item) => (
              <button
                key={item}
                className={filter === item ? "selected" : ""}
                onClick={() => setFilter(item)}
              >
                {item}
              </button>
            ))}
          </div>

          <div className="customer-sort">
            <Filter size={15} />
            <select value={sort} onChange={(e) => setSort(e.target.value)}>
              <option value="transactions">Transaksi Terbanyak</option>
              <option value="total">Belanja Terbesar</option>
            </select>
          </div>
        </div>
      </div>

      <div className="customers-layout">
        <section className="customer-list-card">
          <div className="customer-list-heading">
            <h3>Daftar Buku Kontak Toko</h3>
            <span>{filteredCustomers.length} Pelanggan</span>
            <small>Klik nama untuk melihat profil & riwayat</small>
          </div>

          <div className="customer-table-wrap">
            <table className="customer-table">
              <thead>
                <tr>
                  <th>Nama</th>
                  <th>Telepon</th>
                  <th>Trx</th>
                  <th>Total Pembelian</th>
                  <th>Terakhir</th>
                  <th>Aksi</th>
                </tr>
              </thead>

              <tbody>
                {filteredCustomers.map((customer, index) => (
                  <tr
                    key={customer.id}
                    className={
                      selectedCustomerId === customer.id
                        ? "customer-row-active"
                        : ""
                    }
                    onClick={() => setSelectedId(customer.id)}
                  >
                    <td>
                      <div className="customer-name-cell">
                        <span className={`customer-avatar avatar-${index % 5}`}>
                          {getInitials(customer.name)}
                        </span>
                        <div>
                          <strong>{customer.name}</strong>
                          <small>{customer.email || "Tanpa email"}</small>
                        </div>
                      </div>
                    </td>
                    <td>{customer.phone || "-"}</td>
                    <td>
                      <strong>{customer.transaction_count}x</strong>
                    </td>
                    <td>
                      <strong>{formatRupiah(customer.total_spent)}</strong>
                    </td>
                    <td>{formatDateTime(customer.last_transaction_at)}</td>
                    <td>
                      <button
                        className={
                          selectedCustomerId === customer.id
                            ? "customer-detail-button active"
                            : "customer-detail-button"
                        }
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedId(customer.id);
                        }}
                      >
                        {selectedCustomerId === customer.id
                          ? "Dipilih"
                          : "Detail"}
                      </button>
                    </td>
                  </tr>
                ))}

                {filteredCustomers.length === 0 && (
                  <tr>
                    <td colSpan="6" className="customer-empty">
                      {loading
                        ? "Memuat data pelanggan..."
                        : customers.length === 0 && !search.trim()
                          ? "Belum ada pelanggan terdaftar."
                          : "Pelanggan tidak ditemukan."}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="customer-pagination">
            <span>
              Menampilkan {filteredCustomers.length} dari {customers.length}{" "}
              pelanggan
            </span>
          </div>
        </section>

        {selectedCustomer ? (
          <aside className="customer-detail-column">
            <section className="customer-profile-card">
              <div className="customer-profile-heading">
                <span className="customer-profile-avatar">
                  {getInitials(selectedCustomer.name)}
                </span>
                <div className="customer-profile-name">
                  <h2>{selectedCustomer.name}</h2>
                  <small>
                    Terdaftar sejak{" "}
                    {new Date(selectedCustomer.created_at).toLocaleDateString(
                      "id-ID",
                      { day: "numeric", month: "short", year: "numeric" }
                    )}
                  </small>
                </div>
                <span className="customer-loyalty">
                  {selectedCustomer.transaction_count > LOYAL_MIN_TRANSACTIONS
                    ? "Pelanggan Setia"
                    : "Pelanggan Baru"}
                </span>
              </div>

              <div className="customer-contact-grid">
                <div>
                  <small>NOMOR TELEPON</small>
                  <strong>{selectedCustomer.phone || "-"}</strong>
                </div>
                <div>
                  <small>EMAIL</small>
                  <span>{selectedCustomer.email || "-"}</span>
                </div>
                <div>
                  <small>ALAMAT</small>
                  <span>{selectedCustomer.address || "-"}</span>
                </div>
              </div>

              <div className="customer-mini-stats">
                <div>
                  <small>Frekuensi</small>
                  <strong>{selectedCustomer.transaction_count}x</strong>
                  <span>Transaksi</span>
                </div>
                <div>
                  <small>Akumulasi Belanja</small>
                  <strong>{formatRupiah(selectedCustomer.total_spent)}</strong>
                  <span>Total belanja</span>
                </div>
                <div>
                  <small>Produk Favorit</small>
                  <strong>
                    {currentDetail?.data
                      ? currentDetail.data.favorite_product || "-"
                      : "..."}
                  </strong>
                  <span>Paling sering dibeli</span>
                </div>
              </div>

              {selectedCustomer.phone && (
                <a
                  className="customer-whatsapp-link"
                  href={`https://wa.me/${toWhatsAppNumber(selectedCustomer.phone)}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  <MessageCircle size={15} />
                  Hubungi via WhatsApp
                </a>
              )}

              {canManage && (
                <div className="customer-profile-actions">
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => openEditForm(selectedCustomer)}
                  >
                    <Pencil size={14} />
                    Ubah
                  </button>
                  <button
                    type="button"
                    className="btn-secondary customer-delete-button"
                    onClick={() => deleteCustomer(selectedCustomer)}
                    disabled={deletingId === selectedCustomer.id}
                  >
                    <Trash2 size={14} />
                    {deletingId === selectedCustomer.id
                      ? "Menghapus..."
                      : "Hapus"}
                  </button>
                </div>
              )}
            </section>

            <section className="customer-history-card">
              <div className="customer-history-heading">
                <History size={17} />
                <h3>Riwayat Transaksi Terakhir</h3>
                <small>Maksimal 10 transaksi</small>
              </div>

              {currentDetail?.error ? (
                <div className="customer-no-history">
                  {currentDetail.error}
                </div>
              ) : !currentDetail ? (
                <div className="customer-no-history">Memuat riwayat...</div>
              ) : currentDetail.data.recent_transactions.length > 0 ? (
                currentDetail.data.recent_transactions.map((transaction) => (
                  <div className="customer-history-item" key={transaction.id}>
                    <div className="customer-history-top">
                      <strong>{transaction.invoice_number}</strong>
                      <span>{transaction.payment_method}</span>
                    </div>
                    <div className="customer-history-content">
                      <p>Total transaksi</p>
                      <strong>{formatRupiah(transaction.total_amount)}</strong>
                    </div>
                    <small>{formatDateTime(transaction.created_at)}</small>
                  </div>
                ))
              ) : (
                <div className="customer-no-history">
                  Belum ada riwayat transaksi untuk pelanggan ini.
                </div>
              )}
            </section>
          </aside>
        ) : (
          <div className="customer-detail-empty">
            Pilih pelanggan untuk melihat detail.
          </div>
        )}
      </div>

      {showForm && (
        <div className="customer-modal-overlay" onClick={closeForm}>
          <form
            className="customer-modal"
            onSubmit={saveCustomer}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="customer-modal-heading">
              <div>
                <h2>{editingId ? "Ubah Pelanggan" : "Tambah Pelanggan"}</h2>
                <p>
                  {editingId
                    ? "Perbarui informasi pelanggan."
                    : "Masukkan informasi pelanggan baru."}
                </p>
              </div>
              <button
                type="button"
                onClick={closeForm}
                aria-label="Tutup form"
              >
                <X size={19} />
              </button>
            </div>

            {formError && (
              <p role="alert" style={{ color: "red", margin: "0 0 12px" }}>
                {formError}
              </p>
            )}

            <label>
              Nama pelanggan
              <input
                required
                maxLength={150}
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Nama lengkap pelanggan"
              />
            </label>

            <label>
              Nomor telepon / WhatsApp
              <input
                maxLength={30}
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="0812 xxxx xxxx"
              />
            </label>

            <label>
              Email
              <input
                type="email"
                maxLength={150}
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="nama@email.com"
              />
            </label>

            <label>
              Alamat
              <input
                maxLength={500}
                value={form.address}
                onChange={(e) =>
                  setForm({ ...form, address: e.target.value })
                }
                placeholder="Alamat pelanggan"
              />
            </label>

            <div className="customer-modal-actions">
              <button
                type="button"
                className="btn-secondary"
                onClick={closeForm}
              >
                Batal
              </button>
              <button type="submit" className="btn-primary" disabled={saving}>
                <UserPlus size={15} />
                {saving ? "Menyimpan..." : "Simpan Pelanggan"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

export default Customers;
