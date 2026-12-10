import { useContext } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { AuthContext } from "../context/AuthContext.jsx";
import Avatar from "./Avatar.jsx";

export default function Navbar() {
  // The Navbar reads the user straight from Context - nobody had to pass it down.
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();

  async function handleLogout() {
    await logout();
    navigate("/login");
  }

  return (
    <nav className="dashboard-nav">
      <div className="brand">
        <span className="brand-icon">🏆</span>
        <span> Quiz Arena </span>
      </div>

      <div className="nav-links">
        {/* pages that are now React pages (NavLink adds the "active" class by itself) */}
        <NavLink to="/dashboard">🏠 Dashboard</NavLink>
        <NavLink to="/rooms">🎮 Rooms</NavLink>

        {/* pages that are still your original HTML pages (normal links, full page load) */}
        <a href="/html/leaderboard.html">🏆 Leaderboard</a>
        <a href="/html/players.html">👥 Players</a>
        <a href="/html/about.html">ℹ️ About</a>
        <a href="/html/settings.html">⚙️ Settings</a>
        {user.role === "admin" && <a href="/html/admin.html">🛡️ Admin</a>}
      </div>

      <div className="nav-user">
        <a href="/html/profile.html" title="My profile" style={{ display: "flex", alignItems: "center", gap: "10px", color: "inherit", textDecoration: "none" }}>
          <Avatar name={user.username} picture={user.profilePicture} className="nav-avatar" />
          <span>{user.username}</span>
        </a>
        <button className="logout-btn" title="Logout" onClick={handleLogout}>↪</button>
      </div>
    </nav>
  );
}
