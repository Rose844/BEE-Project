const jwt = require("jsonwebtoken");
const User = require("../models/User");
const AppError = require("../utils/AppError");
const asyncHandler = require("../utils/asyncHandler");
const { COOKIE_NAME } = require("../utils/token");

// AUTHENTICATION: "who are you?"
// Reads the JWT from the HTTP-only cookie (or an Authorization: Bearer header),
// verifies signature + expiry, loads the user from MongoDB and puts it on req.user.
const protect = asyncHandler(async (req, res, next) => {
  let token = req.cookies && req.cookies[COOKIE_NAME];
  const header = req.headers.authorization;
  if (!token && header && header.startsWith("Bearer ")) token = header.slice(7);
  if (!token) throw new AppError("Not authenticated. Please log in.", 401);

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch (err) {
    throw new AppError(err.name === "TokenExpiredError" ? "Session expired. Please log in again." : "Invalid token. Please log in again.", 401);
  }

  const user = await User.findById(payload.id);
  if (!user) throw new AppError("This account no longer exists.", 401);
  req.user = user; // fresh from DB, so role changes / deletions take effect immediately
  next();
});

module.exports = { protect };
