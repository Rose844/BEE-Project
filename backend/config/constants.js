// One place for values shared by several files.

// Dashboard topic -> Open Trivia DB category id.
// Every topic currently maps to 18 (Science: Computers), exactly like the
// original project. Change a number here to give a topic its own category
// (e.g. 19 = Mathematics, 9 = General Knowledge).
const TOPICS = {
  "JavaScript": 18,
  "Java": 18,
  "AI & ML": 18,
  "Web Development": 18,
  "Data Structures": 18,
  "Cyber Security": 18,
};

// Used only when Open Trivia DB cannot be reached (offline / rate limited).
// Maps a topic to keys inside data/fallbackQuestions.json.
const FALLBACK_KEYS = {
  "JavaScript": ["JavaScript"],
  "Java": ["Java"],
  "AI & ML": ["Python"],
  "Web Development": ["HTML", "CSS", "JavaScript"],
  "Data Structures": ["DSA"],
  "Cyber Security": ["HTML", "CSS", "JavaScript", "Java", "Python", "DSA"],
};

module.exports = {
  TOPICS,
  FALLBACK_KEYS,
  QUESTION_COUNT: 10,
  POINTS_PER_CORRECT: 10,
  QUIZ_SESSION_TTL_MS: 60 * 60 * 1000, // an unfinished quiz expires after 1 hour
  MAX_AVATAR_BYTES: 2 * 1024 * 1024,   // 2 MB
};
