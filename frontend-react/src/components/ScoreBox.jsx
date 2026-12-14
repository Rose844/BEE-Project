
export default function ScoreBox({ label, value, className = "quiz-score-box" }) {
  return (
    <div className={className}>
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}
