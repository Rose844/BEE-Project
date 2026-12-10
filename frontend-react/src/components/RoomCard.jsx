// One quiz room card. All the room details arrive as props from the Rooms page.
export default function RoomCard({ title, icon, bgClass, difficulty, description, questions, minutes, onStart }) {
  return (
    <div className="quiz-card">
      <div className="quiz-card-top">
        <div className={"quiz-icon-box " + bgClass}>{icon}</div>
        <span className={"difficulty " + difficulty}>{difficulty.toUpperCase()}</span>
      </div>

      <h3>{title}</h3>
      <p>{description}</p>

      <div className="quiz-info">
        <span>📝 {questions} Questions</span>
        <span>⏱️ {minutes} min</span>
      </div>

      <button className="start-btn" onClick={onStart}>
        Enter Room →
      </button>
    </div>
  );
}
