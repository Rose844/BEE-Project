const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const userSchema = new mongoose.Schema(
  {
    username: {
      type: String, required: [true, "Username is required"], trim: true,
      minlength: [3, "Username must be at least 3 characters"],
      maxlength: [20, "Username must be at most 20 characters"],
      match: [/^[A-Za-z0-9_.-]+$/, "Username may contain letters, numbers, _ . -"],
    },
    // Lower-cased copy of username. It carries the UNIQUE index, which makes
    // "Rahul" and "rahul" count as the same name.
    usernameKey: { type: String, unique: true, select: false },
    email: {
      type: String, required: [true, "Email is required"], unique: true, trim: true, lowercase: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/, "Please enter a valid email"],
    },
    password: { type: String, required: true, minlength: 6, select: false }, // bcrypt hash, hidden by default
    profilePicture: { type: String, default: "" },                            // e.g. /uploads/avatars/xxx.png
    role: { type: String, enum: ["user", "admin"], default: "user" },
    totalScore: { type: Number, default: 0, min: 0 },
    quizzesPlayed: { type: Number, default: 0, min: 0 },
    correctAnswers: { type: Number, default: 0, min: 0 },
    totalQuestions: { type: Number, default: 0, min: 0 }, // needed for accuracy = correct / questions
    totalTime: { type: Number, default: 0, min: 0 },      // seconds
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

userSchema.index({ totalScore: -1, totalTime: 1 }); // speeds up the leaderboard sort

userSchema.pre("validate", function () {
  if (this.username) this.usernameKey = this.username.toLowerCase();
});

// Hash the password only when it was set/changed.
userSchema.pre("save", async function () {
  if (!this.isModified("password")) return;
  this.password = await bcrypt.hash(this.password, 12);
});

userSchema.methods.comparePassword = function (plain) {
  return bcrypt.compare(plain, this.password);
};

userSchema.virtual("accuracy").get(function () {
  return this.totalQuestions ? Math.round((this.correctAnswers / this.totalQuestions) * 100) : 0;
});

// Safe shape sent to the browser (never the password).
userSchema.methods.toJSON = function () {
  return {
    id: this._id,
    username: this.username,
    email: this.email,
    profilePicture: this.profilePicture,
    role: this.role,
    totalScore: this.totalScore,
    quizzesPlayed: this.quizzesPlayed,
    correctAnswers: this.correctAnswers,
    totalQuestions: this.totalQuestions,
    totalTime: this.totalTime,
    accuracy: this.accuracy,
    createdAt: this.createdAt,
  };
};

// What OTHER players may see (no email).
userSchema.methods.toPublic = function () {
  const { email, ...rest } = this.toJSON();
  return rest;
};

module.exports = mongoose.model("User", userSchema);
