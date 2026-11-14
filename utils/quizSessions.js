const crypto = require("crypto");
const { QUIZ_SESSION_TTL_MS } = require("../config/constants");

// In-memory store of quizzes that were started but not yet submitted.
// It holds the CORRECT ANSWERS, which never leave the server.
// (For several server instances you would move this into Redis/MongoDB.)
const sessions = new Map();

function create({ userId, topic, questions }) {
  const id = crypto.randomBytes(16).toString("hex");
  sessions.set(id, {
    userId: String(userId),
    topic,
    answers: questions.map((q) => q.answer), // the correct answers
    given: [],                               // what the player picked, filled by /api/quiz/answer
    startedAt: Date.now(),
    expiresAt: Date.now() + QUIZ_SESSION_TTL_MS,
  });
  return id;
}

// Look at a session without removing it (used while the quiz is in progress).
function get(id, userId) {
  const s = sessions.get(id);
  return s && s.userId === String(userId) && s.expiresAt >= Date.now() ? s : null;
}

// One-shot: a session can be submitted only once.
function take(id, userId) {
  const s = sessions.get(id);
  if (!s || s.userId !== String(userId) || s.expiresAt < Date.now()) return null;
  sessions.delete(id);
  return s;
}

setInterval(() => {
  const now = Date.now();
  for (const [id, s] of sessions) if (s.expiresAt < now) sessions.delete(id);
}, 10 * 60 * 1000).unref();

// Test helper only (lets the automated test act as a player who knows the answers).
const _debugAnswers = (id) => (process.env.NODE_ENV === "test" && sessions.get(id) ? sessions.get(id).answers : null);

module.exports = { create, get, take, _debugAnswers };
