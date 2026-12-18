const express = require("express");

const authenticateToken = require("../middleware/authMiddleware");
const { pushChanges, pullChanges } = require("../controllers/syncController");

const router = express.Router();

router.use(authenticateToken);

router.post("/push", pushChanges);
router.get("/pull", pullChanges);

module.exports = router;
