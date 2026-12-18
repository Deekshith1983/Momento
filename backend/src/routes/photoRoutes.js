const express = require("express");

const authenticateToken = require("../middleware/authMiddleware");
const {
  uploadPhoto,
  downloadPhotoFile,
  deletePhoto,
} = require("../controllers/photoController");

const router = express.Router();

router.use(authenticateToken);

router.post("/upload", uploadPhoto);
router.get("/:id/file", downloadPhotoFile);
router.delete("/:id", deletePhoto);

module.exports = router;
