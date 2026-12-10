// OPTIONAL: fills the database with 8 demo players + quiz attempts so the leaderboard
// is not empty during your demo.   Run:  npm run seed:demo      (password for all: Demo@1234)
require("dotenv").config();
const mongoose = require("mongoose");
const connectDB = require("../config/db");
const User = require("../models/User");
const QuizAttempt = require("../models/QuizAttempt");
const { TOPICS } = require("../config/constants");

const names = ["Aarav", "Priya", "Rahul", "Ananya", "Kabir", "Simran", "Arjun", "Riya"];
const topics = Object.keys(TOPICS);

(async () => {
  await connectDB();
  for (let i = 0; i < names.length; i++) {
    const email = `${names[i].toLowerCase()}@demo.com`;
    if (await User.exists({ email })) continue;
    const user = await User.create({ username: names[i], email, password: "Demo@1234" });
    const games = 8 - i; // earlier names play more
    let score = 0, correct = 0, time = 0;
    const docs = [];
    for (let g = 0; g < games; g++) {
      const c = Math.max(3, 10 - ((i + g) % 6));
      const t = 60 + ((i * 7 + g * 13) % 90);
      score += c * 10; correct += c; time += t;
      docs.push({ user: user._id, category: topics[(i + g) % topics.length], score: c * 10, totalQuestions: 10,
        correctAnswers: c, incorrectAnswers: 10 - c, timeTaken: t, attemptDate: new Date(Date.now() - (g + i) * 86400000) });
    }
    await QuizAttempt.insertMany(docs);
    await User.updateOne({ _id: user._id }, { totalScore: score, quizzesPlayed: games, correctAnswers: correct, totalQuestions: games * 10, totalTime: time });
  }
  console.log("Demo players ready (password: Demo@1234).");
  await mongoose.disconnect();
})().catch((e) => { console.error(e.message); process.exit(1); });
