const express = require("express");
const router = express.Router();

const authenticateToken = require("../middleware/authMiddleware");
const requireRole = require("../middleware/requireRole");
const {
  getIntegrations,
  getIntegrationByProvider,
  saveIntegration,
  disconnectIntegration,
} = require("../controllers/integrationController");

router.get("/", authenticateToken, getIntegrations);
router.get("/:provider", authenticateToken, getIntegrationByProvider);
router.put(
  "/:provider",
  authenticateToken,
  requireRole("owner", "admin"),
  saveIntegration
);
router.delete(
  "/:provider",
  authenticateToken,
  requireRole("owner", "admin"),
  disconnectIntegration
);

module.exports = router;