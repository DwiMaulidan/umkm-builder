
const express = require("express");
const router = express.Router();

const authenticateToken = require("../middleware/authMiddleware");

const {
  getProfile,
  updateProfile,
} = require("../controllers/profileController");

// GET profil
router.get("/", authenticateToken, getProfile);

// UPDATE profil
router.put("/", authenticateToken, updateProfile);

module.exports = router;
