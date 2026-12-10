const User = require("../models/User");

// Ranking rule used everywhere (leaderboard, profile, players):
//   1) higher totalScore first
//   2) then less totalTime first (faster is better)
//   3) then the older account first
const RANK_SORT = { totalScore: -1, totalTime: 1, createdAt: 1 };

// Rank of one user = 1 + number of users that sort before them.
async function getRank(user) {
  const ahead = await User.countDocuments({
    $or: [
      { totalScore: { $gt: user.totalScore } },
      { totalScore: user.totalScore, totalTime: { $lt: user.totalTime } },
      { totalScore: user.totalScore, totalTime: user.totalTime, createdAt: { $lt: user.createdAt } },
    ],
  });
  return ahead + 1;
}

module.exports = { RANK_SORT, getRank };
