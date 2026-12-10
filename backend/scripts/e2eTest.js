// End-to-end test of the 12 scenarios. Needs a running MongoDB.
//   MONGO_URI=mongodb://127.0.0.1:27017/quiz_arena_test npm test
// WARNING: it DROPS the database in MONGO_URI. Use a throw-away database name!
process.env.NODE_ENV = "test";
process.env.JWT_SECRET = process.env.JWT_SECRET || "test_secret_test_secret_123456";
const mongoose = require("mongoose");
const connectDB = require("../config/db");
const fs = require("fs");
const path = require("path");

let pass = 0, failed = 0;
const check = (name, cond, extra = "") => {
  if (cond) { pass++; console.log("  PASS", name); } else { failed++; console.log("  FAIL", name, extra); }
};

// Tiny cookie-aware client
function client(base) {
  let cookie = "";
  return async (method, url, body, opts = {}) => {
    const headers = { ...(cookie && { cookie }) };
    let payload;
    if (body instanceof FormData) payload = body;
    else if (body) { headers["content-type"] = "application/json"; payload = JSON.stringify(body); }
    const res = await fetch(base + url, { method, headers, body: payload, redirect: "manual" });
    const set = res.headers.getSetCookie ? res.headers.getSetCookie() : [];
    for (const c of set) cookie = c.startsWith("token=;") || c.includes("Expires=Thu, 01 Jan 1970") ? "" : c.split(";")[0];
    let json = null;
    try { json = await res.json(); } catch {}
    return { status: res.status, json, setCookie: set };
  };
}

