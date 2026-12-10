import { useState, useContext } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { AuthContext } from "../context/AuthContext.jsx";

export default function Login() {
  const { user, login } = useContext(AuthContext);
  const navigate = useNavigate();

  // Controlled inputs: React state is the "single source of truth" for what is typed
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  // already logged in? go straight to the dashboard
  if (user) {
    return <Navigate to="/dashboard" replace />;
  }

  // Event handling: runs when the form is submitted
  async function handleSubmit(event) {
    event.preventDefault(); // stop the browser from reloading the page
    setError("");
    setBusy(true);

    try {
      await login(identifier.trim(), password);
      navigate("/dashboard");
    } catch (err) {
      setError("❌ " + err.message);
    }
    setBusy(false);
  }

  return (
    <main id="authPage">
      <div className="auth-box">
        <div className="auth-logo">🏆</div>
        <h1> Quiz Arena </h1>
        <p className="subtitle">Challenge yourself. Compete. Climb the leaderboard.</p>

        <h2>Welcome Back</h2>
        <p className="subtitle">Login to continue your competition.</p>

        <form onSubmit={handleSubmit}>
          <input
            type="text"
            placeholder="Email or username"
            autoComplete="username"
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            required
          />

          <div className="password-box">
            <input
              type={showPassword ? "text" : "password"}
              placeholder="Password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <button type="button" className="password-toggle" onClick={() => setShowPassword(!showPassword)}>
              {showPassword ? "🙈" : "👁️"}
            </button>
          </div>

          <p className="error">{error}</p>

          <button type="submit" className="auth-btn" disabled={busy}>
            {busy ? "Logging in..." : "Login"}
          </button>
        </form>

        <p className="switch-text">
          New player? <Link to="/signup" className="link-btn">Create Account</Link>
        </p>
      </div>
    </main>
  );
}
