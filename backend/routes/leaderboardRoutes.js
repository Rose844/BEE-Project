const router = require("express").Router();
const { getLeaderboard, getStats, getPlayer } = require("../controllers/leaderboardController");
const { protect } = require("../middleware/auth");

router.use(protect);
router.get("/", getLeaderboard);
router.get("/stats", getStats);
router.get("/:id", getPlayer);

module.exports = router;
