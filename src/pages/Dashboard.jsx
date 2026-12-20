
import { useState, useEffect } from "react";
import {
  Workflow,
  Plus,
  Wallet,
  TrendingUp,
  Clock,
  AlertTriangle,
} from "lucide-react";
import { apiRequest } from "../services/api";
import { useAuth } from "../context/AuthContext";

function Dashboard() {
  const { user, business } = useAuth();

  const [products, setProducts] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadDashboard() {
      try {
        setError("");

        const [productData, transactionData] = await Promise.all([
          apiRequest("/products"),
          apiRequest("/transactions"),
        ]);

        setProducts(
          (productData.products || []).map((product) => ({
            ...product,
            price: Number(product.price),
            stock: Number(product.stock),
            min_stock: Number(product.min_stock),
          }))
        );

        setTransactions(transactionData.transactions || []);
      } catch (err) {
        setError(err.message || "Gagal mengambil data Dashboard.");
      } finally {
        setLoading(false);
      }
    }

    loadDashboard();
  }, []);

  // Format mata uang
  function formatRupiah(value) {
    return (
      "Rp" +
      Number(value || 0).toLocaleString("id-ID")
    );
  }

  // Membandingkan tanggal berdasarkan waktu lokal
  function isToday(dateValue) {
    const date = new Date(dateValue);
    const today = new Date();

    return (
      !Number.isNaN(date.getTime()) &&
      date.getDate() === today.getDate() &&
      date.getMonth() === today.getMonth() &&
      date.getFullYear() === today.getFullYear()
    );
  }

  // Transaksi hari ini
  const todayTransactions = transactions.filter((transaction) =>
    isToday(transaction.created_at)
  );

  // Total penjualan hari ini
  const todaySales = todayTransactions.reduce(
    (total, transaction) =>
      total + Number(transaction.total_amount || 0),
    0
  );

  // Produk dengan stok menipis
  const lowStockProducts = products.filter(
    (product) => product.stock <= product.min_stock
  );

  // Transaksi terbaru
  const latestTransactions = [...transactions]
    .sort(
      (a, b) =>
        new Date(b.created_at) - new Date(a.created_at)
    )
    .slice(0, 5);

  // Grafik omzet berdasarkan jam transaksi
  const chartHours = [8, 10, 12, 14, 16, 18, 20];

  const chartData = chartHours.map((hour) => {
    const total = todayTransactions
      .filter((transaction) => {
        const date = new Date(transaction.created_at);
        return date.getHours() >= hour &&
          date.getHours() < hour + 2;
      })
      .reduce(
        (sum, transaction) =>
          sum + Number(transaction.total_amount || 0),
        0
      );

    return {
      hour,
      total,
    };
  });

  const maxChartValue = Math.max(
    ...chartData.map((item) => item.total),
    1
  );

  return (
    <>
      <div className="welcome-row">
        <div>
          <h1>
            Selamat datang kembali, {user?.name || "Pengguna"}
          </h1>
          <p>
            Selamat beroperasi di {business?.name || "Bisnis Anda"}.
          </p>
        </div>
        <span className="open-badge">TOKO BUKA</span>
      </div>

      <div className="quick-actions">
        <button className="btn-secondary">
          <Workflow size={16} /> Buat Workflow
        </button>
        <button className="btn-secondary">
          <Plus size={16} /> Tambah Produk
        </button>
        <button className="btn-primary">
          <Plus size={17} /> Transaksi Baru
        </button>
      </div>

      {error && (
        <div className="panel" style={{ marginBottom: 20 }}>
          <p style={{ color: "#dc2626" }}>
            Gagal memuat data Dashboard: {error}
          </p>
        </div>
      )}

      <section className="stats-grid">
        <div className="stat-card">
          <div className="stat-heading">
            PENJUALAN HARI INI <Wallet />
          </div>
          <h2>
            {loading ? "Memuat..." : formatRupiah(todaySales)}
          </h2>
          <span className="stat-note">
            <TrendingUp size={14} /> Total omzet transaksi hari ini
          </span>
        </div>

        <div className="stat-card">
          <div className="stat-heading">
            TRANSAKSI HARI INI <Clock />
          </div>
          <h2>
            {loading ? "..." : todayTransactions.length}
            <small> Transaksi</small>
          </h2>
          <span className="stat-note">
            Jumlah transaksi tercatat hari ini
          </span>
        </div>

        <div className="stat-card">
          <div className="stat-heading">
            PERINGATAN INVENTORI <AlertTriangle />
          </div>
          <h2 className="danger-number">
            {loading ? "..." : lowStockProducts.length}
            <small> Produk Menipis</small>
          </h2>
          <span className="stat-note">
            Produk mencapai batas minimum stok
          </span>
        </div>

        <div className="stat-card">
          <div className="stat-heading">
            OTOMATISASI SISTEM <Workflow />
          </div>
          <h2>—</h2>
          <span className="stat-note">
            Data aktivitas otomatisasi belum tersedia
          </span>
        </div>
      </section>

      <section className="dashboard-grid">
        <div className="panel sales-panel">
          <div className="panel-heading">
            <div>
              <h3>Ritme Penjualan Hari Ini</h3>
              <p>Distribusi omzet per 2 jam</p>
            </div>
            <span className="legend">● Volume Omzet</span>
          </div>

          <div className="chart">
            {chartData.map((item) => (
              <div className="chart-column" key={item.hour}>
                <div
                  className="chart-bar"
                  title={formatRupiah(item.total)}
                  style={{
                    height: `${
                      item.total > 0
                        ? Math.max(
                            (item.total / maxChartValue) * 100,
                            4
                          )
                        : 0
                    }%`,
                  }}
                />
              </div>
            ))}
          </div>

          <div className="chart-labels">
            {chartHours.map((hour) => (
              <span key={hour}>
                {String(hour).padStart(2, "0")}:00
              </span>
            ))}
          </div>

          {!loading && todayTransactions.length === 0 && (
            <p className="stat-note">
              Belum ada transaksi hari ini.
            </p>
          )}
        </div>

        <div className="panel stock-panel">
          <div className="panel-heading">
            <h3>
              <AlertTriangle size={18} /> Perhatian Stok Menipis
            </h3>
            <span className="danger-badge">Segera Restok</span>
          </div>

          {loading ? (
            <p>Memuat data stok...</p>
          ) : lowStockProducts.length === 0 ? (
            <p className="stat-note">
              Semua stok produk masih mencukupi.
            </p>
          ) : (
            lowStockProducts.slice(0, 3).map((product) => (
              <div className="stock-item" key={product.id}>
                <div>
                  <strong>{product.name}</strong>
                  <p className="danger-text">
                    Tersisa {product.stock} {product.unit}
                    {" "}(Batas aman: {product.min_stock})
                  </p>
                </div>
                <span className="danger-text">
                  {product.stock === 0 ? "Habis" : "Menipis"}
                </span>
              </div>
            ))
          )}

          {!loading && lowStockProducts.length > 3 && (
            <p className="stat-note">
              Dan {lowStockProducts.length - 3} produk lainnya.
            </p>
          )}
        </div>

        <div className="panel orders-panel">
          <div className="panel-heading">
            <div>
              <h3>Transaksi Terbaru</h3>
              <p>Data transaksi dari database</p>
            </div>
            <span className="live-badge">
              ● Data Aktual
            </span>
          </div>

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>No. Transaksi</th>
                  <th>Pelanggan</th>
                  <th>Nilai Transaksi</th>
                  <th>Metode Bayar</th>
                </tr>
              </thead>

              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan="4">Memuat transaksi...</td>
                  </tr>
                ) : latestTransactions.length === 0 ? (
                  <tr>
                    <td colSpan="4">
                      Belum ada transaksi.
                    </td>
                  </tr>
                ) : (
                  latestTransactions.map((transaction) => (
                    <tr key={transaction.id}>
                      <td className="order-id">
                        {transaction.invoice_number}
                      </td>
                      <td>
                        <strong>
                          {transaction.customer || "-"}
                        </strong>
                        <br />
                        <span>
                          {transaction.quantity || 0} item:{" "}
                          {transaction.product || "-"}
                        </span>
                      </td>
                      <td>
                        <strong>
                          {formatRupiah(transaction.total_amount)}
                        </strong>
                      </td>
                      <td>
                        <span className="status-badge">
                          {transaction.payment_method || "-"}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="panel activity-panel">
          <h3>Aktivitas Alur Otomatisasi</h3>
          <div className="activity-item">
            <span className="activity-dot blue"></span>
            <div>
              <strong>Informasi Sistem</strong>
              <p>
                Data aktivitas workflow belum terhubung dengan backend.
              </p>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

export default Dashboard;
