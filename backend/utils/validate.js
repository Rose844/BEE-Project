const AppError = require("./AppError");

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const USERNAME_RE = /^[A-Za-z0-9_.-]{3,20}$/;

const str = (v) => (typeof v === "string" ? v.trim() : "");

function fail(errors) {
  if (errors.length) throw new AppError(errors[0], 400, errors);
}

function validateRegister(body = {}) {
  const errors = [];
  const username = str(body.username);
  const email = str(body.email).toLowerCase();
  const password = typeof body.password === "string" ? body.password : "";
  if (!USERNAME_RE.test(username)) errors.push("Username must be 3-20 characters: letters, numbers, _ . -");
  if (!EMAIL_RE.test(email)) errors.push("Please enter a valid email address.");
  if (password.length < 6) errors.push("Password must contain at least 6 characters.");
  if (password.length > 72) errors.push("Password is too long (max 72 characters).");
  fail(errors);
  return { username, email, password };
}

function validateLogin(body = {}) {
  const identifier = str(body.identifier || body.email || body.username);
  const password = typeof body.password === "string" ? body.password : "";
  if (!identifier || !password) throw new AppError("Email/username and password are required.", 400);
  return { identifier, password };
}

function validateProfileUpdate(body = {}) {
  const errors = [];
  const out = {};
  if (body.username !== undefined) {
    out.username = str(body.username);
    if (!USERNAME_RE.test(out.username)) errors.push("Username must be 3-20 characters: letters, numbers, _ . -");
  }
  if (body.email !== undefined) {
    out.email = str(body.email).toLowerCase();
    if (!EMAIL_RE.test(out.email)) errors.push("Please enter a valid email address.");
  }
  if (body.newPassword) {
    out.newPassword = String(body.newPassword);
    out.currentPassword = String(body.currentPassword || "");
    if (out.newPassword.length < 6 || out.newPassword.length > 72) errors.push("New password must be 6-72 characters.");
    if (!out.currentPassword) errors.push("Current password is required to set a new password.");
  }
  fail(errors);
  return out;
}

module.exports = { validateRegister, validateLogin, validateProfileUpdate };
