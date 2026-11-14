const router = require("express").Router();
const { getProfile, updateProfile, getAllUsers, getUserById } = require("../controllers/userController");
const { protect } = require("../middleware/auth");
const { authorize } = require("../middleware/role");
const { uploadAvatar } = require("../middleware/upload");

// Middleware runs left to right: authenticate -> (authorize) -> parse upload -> controller
router.get("/profile", protect, getProfile);
router.put("/profile", protect, uploadAvatar, updateProfile);
router.get("/", protect, authorize("admin"), getAllUsers);
router.get("/:id", protect, getUserById); // controller allows admin or self only

module.exports = router;
