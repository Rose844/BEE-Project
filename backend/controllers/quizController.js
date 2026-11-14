const User = require("../models/User");
const QuizAttempt = require("../models/QuizAttempt");
const AppError = require("../utils/AppError");
const asyncHandler = require("../utils/asyncHandler");
const sessions = require("../utils/quizSessions");
const { getQuestions } = require("../utils/trivia");
const { getRank } = require("../utils/rank");
const { TOPICS, POINTS_PER_CORRECT } = require("../config/constants");

// POST /api/quiz/start   { topic }
// The SERVER fetches the questions and remembers the right answers.
// The browser only receives question text + options.
exports.startQuiz = asyncHandler(async (req, res) => {
  const topic = typeof req.body.topic === "string" ? req.body.topic : "";
  if (!Object.prototype.hasOwnProperty.call(TOPICS, topic)) {
    throw new AppError(`Unknown topic. Choose one of: ${Object.keys(TOPICS).join(", ")}`, 400);
  }
  const { questions, source } = await getQuestions(topic);
  const quizId = sessions.create({ userId: req.user._id, topic, questions });
  res.json({
    success: true,
    quizId,
    topic,
    source,
    questions: questions.map((q) => ({ question: q.question, options: q.options })),
  });
});

// POST /api/quiz/answer   { quizId, index, answer }
// Records the player's pick for one question and tells them if it was right
// (so the UI can show green/red immediately). An answer is LOCKED once given.
exports.answerQuestion = asyncHandler(async (req, res) => {
  const { quizId, index, answer } = req.body;
  if (typeof quizId !== "string" || !Number.isInteger(index) || typeof answer !== "string") {
    throw new AppError("quizId, index (integer) and answer (string) are required.", 400);
  }
  const session = sessions.get(quizId, req.user._id);
  if (!session) throw new AppError("This quiz does not exist, has expired, or was already submitted.", 400);
  if (index < 0 || index >= session.answers.length) throw new AppError("Question index out of range.", 400);
  if (session.given[index] !== undefined) throw new AppError("This question was already answered.", 409);

  session.given[index] = answer;
  const correctAnswer = session.answers[index];
  res.json({ success: true, correct: answer === correctAnswer, correctAnswer, points: answer === correctAnswer ? POINTS_PER_CORRECT : 0 });
});

// POST /api/quiz/submit   { quizId }
// Score, correct count and time are all calculated HERE from what the server
// recorded - nothing about the result is accepted from the browser.
exports.submitQuiz = asyncHandler(async (req, res) => {
  const { quizId } = req.body;
  if (typeof quizId !== "string") throw new AppError("quizId is required.", 400);

  const session = sessions.take(quizId, req.user._id);
  if (!session) throw new AppError("This quiz does not exist, has expired, or was already submitted.", 400);

  const total = session.answers.length;
  const correct = session.answers.filter((right, i) => session.given[i] === right).length; // unanswered = wrong
  const score = correct * POINTS_PER_CORRECT;
  const timeTaken = Math.max(1, Math.round((Date.now() - session.startedAt) / 1000));

  const attempt = await QuizAttempt.create({
    user: req.user._id,
    category: session.topic,
    score,
    totalQuestions: total,
    correctAnswers: correct,
    incorrectAnswers: total - correct,
    timeTaken,
  });

  // $inc is atomic: two quizzes finishing at the same time cannot overwrite each other.
  await User.updateOne(
    { _id: req.user._id },
    { $inc: { totalScore: score, quizzesPlayed: 1, correctAnswers: correct, totalQuestions: total, totalTime: timeTaken } }
  );
  const user = await User.findById(req.user._id);

  res.status(201).json({ success: true, attempt, rank: await getRank(user), totalScore: user.totalScore });
});

// GET /api/quiz/history   -> the logged-in user's own attempts (newest first)
exports.getHistory = asyncHandler(async (req, res) => {
  const limit = Math.min(parseInt(req.query.limit, 10) || 100, 500);
  const attempts = await QuizAttempt.find({ user: req.user._id }).sort({ attemptDate: -1 }).limit(limit);
  res.json({ success: true, count: attempts.length, attempts });
});

// GET /api/quiz/history/:id   -> one attempt (owner or admin only)
exports.getHistoryById = asyncHandler(async (req, res) => {
  const attempt = await QuizAttempt.findById(req.params.id);
  if (!attempt) throw new AppError("Attempt not found.", 404);
  if (req.user.role !== "admin" && String(attempt.user) !== String(req.user._id)) {
    throw new AppError("You can only view your own quiz attempts.", 403);
  }
  res.json({ success: true, attempt });
});
