import Dashboard from "./pages/Dashboard";
import ProductStock from "./pages/ProductStock";
import Transactions from "./pages/Transactions";
import SettingsPage from "./pages/SettingsPage";
import TemplateWorkflow from "./pages/TemplateWorkflow";
import LandingPage from "./pages/LandingPage";
import Customers from "./pages/Customers";
import Reports from "./pages/Reports";
import WorkflowBuilder from "./pages/WorkflowBuilder";
import Integrations from "./pages/Integrations";

import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Login from "./pages/Login";
import Register from "./pages/Register";
import {
  AuthProvider,
  useAuth,
} from "./context/AuthContext";
import { useState } from "react";

import {
  LayoutDashboard,
  ReceiptText,
  Package,
  Users,
  ChartColumn,
  Workflow,
  Blocks,
  Plug,
  Settings as SettingsIcon,
  Search,
  Bell,
  ChevronDown,
  Menu,
  X
} from "lucide-react";

import "./App.css";

// ===============================

// MENU SIDEBAR
// ===============================

const menuItems = [
  { name: "Dashboard", icon: LayoutDashboard },
  { name: "Transaksi", icon: ReceiptText },
  { name: "Produk & Stok", icon: Package },
  { name: "Pelanggan", icon: Users },
  { name: "Laporan", icon: ChartColumn },
  { name: "Workflow Builder", icon: Workflow, tag: "Utama" },
  { name: "Template", icon: Blocks },
  { name: "Integrasi", icon: Plug, tag: "QRIS & WA" },
  { name: "Pengaturan", icon: SettingsIcon },
];

// ===============================
// PLACEHOLDER PAGE
// ===============================

function PlaceholderPage({ title }) {
  return (
    <div className="placeholder panel">
      <div className="placeholder-icon">
        <Blocks size={30} />
      </div>
      <h2>{title}</h2>
      <p>Halaman {title} akan kita bangun pada tahap berikutnya.</p>
      <span>UMKM-Builder • Depot Rasa Nusantara</span>
    </div>
  );
}

// ===============================
// MAIN APP / DASHBOARD
// ===============================

function MainApp() {
  const { user, business } = useAuth();

  const [activePage, setActivePage] = useState("Dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="app-shell">
      <aside className={`sidebar ${sidebarOpen ? "sidebar-open" : ""}`}>
        <div className="brand">
          <div className="brand-mark">U</div>
          <strong>UMKM-Builder</strong>
          <span>OPERASIONAL</span>

          <button
            className="close-sidebar"
            onClick={() => setSidebarOpen(false)}
          >
            <X />
          </button>
        </div>

        <div className="store-card">
          <strong>{business?.name || "Bisnis Saya"}</strong>
          <span>
            {user?.role || "Anggota"} {"\u2022"} UMKM Builder
          </span>
        </div>

        <nav>
          {menuItems.map(({ name, icon: Icon, tag }) => (
            <button
              key={name}
              className={`nav-item ${activePage === name ? "active" : ""}`}
              onClick={() => {
                setActivePage(name);
                setSidebarOpen(false);
              }}
            >
              <Icon size={18} />
              <span>{name}</span>
              {tag && <small>{tag}</small>}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="subscription">
            LANGGANAN
            <br />
            <strong>Paket Usaha Aktif</strong>
          </div>

          <button className="help-button">
            ▣ Bantuan WhatsApp
          </button>
        </div>
      </aside>

      {sidebarOpen && (
        <div
          className="overlay"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <main className="main-area">
        <header className="topbar">
          <button
            className="menu-toggle"
            onClick={() => setSidebarOpen(true)}
          >
            <Menu />
          </button>

          <div className="breadcrumb">
            UMKM <span>/</span> <strong>Operasional</strong>
          </div>

          <div className="search-box">
            <Search size={17} />
            <input placeholder="Cari transaksi, produk, atau alur kerja..." />
          </div>

          <div className="date-box">
            <span>
              {new Date().toLocaleDateString("id-ID", {
                weekday: "long",
                day: "numeric",
                month: "long",
                year: "numeric",
              })}
            </span>
          </div>

          <button className="notification">
            <Bell size={19} />
            <i />
          </button>

          <div className="profile">
            <div className="avatar">
              {(user?.name || "U").trim().charAt(0).toUpperCase()}
            </div>

            <div>
              <strong>{user?.name || "Pengguna"}</strong>
              <small>{user?.role || "Anggota"}</small>
            </div>

            <ChevronDown size={15} />
          </div>
        </header>

        <div className="page-content">
          {activePage === "Dashboard" ? (
            <Dashboard />
          ) : activePage === "Produk & Stok" ? (
            <ProductStock />
          ) : activePage === "Transaksi" ? (
            <Transactions />
          ) : activePage === "Pengaturan" ? (
            <SettingsPage />
          ) : activePage === "Template" ? (
            <TemplateWorkflow onNavigate={setActivePage} />
          ) : activePage === "Pelanggan" ? (
            <Customers />
          ) : activePage === "Laporan" ? (
            <Reports />
          ) : activePage === "Workflow Builder" ? (
            <WorkflowBuilder />
          ) : activePage === "Integrasi" ? (
            <Integrations />
          ) : (
            <PlaceholderPage title={activePage} />
          )}
        </div>
      </main>
    </div>
  );
}

function ProtectedRoute({ children }) {
  const { isAuthenticated, authInitializing } = useAuth();

  if (authInitializing) {
    return (
      <div className="auth-loading">
        Memeriksa sesi pengguna...
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return children;
}

// ===============================
// APP ROUTER / LOGIN REGISTER
// ===============================

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
        <Route
          path="/"
          element={<LandingPage />}
        />

        <Route
          path="/login"
          element={<Login />}
        />

        <Route
          path="/register"
          element={<Register />}
        />

        <Route
          path="/app/*"
          element={
            <ProtectedRoute>
              <MainApp />
            </ProtectedRoute>
          }
        />

        <Route
          path="*"
          element={<Navigate to="/" replace />}
        />
      </Routes>
    </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
