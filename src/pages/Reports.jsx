import { useEffect, useMemo, useState } from "react";
import {
  CalendarDays,
  Download,
  Banknote,
  Receipt,
  ShoppingBasket,
  Zap,
  TrendingUp,
  Gauge,
  CheckCircle2,
  Utensils,
  Droplets,
  Beef,
  Package,
  Timer,
  ChevronDown,
  ArrowUpRight,
} from "lucide-react";

import { apiRequest } from "../services/api";
import "./Reports.css";

const PERIOD_OPTIONS = [
  { key: "7d", label: "7 Hari Terakhir", days: 7 },
  { key: "30d", label: "30 Hari Terakhir", days: 30 },
  { key: "90d", label: "90 Hari Terakhir", days: 90 },
  { key: "all", label: "Semua Periode", days: null },
];

const STOCK_ICONS = [Utensils, Droplets, Beef];

function formatRupiah(value) {
  return "Rp" + Math.round(Number(value || 0)).toLocaleString("id-ID");
}

function formatCompactRupiah(value) {
  const num = Number(value || 0);
  if (Math.abs(num) >= 1_000_000) {
    return `Rp${(num / 1_000_000).toFixed(1).replace(".", ",")}Jt`;
  }
  if (Math.abs(num) >= 1_000) {
    return `Rp${Math.round(num / 1_000)}Rb`;
  }
  return formatRupiah(num);
}

function formatShortDate(dateValue) {
  const dt = new Date(dateValue);
  if (Number.isNaN(dt.getTime())) return "-";
  return dt.toLocaleDateString("id-ID", { day: "2-digit", month: "short" });
}

