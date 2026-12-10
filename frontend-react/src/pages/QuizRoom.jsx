import { useState, useEffect, useContext } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { AuthContext } from "../context/AuthContext.jsx";
import { api } from "../api.js";
import Timer from "../components/Timer.jsx";
import ScoreBox from "../components/ScoreBox.jsx";

// The game itself. The flow is the same as your old quiz.js:
//   POST /api/quiz/start   -> questions (without answers)
//   POST /api/quiz/answer  -> the SERVER says right/wrong
//   POST /api/quiz/submit  -> the SERVER calculates and saves the final score
export default function QuizRoom() {
  const { topic } = useParams(); // from the URL /rooms/:topic
  const navigate = useNavigate();
  const { user, refreshUser } = useContext(AuthContext);

  const [quizId, setQuizId] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [current, setCurrent] = useState(0);        // index of the question on screen
  const [score, setScore] = useState(0);            // points of THIS quiz
  const [coins, setCoins] = useState(user.totalScore); // my coin wallet: old total + points won now
  const [answers, setAnswers] = useState([]);       // one entry per answered question
  const [selected, setSelected] = useState("");     // the option I clicked
  const [result, setResult] = useState(null);       // server reply for the current question
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // API call: start the quiz when the room opens
  useEffect(() => {
    loadQuiz();
  }, [topic]);

  async function loadQuiz() {
    setLoading(true);
    setError("");
    try {
      const data = await api("/quiz/start", { method: "POST", body: { topic: topic } });
      setQuizId(data.quizId);
      setQuestions(data.questions);
      setCurrent(0);
      setScore(0);
      setCoins(user.totalScore);
      setAnswers([]);
      setSelected("");
      setResult(null);
    } catch (err) {
      setError(err.message);
    }
    setLoading(false);
  }

  // Event handling: the player clicks an option
  async function handleAnswer(option) {
    if (selected !== "") {
      return; // already answered this question
    }
    setSelected(option);

    try {
      const data = await api("/quiz/answer", {
        method: "POST",
        body: { quizId: quizId, index: current, answer: option },
      });
      setResult(data);
      setAnswers([...answers, { picked: option, correct: data.correct }]);

      if (data.correct) {
        setScore(score + data.points);
        setCoins(coins + data.points);
      }
    } catch (err) {
      setError(err.message);
      setSelected(""); // let the player try again
    }
  }

  async function handleNext() {
    const isLast = current === questions.length - 1;

    if (!isLast) {
      setCurrent(current + 1);
      setSelected("");
      setResult(null);
      return;
    }

    // last question: ask the server to calculate and save the final score
    setSaving(true);
    try {
      const data = await api("/quiz/submit", { method: "POST", body: { quizId: quizId } });
      await refreshUser(); // update the coins stored in Context
      navigate("/scorecard/" + data.attempt.id);
    } catch (err) {
      setError("Could not save your result: " + err.message);
      setSaving(false);
    }
  }

  // ---------- what to show ----------
  if (loading) {
    return <p className="page-message">Loading questions...</p>;
  }

  if (questions.length === 0) {
    return (
      <main className="quiz-container">
        <div className="api-error">
          <strong>⚠️ {error || "Could not load the quiz."}</strong>
          <button type="button" className="next-btn" onClick={loadQuiz}>Try Again ↻</button>
          <button type="button" className="secondary-api-btn" onClick={() => navigate("/rooms")}>
            Back to Rooms
          </button>
        </div>
      </main>
    );
  }

  const question = questions[current];
  const progress = ((current + 1) / questions.length) * 100;

  // decides the colour of one option button
  function optionClass(option) {
    let name = "option";
    if (result) {
      if (option === selected && result.correct) name += " correct";
      if (option === selected && !result.correct) name += " wrong";
      if (option === result.correctAnswer && !result.correct) name += " correct";
    }
    return name;
  }

  return (
    <main className="quiz-container">
      <div className="quiz-header">
        <div>
          <p className="quiz-label">CURRENT ROOM</p>
          <h2>{topic.toUpperCase()} QUIZ</h2>
        </div>

        <div style={{ display: "flex", gap: "12px" }}>
          <ScoreBox label="SCORE" value={score} />
          <ScoreBox label="🪙 COINS" value={coins} />
        </div>
      </div>

      <div className="quiz-info">
        <div>
          Question <strong>{current + 1}</strong> / <span>{questions.length}</span>
        </div>
        <Timer running={!saving} warnAfter={60} />
      </div>

      <div className="progress-container">
        <div className="progress-bar" style={{ width: progress + "%" }}></div>
      </div>

      <div className="question-card">
        <div className="question-number">QUESTION</div>
        <h2>{question.question}</h2>

        <div className="options">
          {question.options.map((option) => (
            <button
              key={option}
              type="button"
              className={optionClass(option)}
              disabled={selected !== ""}
              onClick={() => handleAnswer(option)}
            >
              {option}
            </button>
          ))}
        </div>

        <div className="answer-message">
          {result && result.correct && (
            <span style={{ color: "#166534" }}>🎉 Correct! +{result.points} coins</span>
          )}
          {result && !result.correct && <span style={{ color: "#991b1b" }}>❌ Wrong answer!</span>}
          {error && <span style={{ color: "#991b1b" }}>⚠️ {error}</span>}
        </div>

        <button className="next-btn" disabled={!result || saving} onClick={handleNext}>
          {saving ? "Saving result..." : current === questions.length - 1 ? "Finish Quiz 🏆" : "Next Question →"}
        </button>

        {/* the answers array in use: one tick or cross per answered question */}
        <div className="answer-strip">
          {answers.map((a, i) => (
            <span key={i}>{a.correct ? "✅" : "❌"}</span>
          ))}
        </div>
      </div>
    </main>
  );
}
