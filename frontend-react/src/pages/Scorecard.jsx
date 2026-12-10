import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { api } from "../api.js";
import ScoreBox from "../components/ScoreBox.jsx";

export default function Scorecard() {
  const { id } = useParams(); // from the URL /scorecard/:id
  const navigate = useNavigate();

  const [attempt, setAttempt] = useState(null);
  const [error, setError] = useState("");

  // API call: GET /api/quiz/history/:id (the server only allows the owner or an admin)
  useEffect(() => {
    api("/quiz/history/" + id)
      .then((data) => setAttempt(data.attempt))
      .catch((err) => setError(err.message));
  }, [id]);

  if (error) {
    return (
      <main className="result-container">
        <div className="result-card">
          <p className="error">⚠️ {error}</p>
          <button onClick={() => navigate("/dashboard")}>🏠 Dashboard</button>
        </div>
      </main>
    );
  }

  if (!attempt) {
    return <p className="page-message">Loading scorecard...</p>;
  }

  const minutes = String(Math.floor(attempt.timeTaken / 60)).padStart(2, "0");
  const seconds = String(attempt.timeTaken % 60).padStart(2, "0");
  const accuracy = Math.round((attempt.correctAnswers / attempt.totalQuestions) * 100);

  return (
    <main className="result-container">
      <div className="result-card">
        <div className="result-icon">🏆</div>
        <h1>Quiz Completed!</h1>
        <p className="result-subtitle">Great job! Here is your performance.</p>

        <div>{attempt.category.toUpperCase()} QUIZ</div>

        <div className="final-score">
          <span>{attempt.score}</span> pts
        </div>

        {/* the score numbers go into ScoreBox as props */}
        <div className="result-grid">
          <ScoreBox className="result-stat" label="Correct Answers" value={attempt.correctAnswers + "/" + attempt.totalQuestions} />
          <ScoreBox className="result-stat" label="Time Taken" value={minutes + ":" + seconds} />
          <ScoreBox className="result-stat" label="Accuracy" value={accuracy + "%"} />
        </div>

        <div className="result-actions">
          <button onClick={() => navigate("/rooms/" + encodeURIComponent(attempt.category))}>🔄 Try Again</button>
          {/* the leaderboard is still the original HTML page */}
          <button className="secondary-btn" onClick={() => (window.location.href = "/html/leaderboard.html")}>
            🏆 Leaderboard
          </button>
          <button className="secondary-btn" onClick={() => navigate("/dashboard")}>🏠 Dashboard</button>
        </div>
      </div>
    </main>
  );
}
