const jwt = require("jsonwebtoken");

const COOKIE_NAME = "token";

function signToken(userId) {
  return jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "7d",
  });
}

function cookieOptions() {
  const days = Number(process.env.COOKIE_MAX_AGE_DAYS) || 7;
  return {
    httpOnly: true,                                  // JavaScript cannot read it -> XSS cannot steal it
    sameSite: "lax",                                 // not sent on cross-site POSTs -> CSRF protection
    secure: process.env.NODE_ENV === "production",   // HTTPS only in production
    maxAge: days * 24 * 60 * 60 * 1000,
    path: "/",
  };
}

function sendToken(res, userId) {
  res.cookie(COOKIE_NAME, signToken(userId), cookieOptions());
}

function clearToken(res) {
  const { maxAge, ...opts } = cookieOptions();
  res.clearCookie(COOKIE_NAME, opts);
}

module.exports = { COOKIE_NAME, signToken, sendToken, clearToken };
