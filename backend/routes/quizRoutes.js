const router = require("express").Router();
const { startQuiz, answerQuestion, submitQuiz, getHistory, getHistoryById } = require("../controllers/quizController");
const { protect } = require("../middleware/auth");

router.use(protect);
router.post("/start", startQuiz);
router.post("/answer", answerQuestion);
router.post("/submit", submitQuiz);
router.get("/history", getHistory);
router.get("/history/:id", getHistoryById);

module.exports = router;
