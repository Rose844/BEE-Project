// ==========================================
// RESULT PAGE  (reads the saved attempt from MongoDB)
// ==========================================
(async function () {

    const user = await QA.requireAuth();

    document.getElementById("resultUsername").textContent = user.username;
    QA.setAvatar(document.getElementById("resultAvatar"), user);

    const attemptId = new URLSearchParams(window.location.search).get("id");

    if (!attemptId) {
        window.location.href = "dashboard.html";
        return;
    }

    let attempt;

    try {
        // GET /api/quiz/history/:id  - the server only allows the owner (or an admin)
        attempt = (await QA.api("/quiz/history/" + encodeURIComponent(attemptId))).attempt;
    } catch (error) {
        alert(error.message);
        window.location.href = "dashboard.html";
        return;
    }

    // ---------- RESULT DATA ----------
    document.getElementById("topicName").textContent = attempt.category.toUpperCase() + " QUIZ";
    document.getElementById("finalScore").textContent = attempt.score;
    document.getElementById("correctAnswers").textContent = attempt.correctAnswers + "/" + attempt.totalQuestions;

    const minutes = Math.floor(attempt.timeTaken / 60);
    const seconds = attempt.timeTaken % 60;

    document.getElementById("timeTaken").textContent =
        String(minutes).padStart(2, "0") + ":" + String(seconds).padStart(2, "0");

    document.getElementById("accuracy").textContent =
        Math.round((attempt.correctAnswers / attempt.totalQuestions) * 100) + "%";

    // ---------- BUTTONS ----------
    document.getElementById("retryBtn").addEventListener("click", function () {
        window.location.href = "quiz.html?topic=" + encodeURIComponent(attempt.category);
    });

    document.getElementById("leaderboardBtn").addEventListener("click", function () {
        window.location.href = "leaderboard.html";
    });

    document.getElementById("dashboardBtn").addEventListener("click", function () {
        window.location.href = "dashboard.html";
    });

})();
