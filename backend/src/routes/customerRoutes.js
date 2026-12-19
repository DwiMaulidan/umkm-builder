const express = require("express");
const router = express.Router();

const authenticateToken = require("../middleware/authMiddleware");
const requireRole = require("../middleware/requireRole");

const {
  getCustomers,
  getCustomerById,
  createCustomer,
  updateCustomer,
  deleteCustomer,
} = require("../controllers/customerController");

// Semua anggota bisnis boleh melihat pelanggan
router.get("/", authenticateToken, getCustomers);
router.get("/:id", authenticateToken, getCustomerById);

// Hanya owner dan admin yang boleh mengubah data pelanggan
router.post("/", authenticateToken, requireRole("owner", "admin"), createCustomer);
router.put("/:id", authenticateToken, requireRole("owner", "admin"), updateCustomer);
router.delete("/:id", authenticateToken, requireRole("owner", "admin"), deleteCustomer);

module.exports = router;
