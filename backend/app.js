const path = require("path");
const express = require("express");
const helmet = require("helmet");
const cookieParser = require("cookie-parser");
const { notFound, errorHandler } = require("./middleware/errorHandler");

const app = express();
if (process.env.NODE_ENV === "production") app.set("trust proxy", 1);

// Security headers. Scripts may only come from our own server (no inline scripts).
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", "data:"],
        connectSrc: ["'self'"],
        objectSrc: ["'none'"],
        frameAncestors: ["'self'"],
        upgradeInsecureRequests: null, // keep http://localhost working
      },
    },
  })
);

app.use(express.json({ limit: "10kb" }));
app.use(express.urlencoded({ extended: false, limit: "10kb" }));
app.use(cookieParser());

// API
app.use("/api/auth", require("./routes/authRoutes"));
app.use("/api/users", require("./routes/userRoutes"));
app.use("/api/leaderboard", require("./routes/leaderboardRoutes"));
app.use("/api/quiz", require("./routes/quizRoutes"));
app.use("/api/admin", require("./routes/adminRoutes"));
app.use("/api", (req, res, next) => next(new (require("./utils/AppError"))(`API route not found: ${req.method} ${req.originalUrl}`, 404)));

// Uploaded profile pictures and the frontend are served by the same server (one origin => cookies just work)
app.use("/uploads", express.static(path.join(__dirname, "uploads"), { index: false, dotfiles: "deny" }));
app.use(express.static(path.join(__dirname, "../frontend")));

app.use(notFound);
app.use(errorHandler);

module.exports = app;
