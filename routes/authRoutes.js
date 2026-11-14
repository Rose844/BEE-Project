const router = require("express").Router();
const rateLimit = require("express-rate-limit");
const { register, login, logout, me } = require("../controllers/authController");
const { protect } = require("../middleware/auth");

// Slows down password-guessing. Disabled while running automated tests.
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => process.env.NODE_ENV === "test",
  message: { success: false, message: "Too many attempts. Please try again in 15 minutes." },
});

router.post("/register", authLimiter, register);
router.post("/login", authLimiter, login);
router.post("/logout", logout);
router.get("/me", protect, me);

module.exports = router;
