import { useState, useEffect } from "react";

 
export default function Timer({ running, warnAfter }) {
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    if (!running) {
      return;  
    }

    const id = setInterval(() => {
      setSeconds((old) => old + 1);
    }, 1000);

    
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
