const User = require("../models/User");
const AppError = require("../utils/AppError");
const asyncHandler = require("../utils/asyncHandler");
const { validateProfileUpdate } = require("../utils/validate");
const { getRank } = require("../utils/rank");
const { hasImageSignature, deleteUploadedFile } = require("../middleware/upload");
const fs = require("fs");
const path = require("path");

// GET /api/users/profile
exports.getProfile = asyncHandler(async (req, res) => {
  res.json({ success: true, user: req.user, rank: await getRank(req.user) });
});

// PUT /api/users/profile   (JSON or multipart/form-data)
// Always edits req.user (the logged-in user). There is NO :id parameter, so one
// user can never modify another user's profile or picture.
exports.updateProfile = asyncHandler(async (req, res) => {
  const newFile = req.file ? `/uploads/avatars/${req.file.filename}` : null;
  const discardNewFile = () => newFile && deleteUploadedFile(newFile);

  try {
    if (req.file && !hasImageSignature(req.file.path)) {
      throw new AppError("The uploaded file is not a valid JPEG, PNG or WebP image.", 400);
    }
    const changes = validateProfileUpdate(req.body);
    const user = await User.findById(req.user.id).select("+password");

    if (changes.username && changes.username.toLowerCase() !== user.username.toLowerCase()) {
      if (await User.exists({ usernameKey: changes.username.toLowerCase(), _id: { $ne: user._id } })) {
        throw new AppError("This username is already taken.", 409);
      }
    }
    if (changes.username) user.username = changes.username;

    if (changes.email && changes.email !== user.email) {
      if (await User.exists({ email: changes.email, _id: { $ne: user._id } })) {
        throw new AppError("This email is already registered.", 409);
      }
      user.email = changes.email;
    }
    if (changes.newPassword) {
      if (!(await user.comparePassword(changes.currentPassword))) throw new AppError("Current password is incorrect.", 401);
      user.password = changes.newPassword; // hashed by the pre-save hook
    }

    const oldPicture = user.profilePicture;
    if (newFile) user.profilePicture = newFile;

    await user.save();
    if (newFile && oldPicture) deleteUploadedFile(oldPicture);

    res.json({ success: true, user, rank: await getRank(user) });
  } catch (err) {
    discardNewFile();
    throw err;
  }
});

// GET /api/users   (admin only - see routes)
exports.getAllUsers = asyncHandler(async (req, res) => {
  const users = await User.find().sort({ createdAt: -1 });
  res.json({ success: true, count: users.length, users });
});

// GET /api/users/:id   (admin, or the user themself)
exports.getUserById = asyncHandler(async (req, res) => {
  if (req.user.role !== "admin" && String(req.user._id) !== req.params.id) {
    throw new AppError("You can only view your own account.", 403);
  }
  const user = await User.findById(req.params.id);
  if (!user) throw new AppError("User not found.", 404);
  res.json({ success: true, user, rank: await getRank(user) });
});
