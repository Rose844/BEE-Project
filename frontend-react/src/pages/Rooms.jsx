import { useNavigate } from "react-router-dom";
import rooms from "../data/rooms.js";
import RoomCard from "../components/RoomCard.jsx";

export default function Rooms() {
  const navigate = useNavigate();

  return (
    <main className="dashboard-container">
      <section className="quiz-section">
        <div className="section-heading">
          <div>
            <p className="section-tag">CHOOSE YOUR CHALLENGE</p>
            <h2>Quiz Rooms</h2>
          </div>
          <span className="quiz-count">{rooms.length} Rooms</span>
        </div>

        <div className="quiz-grid">
          {/* one RoomCard per room; the room details go in as props */}
          {rooms.map((room) => (
            <RoomCard
              key={room.name}
              title={room.title}
              icon={room.icon}
              bgClass={room.bgClass}
              difficulty={room.difficulty}
              description={room.description}
              questions={room.questions}
              minutes={room.minutes}
              onStart={() => navigate("/rooms/" + encodeURIComponent(room.name))}
            />
          ))}
        </div>
      </section>
    </main>
  );
}
