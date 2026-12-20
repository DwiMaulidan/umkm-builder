require("dotenv").config();

if (!process.env.JWT_SECRET) {
  console.error("JWT_SECRET belum dikonfigurasi!");
  process.exit(1);
}

console.log("SUPABASE CONFIG CHECK:", {
  urlExists: Boolean(process.env.SUPABASE_URL),
  keyExists: Boolean(process.env.SUPABASE_ANON_KEY),
  jwtExists: Boolean(process.env.JWT_SECRET),
});

const express = require("express");
const cors = require("cors");
const pool = require("./config/database");
const authRoutes = require("./routes/authRoutes");
const authenticateToken = require("./middleware/authMiddleware");
const productRoutes = require("./routes/productRoutes");
const customerRoutes = require("./routes/customerRoutes");
const categoryRoutes = require("./routes/categoryRoutes");
const integrationRoutes = require("./routes/integrationRoutes");
const transactionRoutes = require("./routes/transactionRoutes");
const businessRoutes = require("./routes/businessRoutes");

const app = express();

app.use(cors());
app.use(express.json());

app.use("/api/auth", authRoutes);
app.use("/api/products", productRoutes);
app.use("/api/customers", customerRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/integrations", integrationRoutes);
app.use("/api/transactions", transactionRoutes);
app.use("/api/business", businessRoutes);

app.get("/", (req, res) => {
  res.json({
    message: "UMKM-Builder API is running!",
  });
});

app.get("/api/health/db", async (req, res) => {
  try {
    const result = await pool.query("SELECT NOW()");

    res.json({
      message: "Database connected successfully!",
      time: result.rows[0].now,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      message: "Database connection failed",
    });
  }
});

app.get("/api/auth/me", authenticateToken, (req, res) => {
  res.json({
    message: "Autentikasi berhasil!",
    user: req.user,
  });
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