function Reports() {
  const [periodKey, setPeriodKey] = useState("30d");
  const [transactions, setTransactions] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    let active = true;

    async function loadReportData() {
      setLoading(true);
      setErrorMessage("");

      try {
        const [trxRes, prodRes] = await Promise.all([
          apiRequest("/transactions"),
          apiRequest("/products"),
        ]);

        if (!active) return;

        setTransactions(
          Array.isArray(trxRes.transactions) ? trxRes.transactions : []
        );
        // Sengaja tidak menyaring is_active agar riwayat transaksi produk lama tetap utuh
        setProducts(Array.isArray(prodRes.products) ? prodRes.products : []);
      } catch (err) {
        if (!active) return;
        setErrorMessage(err.message || "Gagal memuat data laporan.");
      } finally {
        if (active) setLoading(false);
      }
    }

    loadReportData();
    return () => {
      active = false;
    };
  }, []);

  const activePeriod =
    PERIOD_OPTIONS.find((item) => item.key === periodKey) || PERIOD_OPTIONS[1];

  const filteredTransactions = useMemo(() => {
    if (!activePeriod.days) return transactions;

    const cutoff = Date.now() - activePeriod.days * 24 * 60 * 60 * 1000;
    return transactions.filter((trx) => {
      const ts = trx.created_at ? new Date(trx.created_at).getTime() : NaN;
      if (Number.isNaN(ts)) return true;
      return ts >= cutoff;
    });
  }, [transactions, activePeriod]);

  const computed = useMemo(() => {
    const totalSales = filteredTransactions.reduce(
      (sum, t) => sum + Number(t.total_amount || 0),
      0
    );
    const totalOrders = filteredTransactions.length;
    const totalQty = filteredTransactions.reduce(
      (sum, t) => sum + Number(t.quantity || 0),
      0
    );
    const avgTicket = totalOrders > 0 ? totalSales / totalOrders : 0;
    const avgItemsPerOrder = totalOrders > 0 ? totalQty / totalOrders : 0;

    // Tren harian dari transaksi aktual
    const dailyMap = new Map();
    for (const trx of filteredTransactions) {
      const dt = trx.created_at ? new Date(trx.created_at) : null;
      const key =
        dt && !Number.isNaN(dt.getTime())
          ? dt.toISOString().slice(0, 10)
          : "unknown";
      const current = dailyMap.get(key) || {
        key,
        label: key === "unknown" ? "-" : formatShortDate(dt),
        amount: 0,
        count: 0,
      };
      current.amount += Number(trx.total_amount || 0);
      current.count += 1;
      dailyMap.set(key, current);
    }

    const dailySeries = Array.from(dailyMap.values())
      .sort((a, b) => a.key.localeCompare(b.key))
      .slice(-8);

    const maxDaily = Math.max(
      1,
      ...dailySeries.map((d) => Number(d.amount || 0))
    );

    const chartPoints =
      dailySeries.length === 0
        ? "0,220 650,220"
        : dailySeries
            .map((d, idx) => {
              const x =
                dailySeries.length === 1
                  ? 325
                  : (idx / (dailySeries.length - 1)) * 650;
              const ratio = Number(d.amount || 0) / maxDaily;
              const y = 220 - ratio * 185;
              return `${x.toFixed(1)},${y.toFixed(1)}`;
            })
            .join(" ");

    const peakDay =
      dailySeries.reduce(
        (best, curr) =>
          !best || curr.amount > best.amount ? curr : best,
        null
      ) || null;

    // Distribusi metode pembayaran
    const methodTotals = {
      qris: 0,
      cash: 0,
      transfer: 0,
    };

    for (const trx of filteredTransactions) {
      const method = String(trx.payment_method || "Cash").toLowerCase();
      const amount = Number(trx.total_amount || 0);
      if (method.includes("qris")) {
        methodTotals.qris += amount;
      } else if (method.includes("transfer") || method.includes("bank") || method.includes("va")) {
        methodTotals.transfer += amount;
      } else {
        methodTotals.cash += amount;
      }
    }

    const paymentShare = (amt) =>
      totalSales > 0 ? Math.round((amt / totalSales) * 100) : 0;

    // Saluran penjualan (ringkasan berbasis metode transaksi aktual)
    const channels = [
      {
        name: "Kasir / QRIS Instan",
        amount: methodTotals.qris,
        pct: paymentShare(methodTotals.qris),
        barClass: "dine-in",
      },
      {
        name: "Tunai Kasir",
        amount: methodTotals.cash,
        pct: paymentShare(methodTotals.cash),
        barClass: "catering",
      },
      {
        name: "Transfer / VA",
        amount: methodTotals.transfer,
        pct: paymentShare(methodTotals.transfer),
        barClass: "takeaway",
      },
    ];

    // Top 5 produk terjual (termasuk produk nonaktif dari histori)
    const productByName = new Map(
      products.map((p) => [String(p.name || "").toLowerCase(), p])
    );

    const productAgg = new Map();
    for (const trx of filteredTransactions) {
      const names = String(trx.product || "-")
        .split(",")
        .map((s) => s.trim())
        .filter((s) => s && s !== "-");

      const targets = names.length > 0 ? names : ["Item Transaksi"];
      const perQty = Number(trx.quantity || 0) / targets.length;
      const perRev = Number(trx.total_amount || 0) / targets.length;

      for (const name of targets) {
        const entry = productAgg.get(name) || {
          name,
          soldQty: 0,
          revenue: 0,
        };
        entry.soldQty += perQty;
        entry.revenue += perRev;
        productAgg.set(name, entry);
      }
    }

    const topMenus = Array.from(productAgg.values())
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 5)
      .map((item) => {
        const matched = productByName.get(item.name.toLowerCase());
        const stock = matched ? Number(matched.stock || 0) : null;
        let status = "Aman";
        if (matched && matched.is_active === false) {
          status = "Nonaktif";
        } else if (stock !== null && stock <= 5) {
          status = "Menipis";
        }
        return {
          name: item.name,
          sold: `${Math.round(item.soldQty).toLocaleString("id-ID")} unit`,
          revenue: formatRupiah(item.revenue),
          status,
        };
      });

    // Pantauan stok produk (termasuk produk nonaktif untuk menjaga konsistensi histori)
    const stockItems = [...products]
      .sort((a, b) => Number(a.stock || 0) - Number(b.stock || 0))
      .slice(0, 3)
      .map((p, idx) => {
        const stock = Number(p.stock || 0);
        const isInactive = p.is_active === false;
        return {
          name: p.name || `Produk #${p.id}`,
          usage: `Sisa stok: ${stock} ${p.unit || "unit"}`,
          status: isInactive
            ? "Nonaktif (riwayat terjaga)"
            : stock <= 5
              ? "Perlu restok segera"
              : "Stok aman",
          type: isInactive ? "price" : stock <= 5 ? "danger" : "warning",
          icon: STOCK_ICONS[idx % STOCK_ICONS.length],
        };
      });

    return {
      totalSales,
      totalOrders,
      totalQty,
      avgTicket,
      avgItemsPerOrder,
      dailySeries,
      chartPoints,
      peakDay,
      channels,
      qrisPct: paymentShare(methodTotals.qris),
      cashPct: paymentShare(methodTotals.cash),
      transferPct: paymentShare(methodTotals.transfer),
      topMenus,
      stockItems,
      totalProductsCount: products.length,
    };
  }, [filteredTransactions, products]);

  const stats = [
    {
      title: "TOTAL PENJUALAN",
      value: formatRupiah(computed.totalSales),
      description: `Periode: ${activePeriod.label}`,
      icon: Banknote,
      type: "positive",
    },
    {
      title: "TRANSAKSI SELESAI",
      value: computed.totalOrders.toLocaleString("id-ID"),
      suffix: "Pesanan",
      description: `${computed.totalQty.toLocaleString("id-ID")} unit terjual`,
      icon: Receipt,
    },
    {
      title: "RATA-RATA TIKET (AOV)",
      value: formatRupiah(computed.avgTicket),
      description: `Rata-rata ${computed.avgItemsPerOrder.toFixed(1)} unit / pesanan`,
      icon: ShoppingBasket,
    },
    {
      title: "SUMBER DATA",
      value: loading ? "Memuat..." : "Live DB",
      description: "Terisolasi per business_id aktif",
      icon: Zap,
      type: "positive",
    },
  ];

  const handleExport = () => {
    window.print();
  };

  return (
    <div className="reports-page">
      {/* Header */}
      <div className="reports-heading">
        <div>
          <h1>Laporan Operasional</h1>
          <p>
            Ringkasan data riil omzet penjualan, metode pembayaran, produk
            terjual, dan kondisi stok bisnis aktif.
          </p>
        </div>

        <div className="reports-actions">
          <div className="reports-period">
            <CalendarDays size={16} />
            <select
              value={periodKey}
              onChange={(e) => setPeriodKey(e.target.value)}
              aria-label="Pilih periode laporan"
            >
              {PERIOD_OPTIONS.map((opt) => (
                <option key={opt.key} value={opt.key}>
                  {opt.label}
                </option>
              ))}
            </select>
            <ChevronDown size={14} />
          </div>

          <button
            type="button"
            className="reports-export"
            onClick={handleExport}
          >
            <Download size={16} />
            Ekspor Laporan (PDF / Print)
          </button>
        </div>
      </div>

      {errorMessage && (
        <div className="report-panel" role="alert">
          <p>{errorMessage}</p>
        </div>
      )}

      {/* Statistics */}
      <div className="reports-stats">
        {stats.map((item, index) => {
          const Icon = item.icon;

          return (
            <div className="report-stat-card" key={item.title}>
              <div className="report-stat-top">
                <span>{item.title}</span>
                <div className="report-stat-icon">
                  <Icon size={19} />
                </div>
              </div>

              <div className="report-stat-value">
                {item.value}
                {item.suffix && <small>{item.suffix}</small>}
              </div>

              <div
                className={`report-stat-description ${
                  item.type === "positive" ? "positive" : ""
                }`}
              >
                {index === 0 && <TrendingUp size={14} />}
                {index === 1 && <Gauge size={14} />}
                {index === 3 && <CheckCircle2 size={14} />}
                {item.description}
              </div>
            </div>
          );
        })}
      </div>

      {/* Sales Chart and Channels */}
      <div className="reports-middle">
        <section className="report-panel sales-chart-panel">
          <div className="report-panel-heading">
            <div>
              <h2>Tren Penjualan Harian</h2>
              <p>Performa transaksi pada {activePeriod.label.toLowerCase()}</p>
            </div>
            <div className="chart-legend">
              <span>
                <i className="legend-dot" /> Omzet Harian
              </span>
              <span>
                <i className="legend-line" /> Puncak:{" "}
                {computed.peakDay
                  ? formatCompactRupiah(computed.peakDay.amount)
                  : "Rp0"}
              </span>
            </div>
          </div>

          <div className="sales-chart">
            {computed.peakDay && (
              <div className="chart-tooltip">
                <span>●</span> {computed.peakDay.label}:{" "}
                {formatRupiah(computed.peakDay.amount)} ({computed.peakDay.count}{" "}
                trx)
              </div>
            )}

            <svg
              viewBox="0 0 650 250"
              preserveAspectRatio="none"
              className="sales-chart-svg"
            >
              <line x1="0" y1="35" x2="650" y2="35" />
              <line x1="0" y1="105" x2="650" y2="105" />
              <line x1="0" y1="175" x2="650" y2="175" />
              <polyline
                points={computed.chartPoints}
                className="sales-line"
              />
            </svg>

            <div className="chart-labels">
              {computed.dailySeries.length === 0 ? (
                <span>Belum ada transaksi pada periode ini</span>
              ) : (
                computed.dailySeries.map((d) => (
                  <span key={d.key}>{d.label}</span>
                ))
              )}
            </div>
          </div>
        </section>

        <section className="report-panel channel-panel">
          <h2>Saluran Penjualan</h2>
          <p>Distribusi berdasarkan metode pembayaran transaksi</p>

          <div className="channel-list">
            {computed.channels.map((ch) => (
              <div className="channel-item" key={ch.name}>
                <div className="channel-info">
                  <span>{ch.name}</span>
                  <strong>
                    {ch.pct}% ({formatCompactRupiah(ch.amount)})
                  </strong>
                </div>
                <div className="channel-track">
                  <div
                    className={`channel-bar ${ch.barClass}`}
                    style={{ width: `${ch.pct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="payment-method">
            <h3>METODE PEMBAYARAN</h3>
            <div className="payment-grid">
              <div>
                <strong className="qris">{computed.qrisPct}%</strong>
                <span>QRIS</span>
                <small>Dinamis</small>
              </div>
              <div>
                <strong>{computed.cashPct}%</strong>
                <span>Tunai Kasir</span>
              </div>
              <div>
                <strong className="transfer">{computed.transferPct}%</strong>
                <span>Transfer</span>
                <small>Bank / VA</small>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Top Menus and Stock */}
      <div className="reports-bottom">
        <section className="report-panel top-menu-panel">
          <div className="report-panel-heading">
            <div>
              <h2>Produk Terlaris (Top 5)</h2>
              <p>Kontribusi pendapatan tertinggi (termasuk produk nonaktif)</p>
            </div>
            <span className="verified-label">Otomatis Terverifikasi</span>
          </div>

          <div className="report-table-wrap">
            <table className="report-table">
              <thead>
                <tr>
                  <th>Produk</th>
                  <th>Terjual</th>
                  <th>Kontribusi</th>
                  <th>Status Stok</th>
                </tr>
              </thead>

              <tbody>
                {computed.topMenus.length === 0 ? (
                  <tr>
                    <td colSpan={4}>
                      {loading
                        ? "Memuat data produk terjual..."
                        : "Belum ada transaksi pada periode ini."}
                    </td>
                  </tr>
                ) : (
                  computed.topMenus.map((menu, index) => (
                    <tr key={menu.name}>
                      <td>
                        <div className="top-menu-name">
                          <span className="menu-rank">{index + 1}</span>
                          {menu.name}
                        </div>
                      </td>
                      <td>{menu.sold}</td>
                      <td className="menu-revenue">{menu.revenue}</td>
                      <td>
                        <span
                          className={`stock-status ${
                            menu.status === "Menipis" ? "low" : "safe"
                          }`}
                        >
                          {menu.status}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="report-panel-footer">
            <span>
              Menampilkan {computed.topMenus.length} produk dari{" "}
              {computed.totalProductsCount} produk tercatat
            </span>
            <button
              type="button"
              onClick={() => window.location.assign("/transactions")}
            >
              Lihat Transaksi <ArrowUpRight size={14} />
            </button>
          </div>
        </section>

        <section className="report-panel stock-panel">
          <div className="report-panel-heading">
            <div>
              <h2>Monitoring Stok Produk</h2>
              <p>Urutan stok terendah untuk antisipasi restok</p>
            </div>
            <Package size={23} />
          </div>

          <div className="stock-list">
            {computed.stockItems.length === 0 ? (
              <p className="report-empty">
                {loading ? "Memuat stok..." : "Belum ada data produk."}
              </p>
            ) : (
              computed.stockItems.map((item) => {
                const Icon = item.icon;

                return (
                  <div
                    className={`stock-item ${item.type}`}
                    key={item.name}
                  >
                    <div className="stock-icon">
                      <Icon size={20} />
                    </div>
                    <div className="stock-details">
                      <strong>{item.name}</strong>
                      <span>{item.usage}</span>
                    </div>
                    <span className="stock-alert">{item.status}</span>
                  </div>
                );
              })
            )}
          </div>

          <div className="workflow-efficiency">
            <div className="workflow-icon">
              <Timer size={23} />
            </div>
            <div>
              <span>KONSISTENSI MUTASI STOK</span>
              <strong>
                Pengurangan stok & riwayat OUT tercatat otomatis via transaksi
              </strong>
            </div>
            <button
              type="button"
              onClick={() => window.location.assign("/workflows")}
            >
              Workflow
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}

export default Reports;