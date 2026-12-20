const express = require("express");
const router = express.Router();

const authenticateToken = require("../middleware/authMiddleware");
const requireRole = require("../middleware/requireRole");

const businessController = require("../controllers/businessController");

// GET profil bisnis
router.get(
  "/",
  authenticateToken,
  businessController.getBusinessProfile
);

// GET daftar anggota bisnis
router.get(
  "/members",
  authenticateToken,
  businessController.getBusinessMembers
);

// GET pengaturan bisnis
router.get(
  "/settings",
  authenticateToken,
  businessController.getBusinessSettings
);

// UPDATE pengaturan bisnis
router.put(
  "/settings",
  authenticateToken,
  requireRole("owner", "admin"),
  businessController.updateBusinessSettings
);

// UPDATE profil bisnis
router.put(
  "/",
  authenticateToken,
  requireRole("owner", "admin"),
  businessController.updateBusinessProfile
);

module.exports = router;
