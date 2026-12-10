const mongoose = require("mongoose");

const quizAttemptSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  category: { type: String, required: true, trim: true },
  score: { type: Number, required: true, min: 0 },
  totalQuestions: { type: Number, required: true, min: 1 },
  correctAnswers: { type: Number, required: true, min: 0 },
  incorrectAnswers: { type: Number, required: true, min: 0 },
  timeTaken: { type: Number, required: true, min: 0 }, // seconds
  attemptDate: { type: Date, default: Date.now },
});

quizAttemptSchema.index({ user: 1, attemptDate: -1 });

quizAttemptSchema.methods.toJSON = function () {
  const o = {
    id: this._id,
    category: this.category,
    score: this.score,
    totalQuestions: this.totalQuestions,
    correctAnswers: this.correctAnswers,
    incorrectAnswers: this.incorrectAnswers,
    timeTaken: this.timeTaken,
    attemptDate: this.attemptDate,
  };
  // When populated, expose who played (admin views).
  if (this.user && this.user.username) o.user = { id: this.user._id, username: this.user.username };
  else o.user = this.user;
  return o;
};

module.exports = mongoose.model("QuizAttempt", quizAttemptSchema);
