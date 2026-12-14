 
export default function StatCard({ icon, iconClass, label, value }) {
  return (
    <div className="stat-box">
      <div className={"stat-icon " + iconClass}>{icon}</div>
      <div>
        <p className="stat-label">{label}</p>
        <h2>{value}</h2>
      </div>
    </div>
  );
}
