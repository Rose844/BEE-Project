require("dotenv").config();
const connectDB = require("./config/db");

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 16) {
  console.error("JWT_SECRET is missing or too short. Set a long random value in backend/.env");
  process.exit(1);
}

const app = require("./app");
const PORT = process.env.PORT || 5000;

connectDB()
  .then(() => app.listen(PORT, () => console.log(`Quiz Arena running at http://localhost:${PORT}`)))
  .catch((err) => {
    console.error("Could not start server:", err.message);
    process.exit(1);
  });
