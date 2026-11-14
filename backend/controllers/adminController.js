const User = require("../models/User");
const QuizAttempt = require("../models/QuizAttempt");
const AppError = require("../utils/AppError");
const asyncHandler = require("../utils/asyncHandler");
const { RANK_SORT } = require("../utils/rank");
const { deleteUploadedFile } = require("../middleware/upload");

// GET /api/admin/dashboard
exports.dashboard = asyncHandler(async (req, res) => {
  const [totalUsers, totalAdmins, totalAttempts, recentUsers, recentAttempts, topPlayers] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ role: "admin" }),
    QuizAttempt.countDocuments(),
    User.find().sort({ createdAt: -1 }).limit(5),
    QuizAttempt.find().sort({ attemptDate: -1 }).limit(10).populate("user", "username"),
    User.find().sort(RANK_SORT).limit(5),
  ]);
  res.json({ success: true, stats: { totalUsers, totalAdmins, totalAttempts }, recentUsers, recentAttempts, topPlayers });
});

// GET /api/admin/attempts   -> all quiz attempts of all users
exports.getAllAttempts = asyncHandler(async (req, res) => {
  const limit = Math.min(parseInt(req.query.limit, 10) || 200, 1000);
  const attempts = await QuizAttempt.find().sort({ attemptDate: -1 }).limit(limit).populate("user", "username");
  res.json({ success: true, count: attempts.length, attempts });
});

// DELETE /api/admin/users/:id
exports.deleteUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw new AppError("User not found.", 404);
  if (String(user._id) === String(req.user._id)) throw new AppError("You cannot delete your own admin account.", 400);
  if (user.role === "admin") throw new AppError("Admin accounts cannot be deleted through the API.", 403);

  await QuizAttempt.deleteMany({ user: user._id }); // keep the database consistent
  deleteUploadedFile(user.profilePicture);
  await user.deleteOne();
  res.json({ success: true, message: `User "${user.username}" and their quiz attempts were deleted.` });
});

// PATCH /api/admin/users/:id/role   { role: "user" | "admin" }
exports.setRole = asyncHandler(async (req, res) => {
  const { role } = req.body;
  if (!["user", "admin"].includes(role)) throw new AppError('role must be "user" or "admin".', 400);
  if (String(req.params.id) === String(req.user._id)) throw new AppError("You cannot change your own role.", 400);
  const user = await User.findById(req.params.id);
  if (!user) throw new AppError("User not found.", 404);
  user.role = role;
  await user.save();
  res.json({ success: true, user });
});
