const User = require("../models/User");
const AppError = require("../utils/AppError");
const asyncHandler = require("../utils/asyncHandler");
const { validateRegister, validateLogin } = require("../utils/validate");
const { sendToken, clearToken } = require("../utils/token");

// POST /api/auth/register
exports.register = asyncHandler(async (req, res) => {
  const { username, email, password } = validateRegister(req.body);

  if (await User.exists({ email })) throw new AppError("This email is already registered.", 409);
  if (await User.exists({ usernameKey: username.toLowerCase() })) throw new AppError("This username is already taken.", 409);

  // role is NEVER read from the request body: nobody can register as admin.
  const user = await User.create({ username, email, password });

  sendToken(res, user._id);
  res.status(201).json({ success: true, user });
});

// A hash of nothing in particular; compared when the user is not found so that
// "unknown user" and "wrong password" take about the same time.
const DUMMY_HASH = "$2a$12$C6UzMDM.H6dfI/f/IKcEeO5pQ0v5y1nF1bX5vZt0cYcKJm9Zy1Y2K";

// POST /api/auth/login   { identifier (email or username), password }
exports.login = asyncHandler(async (req, res) => {
  const { identifier, password } = validateLogin(req.body);
  const key = identifier.toLowerCase();

  const user = await User.findOne({ $or: [{ email: key }, { usernameKey: key }] }).select("+password");
  const ok = user ? await user.comparePassword(password) : await require("bcryptjs").compare(password, DUMMY_HASH).then(() => false);
  if (!user || !ok) throw new AppError("Invalid email/username or password.", 401);

  sendToken(res, user._id);
  res.json({ success: true, user });
});

// POST /api/auth/logout
exports.logout = (req, res) => {
  clearToken(res);
  res.json({ success: true, message: "Logged out." });
};

// GET /api/auth/me   (protected)
exports.me = (req, res) => res.json({ success: true, user: req.user });
