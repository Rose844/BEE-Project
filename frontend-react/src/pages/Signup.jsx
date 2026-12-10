import { useState, useContext } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { AuthContext } from "../context/AuthContext.jsx";

export default function Signup() {
  const { user, signup } = useContext(AuthContext);
  const navigate = useNavigate();

  // one state variable for every input = controlled form
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  if (user) {
    return <Navigate to="/dashboard" replace />;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    // quick checks for a friendly message (the server checks everything again)
    if (username.trim() === "") {
      setError("❌ Please enter a username.");
      return;
    }
    if (password !== confirmPassword) {
      setError("❌ Passwords do not match.");
      return;
    }
    if (password.length < 6) {
      setError("⚠️ Password must contain at least 6 characters.");
      return;
    }

    setBusy(true);
    try {
      await signup(username.trim(), email.trim(), password); // the server also logs us in (cookie)
      navigate("/dashboard");
    } catch (err) {
      setError("⚠️ " + err.message);
    }
    setBusy(false);
  }

  return (
    <main id="authPage">
      <div className="auth-box">
        <div className="auth-logo">🏆</div>
        <h1> Quiz Arena </h1>
        <p className="subtitle">Challenge yourself. Compete. Climb the leaderboard.</p>

        <h2>Create Account</h2>
        <p className="subtitle">Join the competition and start earning points.</p>

        <form onSubmit={handleSubmit}>
          <input
            type="text"
            placeholder="Choose username"
            autoComplete="username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
          />

          <input
            type="email"
            placeholder="Email address"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <div className="password-box">
            <input
              type={showPassword ? "text" : "password"}
              placeholder="Create password"
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <button type="button" className="password-toggle" onClick={() => setShowPassword(!showPassword)}>
              {showPassword ? "🙈" : "👁️"}
            </button>
          </div>

          <div className="password-box">
            <input
              type={showPassword ? "text" : "password"}
              placeholder="Confirm password"
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
            />
          </div>

          <p className="error">{error}</p>

          <button type="submit" className="auth-btn" disabled={busy}>
            {busy ? "Creating..." : "Create Account"}
          </button>
        </form>

        <p className="switch-text">
          Already have an account? <Link to="/login" className="link-btn">Login</Link>
        </p>
      </div>
    </main>
  );
}