(async () => {
  const uri = process.env.MONGO_URI;
  if (!uri) throw new Error("Set MONGO_URI to a throw-away test database.");
  await connectDB(uri);
  await mongoose.connection.dropDatabase();
  const User = require("../models/User");
  await User.init();

  const app = require("../app");
  const server = app.listen(0);
  const base = `http://127.0.0.1:${server.address().port}`;
  const alice = client(base), bob = client(base), admin = client(base), anon = client(base);

  console.log("\n1. Registration");
  let r = await alice("POST", "/api/auth/register", { username: "Alice", email: "Alice@Example.com", password: "secret1" });
  check("new user can register (201)", r.status === 201 && r.json.user.username === "Alice");
  check("cookie is HttpOnly + SameSite=Lax", /HttpOnly/i.test(r.setCookie[0]) && /SameSite=Lax/i.test(r.setCookie[0]));
  check("response never contains password", !JSON.stringify(r.json).includes("secret1") && !("password" in r.json.user));
  r = await alice("POST", "/api/auth/register", { username: "alice2", email: "alice@example.com", password: "secret1" });
  check("duplicate email rejected (409)", r.status === 409);
  r = await alice("POST", "/api/auth/register", { username: "ALICE", email: "x@example.com", password: "secret1" });
  check("duplicate username (any case) rejected (409)", r.status === 409);
  r = await anon("POST", "/api/auth/register", { username: "a", email: "bad", password: "1" });
  check("invalid input rejected (400)", r.status === 400);
  r = await anon("POST", "/api/auth/register", { username: "Mallory", email: "m@example.com", password: "secret1", role: "admin" });
  check("cannot self-register as admin", r.status === 201 && r.json.user.role === "user");

  console.log("\n2-3. Stored in MongoDB, password hashed");
  const doc = await User.findOne({ email: "alice@example.com" }).select("+password");
  check("user exists in MongoDB", !!doc);
  check("password is a bcrypt hash", /^\$2[aby]\$12\$/.test(doc.password) && doc.password !== "secret1");

  console.log("\n4. Login");
  r = await anon("POST", "/api/auth/login", { identifier: "alice@example.com", password: "wrong" });
  check("wrong password -> 401", r.status === 401);
  r = await anon("POST", "/api/auth/login", { identifier: "nobody", password: "secret1" });
  check("unknown user -> 401 (same message)", r.status === 401);
  r = await anon("POST", "/api/auth/login", { identifier: { $ne: "" }, password: { $ne: "" } });
  check("NoSQL-injection object rejected", r.status === 400 || r.status === 401);
  r = await bob("POST", "/api/auth/register", { username: "Bob", email: "bob@example.com", password: "secret2" });
  r = await alice("POST", "/api/auth/login", { identifier: "alice", password: "secret1" });
  check("login by username works", r.status === 200 && r.json.user.email === "alice@example.com");
  r = await alice("GET", "/api/auth/me");
  check("GET /me returns logged-in user", r.status === 200 && r.json.user.username === "Alice");

  console.log("\n5. Protected APIs without login");
  for (const [m, u] of [["GET", "/api/auth/me"], ["GET", "/api/users/profile"], ["GET", "/api/leaderboard"], ["GET", "/api/quiz/history"], ["POST", "/api/quiz/start"], ["GET", "/api/admin/dashboard"]]) {
    r = await client(base)(m, u, m === "POST" ? {} : undefined);
    check(`${m} ${u} -> 401`, r.status === 401);
  }
  const anonBad = await fetch(base + "/api/auth/me", { headers: { cookie: "token=not.a.jwt" } });
  check("tampered token -> 401", anonBad.status === 401);
  const jwt = require("jsonwebtoken");
  const expired = jwt.sign({ id: doc._id }, process.env.JWT_SECRET, { expiresIn: -10 });
  const exp = await fetch(base + "/api/auth/me", { headers: { cookie: "token=" + expired } });
  check("expired token -> 401", exp.status === 401 && (await exp.json()).message.includes("expired"));

  console.log("\n6. Normal user vs admin APIs");
  for (const [m, u] of [["GET", "/api/users"], ["GET", "/api/admin/dashboard"], ["GET", "/api/admin/attempts"], ["DELETE", `/api/admin/users/${doc._id}`]]) {
    r = await alice(m, u);
    check(`user ${m} ${u} -> 403`, r.status === 403);
  }
  const bobId = (await User.findOne({ email: "bob@example.com" }))._id;
  r = await alice("GET", `/api/users/${bobId}`);
  check("user cannot read another account (403)", r.status === 403);

  console.log("\n7-8. Quiz + permanent results (server-side scoring)");
  r = await alice("POST", "/api/quiz/start", { topic: "Hacking" });
  check("unknown topic rejected (400)", r.status === 400);
  r = await alice("POST", "/api/quiz/start", { topic: "JavaScript" });
  check("quiz starts, 10 questions", r.status === 200 && r.json.questions.length === 10);
  check("answers are NOT sent to browser", !JSON.stringify(r.json).includes('"answer"'));
  const quizId = r.json.quizId;
  // We peek at the server-side session only to simulate a player who answers 4 correctly
  r = await bob("POST", "/api/quiz/submit", { quizId });
  check("another user cannot submit my quiz (400)", r.status === 400);
  r = await alice("POST", "/api/quiz/answer", { quizId, index: 0, answer: "definitely-wrong" });
  check("answer recorded, marked wrong, correct answer revealed only now", r.status === 200 && r.json.correct === false && typeof r.json.correctAnswer === "string");
  r = await alice("POST", "/api/quiz/answer", { quizId, index: 0, answer: r.json.correctAnswer });
  check("answers are locked (cannot change a given answer) -> 409", r.status === 409);
  r = await bob("POST", "/api/quiz/answer", { quizId, index: 1, answer: "x" });
  check("another user cannot answer my quiz (400)", r.status === 400);
  // cheat attempt: claiming a score / time is ignored
  r = await alice("POST", "/api/quiz/submit", { quizId, score: 9999, timeTaken: 1, correctAnswers: 10 });
  check("submit ok (201)", r.status === 201);
  check("forged score ignored (score 0)", r.json.attempt.score === 0 && r.json.attempt.correctAnswers === 0 && r.json.attempt.incorrectAnswers === 10);
  const attemptId = r.json.attempt.id;
  r = await alice("POST", "/api/quiz/submit", { quizId });
  check("quiz cannot be submitted twice", r.status === 400);

  // Second quiz: answer 6 correctly (we read the right answers from the server-side session, white-box)
  r = await alice("POST", "/api/quiz/start", { topic: "JavaScript" });
  const qid2 = r.json.quizId;
  const store = require("../utils/quizSessions")._debugAnswers(qid2);
  for (let i = 0; i < 6; i++) await alice("POST", "/api/quiz/answer", { quizId: qid2, index: i, answer: store[i] });
  r = await alice("POST", "/api/quiz/submit", { quizId: qid2 }); // 4 unanswered = wrong
  check("6 correct -> server computes score 60", r.status === 201 && r.json.attempt.score === 60 && r.json.attempt.correctAnswers === 6 && r.json.attempt.incorrectAnswers === 4);
  const aliceDb = await User.findOne({ email: "alice@example.com" });
  check("user totals updated in MongoDB", aliceDb.totalScore === 60 && aliceDb.quizzesPlayed === 2 && aliceDb.correctAnswers === 6 && aliceDb.totalQuestions === 20);
  const QuizAttempt = require("../models/QuizAttempt");
  check("attempts stored in MongoDB", (await QuizAttempt.countDocuments({ user: aliceDb._id })) === 2);

  console.log("\n9. Leaderboard from DB");
  r = await bob("POST", "/api/quiz/start", { topic: "JavaScript" });
  const bobQ = r.json.quizId;
  const bobAns = require("../utils/quizSessions")._debugAnswers(bobQ);
  for (let i = 0; i < bobAns.length; i++) await bob("POST", "/api/quiz/answer", { quizId: bobQ, index: i, answer: bobAns[i] });
  await bob("POST", "/api/quiz/submit", { quizId: bobQ });
  r = await alice("GET", "/api/leaderboard");
  check("leaderboard sorted by score: Bob(100) then Alice(60)", r.json.players[0].username === "Bob" && r.json.players[0].totalScore === 100 && r.json.players[1].username === "Alice" && r.json.players[0].rank === 1);
  check("leaderboard flags current user + hides emails", r.json.players.find((p) => p.username === "Alice").isYou === true && !JSON.stringify(r.json).includes("@example.com"));
  r = await alice("GET", "/api/leaderboard/stats");
  check("site stats calculated", r.json.stats.totalPlayers === 3 && r.json.stats.totalQuizzes === 3 && r.json.stats.totalQuestions === 30);

  console.log("\n11. Quiz history");
  r = await alice("GET", "/api/quiz/history");
  check("own history lists 2 attempts, newest first", r.json.count === 2 && r.json.attempts[0].score === 60);
  r = await alice("GET", `/api/quiz/history/${attemptId}`);
  check("own attempt by id", r.status === 200);
  const bobAttempt = (await QuizAttempt.findOne({ user: bobId }))._id;
  r = await alice("GET", `/api/quiz/history/${bobAttempt}`);
  check("another user's attempt -> 403", r.status === 403);
  r = await alice("GET", "/api/quiz/history/not-an-id");
  check("malformed id -> 400", r.status === 400);

  console.log("\n10. Profile update + Multer upload");
  r = await alice("PUT", "/api/users/profile", { username: "Bob" });
  check("cannot take someone else's username (409)", r.status === 409);
  r = await alice("PUT", "/api/users/profile", { username: "AliceW" });
  check("username update saved", r.status === 200 && r.json.user.username === "AliceW");
  r = await alice("PUT", "/api/users/profile", { newPassword: "newpass99", currentPassword: "nope" });
  check("password change needs correct current password (401)", r.status === 401);
  r = await alice("PUT", "/api/users/profile", { newPassword: "newpass99", currentPassword: "secret1" });
  check("password changed", r.status === 200);
  r = await anon("POST", "/api/auth/login", { identifier: "alice@example.com", password: "newpass99" });
  check("can log in with new password", r.status === 200);
  const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==", "base64");
  let fd = new FormData(); fd.append("profilePicture", new Blob([png], { type: "image/png" }), "me.png");
  r = await alice("PUT", "/api/users/profile", fd);
  check("PNG upload accepted", r.status === 200 && /^\/uploads\/avatars\/.+\.png$/.test(r.json.user.profilePicture));
  const pic1 = r.json.user.profilePicture;
  const img = await fetch(base + pic1);
  check("uploaded picture is served", img.status === 200 && img.headers.get("content-type") === "image/png");
  fd = new FormData(); fd.append("profilePicture", new Blob([png], { type: "image/png" }), "me2.png");
  r = await alice("PUT", "/api/users/profile", fd);
  check("second upload replaces picture", r.status === 200 && r.json.user.profilePicture !== pic1);
  check("old file deleted from disk", !fs.existsSync(path.join(__dirname, "../uploads/avatars", path.basename(pic1))));
  fd = new FormData(); fd.append("profilePicture", new Blob(["<script>alert(1)</script>"], { type: "text/html" }), "x.html");
  r = await alice("PUT", "/api/users/profile", fd);
  check("HTML file rejected (400)", r.status === 400);
  fd = new FormData(); fd.append("profilePicture", new Blob(["not really a png"], { type: "image/png" }), "fake.png");
  r = await alice("PUT", "/api/users/profile", fd);
  check("fake PNG (bad magic bytes) rejected (400)", r.status === 400);
  fd = new FormData(); fd.append("profilePicture", new Blob([Buffer.alloc(3 * 1024 * 1024, 1)], { type: "image/png" }), "big.png");
  r = await alice("PUT", "/api/users/profile", fd);
  check("3 MB file rejected (400)", r.status === 400);
  r = await alice("GET", "/api/leaderboard");
  check("leaderboard shows the picture path", !!r.json.players.find((p) => p.username === "AliceW").profilePicture);
  const leftovers = fs.readdirSync(path.join(__dirname, "../uploads/avatars")).length;
  check("no orphan files left in uploads/", leftovers === 1, `found ${leftovers}`);

  console.log("\nAdmin features");
  await User.create({ username: "root", email: "root@example.com", password: "adminpass1", role: "admin" });
  r = await admin("POST", "/api/auth/login", { identifier: "root", password: "adminpass1" });
  check("admin logs in", r.status === 200 && r.json.user.role === "admin");
  r = await admin("GET", "/api/admin/dashboard");
  check("admin dashboard", r.status === 200 && r.json.stats.totalUsers === 4 && r.json.stats.totalAttempts === 3);
  r = await admin("GET", "/api/users");
  check("admin lists all users", r.json.count === 4);
  r = await admin("GET", "/api/admin/attempts");
  check("admin sees all attempts with usernames", r.json.count === 3 && !!r.json.attempts[0].user.username);
  r = await admin("GET", `/api/quiz/history/${bobAttempt}`);
  check("admin can read any attempt", r.status === 200);
  r = await admin("DELETE", `/api/admin/users/${bobId}`);
  check("admin deletes user", r.status === 200);
  check("deleted user's attempts removed", (await QuizAttempt.countDocuments({ user: bobId })) === 0);
  r = await bob("GET", "/api/auth/me");
  check("deleted user's old cookie stops working", r.status === 401);
  const rootId = (await User.findOne({ username: "root" }))._id;
  r = await admin("DELETE", `/api/admin/users/${rootId}`);
  check("admin cannot delete self", r.status === 400);

  console.log("\n12. Logout + static frontend");
  r = await alice("POST", "/api/auth/logout");
  check("logout clears cookie", r.status === 200 && /token=;/.test(r.setCookie[0]));
  r = await alice("GET", "/api/auth/me");
  check("after logout /me -> 401", r.status === 401);
  const page = await fetch(base + "/html/dashboard.html");
  check("frontend pages are served", page.status === 200 && (await page.text()).includes("Quiz"));
  check("CSP header present", !!page.headers.get("content-security-policy"));

  console.log(`\n${pass} passed, ${failed} failed`);
  // cleanup uploads created by the test
  for (const f of fs.readdirSync(path.join(__dirname, "../uploads/avatars"))) fs.unlinkSync(path.join(__dirname, "../uploads/avatars", f));
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
  server.close();
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
