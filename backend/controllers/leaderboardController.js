const User = require("../models/User");
const QuizAttempt = require("../models/QuizAttempt");
const AppError = require("../utils/AppError");
const asyncHandler = require("../utils/asyncHandler");
const { RANK_SORT, getRank } = require("../utils/rank");

// GET /api/leaderboard   -> every player, already ranked, straight from MongoDB
exports.getLeaderboard = asyncHandler(async (req, res) => {
  const users = await User.find().sort(RANK_SORT).limit(500);
  const players = users.map((u, i) => ({ ...u.toPublic(), rank: i + 1, isYou: String(u._id) === String(req.user._id) }));
  res.json({ success: true, count: players.length, players });
});

// GET /api/leaderboard/stats   -> site-wide numbers for the About page
exports.getStats = asyncHandler(async (req, res) => {
  const [totalPlayers, totalQuizzes, agg] = await Promise.all([
    User.countDocuments(),
    QuizAttempt.countDocuments(),
    QuizAttempt.aggregate([{ $group: { _id: null, questions: { $sum: "$totalQuestions" } } }]),
  ]);
  res.json({ success: true, stats: { totalPlayers, totalQuizzes, totalQuestions: agg[0] ? agg[0].questions : 0 } });
});

// GET /api/leaderboard/:id   -> one player's PUBLIC card (no email, no history)
exports.getPlayer = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw new AppError("Player not found.", 404);
  res.json({ success: true, player: { ...user.toPublic(), rank: await getRank(user), isYou: String(user._id) === String(req.user._id) } });
});
