import { useState, useEffect, useContext } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AuthContext } from "../context/AuthContext.jsx";
import { api, formatTime } from "../api.js";
import ProfileCard from "../components/ProfileCard.jsx";
import StatCard from "../components/StatCard.jsx";

export default function Dashboard() {
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();

  const [profile, setProfile] = useState(null); // { user, rank } from the server
  const [attempts, setAttempts] = useState([]); // my last quizzes
  const [error, setError] = useState("");

  // API calls: run once when the dashboard opens
  useEffect(() => {
    async function loadData() {
      try {
        const profileData = await api("/users/profile");   // my stats + global rank
        const historyData = await api("/quiz/history?limit=5"); // my 5 latest attempts
        setProfile(profileData);
        setAttempts(historyData.attempts);
      } catch (err) {
        setError(err.message);
      }
    }
    loadData();
  }, []);

  // until the server answers we show the user we already have from Context
  const stats = profile ? profile.user : user;

  return (
    <main className="dashboard-container">
      <section className="dashboard-hero">
        <div className="hero-content">
          <p className="hero-small">🎮 PLAYER DASHBOARD</p>
          <h1>Welcome back, <span>{user.username}</span> 👋</h1>
          <p>Ready to test your knowledge and climb the leaderboard?</p>
          <button className="hero-btn" onClick={() => navigate("/rooms/JavaScript")}>
            ⚡ Quick Start
          </button>
        </div>
        <div className="hero-trophy">🏆</div>
      </section>

      {error && <p className="error">⚠️ {error}</p>}

      <section className="stats-section">
        {/* props drilling: Dashboard -> ProfileCard -> Avatar */}
        <ProfileCard user={user} />
        <StatCard icon="🪙" iconClass="score-icon" label="COINS" value={stats.totalScore} />
        <StatCard icon="🏆" iconClass="rank-icon" label="GLOBAL RANK" value={profile ? "#" + profile.rank : "#-"} />
        <StatCard icon="🎯" iconClass="quiz-icon" label="QUIZZES PLAYED" value={stats.quizzesPlayed} />
      </section>

      <section className="stats-section">
        <StatCard icon="⏱️" iconClass="time-icon" label="TOTAL TIME" value={formatTime(stats.totalTime)} />
        <StatCard icon="✅" iconClass="quiz-icon" label="ACCURACY" value={stats.accuracy + "%"} />
      </section>

      <section className="quiz-section">
        <div className="section-heading">
          <div>
            <p className="section-tag">YOUR LATEST GAMES</p>
            <h2>Recent Scorecards</h2>
          </div>
          <Link to="/rooms" className="quiz-count">Browse Rooms →</Link>
        </div>

        {attempts.length === 0 ? (
          <p className="page-message">No quizzes played yet. Enter a room and start your first game!</p>
        ) : (
          <div className="attempt-list">
            {attempts.map((attempt) => (
              <Link key={attempt.id} to={"/scorecard/" + attempt.id} className="attempt-row">
                <span>
                  <strong>{attempt.category}</strong>
                  <br />
                  <small>{new Date(attempt.attemptDate).toLocaleString()}</small>
                </span>
                <span>
                  {attempt.correctAnswers}/{attempt.totalQuestions} correct · <strong>{attempt.score} pts</strong>
                </span>
              </Link>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
