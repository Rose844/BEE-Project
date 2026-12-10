// A small "label + number" box. Used for the live SCORE and COINS in a quiz room
// and for the numbers on the scorecard. The className prop picks the look.
export default function ScoreBox({ label, value, className = "quiz-score-box" }) {
  return (
    <div className={className}>
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}
