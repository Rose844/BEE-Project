// ======================================================
// PROFILE PAGE
//   profile.html          -> my own profile (stats + quiz history from MongoDB)
//   profile.html?id=<id>  -> another player's PUBLIC profile (no history)
// ======================================================

// Navigation buttons (replaces the old inline onclick="" handlers,
// which the server's Content-Security-Policy does not allow)
document.querySelectorAll("[data-goto]").forEach(function (element) {
    element.addEventListener("click", function () {
        window.location.href = element.getAttribute("data-goto");
    });
});

function formatTime(seconds) {
    if (!seconds) {
        return "0m 0s";
    }
    return Math.floor(seconds / 60) + "m " + (seconds % 60) + "s";
}

(async function () {

    const me = await QA.requireAuth();
    QA.initNav(me);

    const viewingId = new URLSearchParams(window.location.search).get("id");
    const isOwn = !viewingId || viewingId === me.id;

    let player;
    let rank;

    try {
        if (isOwn) {
            const data = await QA.api("/users/profile");         // my private profile
            player = data.user;
            rank = data.rank;
        } else {
            const data = await QA.api("/leaderboard/" + encodeURIComponent(viewingId)); // public card
            player = data.player;
            rank = data.player.rank;
        }
    } catch (error) {
        alert(error.message);
        window.location.href = "players.html";
        return;
    }

    // ---------- PROFILE INFORMATION ----------
    document.getElementById("profileName").textContent = player.username;
    QA.setAvatar(document.getElementById("profileAvatar"), player);

    const youBadge = document.getElementById("youBadge");

    if (isOwn) {
        youBadge.style.display = "inline-block";
        document.getElementById("profileDescription").textContent = "Your Quiz Arena profile";
    } else {
        youBadge.style.display = "none";
        document.getElementById("profileDescription").textContent = "Quiz Arena competitor";
    }

    document.getElementById("profileRank").textContent = "#" + rank;
    document.getElementById("totalScore").textContent = player.totalScore;
    document.getElementById("quizCount").textContent = player.quizzesPlayed;
    document.getElementById("totalTime").textContent = formatTime(player.totalTime);

    // accuracy is calculated by the server from MongoDB values
    const accuracy = player.accuracy || 0;
    document.getElementById("accuracy").textContent = accuracy + "%";

    // ---------- QUIZ HISTORY ----------
    const historyBody = document.getElementById("historyBody");
    const noHistory = document.getElementById("noHistory");
    const historySections = document.querySelectorAll("[data-history-section]");

    if (!isOwn) {
        // History is private: other players cannot see it (and the API would refuse).
        historySections.forEach(function (element) { element.classList.add("hidden"); });
    } else {
        try {
            const history = (await QA.api("/quiz/history")).attempts; // newest first

            historyBody.innerHTML = "";

            if (history.length === 0) {
                noHistory.classList.remove("hidden");
            } else {
                noHistory.classList.add("hidden");

                history.forEach(function (quiz) {
                    const row = document.createElement("tr");
                    const quizAccuracy = Math.round((quiz.correctAnswers / quiz.totalQuestions) * 100);

                    row.innerHTML = `
                        <td><strong>${QA.escapeHTML(quiz.category)}</strong></td>
                        <td><span class="score-badge">+${quiz.score}</span></td>
                        <td>${quiz.correctAnswers} / ${quiz.totalQuestions}</td>
                        <td>${quizAccuracy}%</td>
                        <td>⏱ ${formatTime(quiz.timeTaken)}</td>
                        <td>${new Date(quiz.attemptDate).toLocaleDateString()}</td>
                    `;

                    historyBody.appendChild(row);
                });
            }
        } catch (error) {
            console.error(error);
        }
    }

    // ---------- PERFORMANCE MESSAGE ----------
    const performanceMessage = document.getElementById("performanceMessage");
    const name = QA.escapeHTML(player.username);

    if (accuracy >= 90) {
        performanceMessage.innerHTML = `🔥 <strong>Outstanding!</strong> ${name} is performing at an excellent level. Keep dominating the leaderboard!`;
    } else if (accuracy >= 70) {
        performanceMessage.innerHTML = `⭐ <strong>Great performance!</strong> Keep practicing to push your accuracy even higher.`;
    } else if (accuracy > 0) {
        performanceMessage.innerHTML = `💪 <strong>Keep going!</strong> Every quiz is an opportunity to improve your ranking.`;
    } else {
        performanceMessage.innerHTML = `🚀 <strong>Ready to begin?</strong> Take your first quiz and start building your profile.`;
    }

})();
