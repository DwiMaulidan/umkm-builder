import { useEffect, useState } from "react";
import {
  Wallet,
  TrendingUp,
  AlertTriangle,
  Package,
  ReceiptText,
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
            price: Number(product.price || 0),
            stock: Number(product.stock || 0),
            min_stock: Number(product.min_stock || 0),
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

  function formatRupiah(value) {
    return (
      "Rp" +
      Number(value || 0).toLocaleString("id-ID")
    );
  }

  function formatDate(value) {
    if (!value) return "-";

    return new Date(value).toLocaleString("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  function isToday(value) {
    if (!value) return false;

    const date = new Date(value);
    const today = new Date();

    return (
      !Number.isNaN(date.getTime()) &&
      date.getDate() === today.getDate() &&
      date.getMonth() === today.getMonth() &&
      date.getFullYear() === today.getFullYear()
    );
  }

  const todayTransactions = transactions.filter((item) =>
    isToday(item.created_at)
  );

  const todaySales = todayTransactions.reduce(
    (sum, item) => sum + Number(item.total_amount || 0),
    0
  );

  const totalSales = transactions.reduce(
    (sum, item) => sum + Number(item.total_amount || 0),
    0
  );

  const lowStockProducts = products.filter(
    (product) =>
      product.stock > 0 &&
      product.stock <= product.min_stock
  );

  const emptyStockProducts = products.filter(
    (product) => product.stock === 0
  );

  const latestTransactions = [...transactions]
    .sort(
      (a, b) =>
        new Date(b.created_at) - new Date(a.created_at)
    )
    .slice(0, 5);

  const chartHours = [8, 10, 12, 14, 16, 18, 20];

  const chartData = chartHours.map((hour) => {
    const total = todayTransactions
      .filter((item) => {
        const date = new Date(item.created_at);
        return (
          date.getHours() >= hour &&
          date.getHours() < hour + 2
        );
      })
      .reduce(
        (sum, item) => sum + Number(item.total_amount || 0),
        0
      );

    return { hour, total };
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
            Selamat datang kembali, {user?.name || "Pengguna"}!
          </h1>
          <p>
            Ringkasan operasional {business?.name || "bisnis Anda"}.
          </p>
        </div>

        <span className="open-badge">DASHBOARD</span>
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
            TRANSAKSI HARI INI <ReceiptText />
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
            {loading ? "..." : lowStockProducts.length + emptyStockProducts.length}
            <small> Perlu Diperiksa</small>
          </h2>
          <span className="stat-note">
            {emptyStockProducts.length} produk kehabisan stok
          </span>
        </div>

        <div className="stat-card">
          <div className="stat-heading">
            PRODUK TERDAFTAR <Package />
          </div>
          <h2>
            {loading ? "..." : products.length}
            <small> Produk</small>
          </h2>
          <span className="stat-note">
            Produk dalam inventaris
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

            <span className="legend">Omzet aktual</span>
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

          <p className="stat-note">
            Total penjualan sepanjang waktu: {formatRupiah(totalSales)}
          </p>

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
            <span className="danger-badge">
              {lowStockProducts.length + emptyStockProducts.length} Produk
            </span>
          </div>

          {loading ? (
            <p>Memuat data stok...</p>
          ) : lowStockProducts.length === 0 &&
            emptyStockProducts.length === 0 ? (
            <p className="stat-note">
              Semua stok produk dalam kondisi aman.
            </p>
          ) : (
            [...emptyStockProducts, ...lowStockProducts]
              .slice(0, 5)
              .map((product) => (
                <div className="stock-item" key={product.id}>
                  <div>
                    <strong>{product.name}</strong>
                    <p className="danger-text">
                      {product.stock === 0
                        ? "Stok habis"
                        : `Tersisa ${product.stock} ${product.unit || ""} (Batas: ${product.min_stock})`}
                    </p>
                  </div>
                  <span className="danger-badge">
                    {product.stock === 0 ? "Habis" : "Menipis"}
                  </span>
                </div>
              ))
          )}
        </div>

        <div className="panel orders-panel">
          <div className="panel-heading">
            <div>
              <h3>Transaksi Terbaru</h3>
              <p>Data transaksi dari database</p>
            </div>
            <span className="live-badge">
              {transactions.length} Transaksi
            </span>
          </div>

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>No. Transaksi</th>
                  <th>Pelanggan</th>
                  <th>Produk</th>
                  <th>Total</th>
                  <th>Waktu</th>
                </tr>
              </thead>

              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan="5">Memuat transaksi...</td>
                  </tr>
                ) : latestTransactions.length === 0 ? (
                  <tr>
                    <td colSpan="5">Belum ada transaksi.</td>
                  </tr>
                ) : (
                  latestTransactions.map((item) => (
                    <tr key={item.id}>
                      <td className="order-id">
                        {item.invoice_number}
                      </td>
                      <td>
                        <strong>{item.customer || "-"}</strong>
                      </td>
                      <td>
                        {item.product || "-"}
                        <br />
                        <span>
                          {Number(item.quantity || 0)} item
                        </span>
                      </td>
                      <td>
                        <strong>
                          {formatRupiah(item.total_amount)}
                        </strong>
                      </td>
                      <td>{formatDate(item.created_at)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="panel activity-panel">
          <h3>Ringkasan Operasional</h3>

          <div className="activity-item">
            <span className="activity-dot green"></span>
            <div>
              <strong>Total Penjualan</strong>
              <p>{formatRupiah(totalSales)}</p>
            </div>
          </div>

          <div className="activity-item">
            <span className="activity-dot blue"></span>
            <div>
              <strong>Jumlah Produk</strong>
              <p>{products.length} produk terdaftar</p>
            </div>
          </div>

          <div className="activity-item">
            <span className="activity-dot orange"></span>
            <div>
              <strong>Stok Perlu Diperiksa</strong>
              <p>
                {lowStockProducts.length + emptyStockProducts.length} produk
              </p>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

export default Dashboard;
