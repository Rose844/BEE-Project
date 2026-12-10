import Avatar from "./Avatar.jsx";

// PROPS DRILLING: Dashboard gives the whole user to ProfileCard,
// and ProfileCard hands only the name + picture down to Avatar.
// Dashboard -> ProfileCard -> Avatar  (data travels through every level by props)
export default function ProfileCard({ user }) {
  return (
    <div className="stat-box">
      <Avatar name={user.username} picture={user.profilePicture} className="nav-avatar" />
      <div>
        <p className="stat-label">PLAYER</p>
        <h2>{user.username}</h2>
      </div>
    </div>
  );
}
