import { useState, useEffect } from "react";

// Counts up every second while "running" is true.
// useState keeps the seconds, useEffect starts/stops the setInterval.
export default function Timer({ running, warnAfter }) {
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    if (!running) {
      return; // paused: do not start the interval
    }

    const id = setInterval(() => {
      setSeconds((old) => old + 1);
    }, 1000);

    // cleanup: runs when the Timer goes away or "running" changes, so intervals never pile up
    return () => clearInterval(id);
  }, [running]);

  const minutes = String(Math.floor(seconds / 60)).padStart(2, "0");
  const secs = String(seconds % 60).padStart(2, "0");

  return (
    <div className={seconds >= warnAfter ? "quiz-timer warning" : "quiz-timer"}>
      ⏱️ <span>{minutes}:{secs}</span>
    </div>
  );
}
