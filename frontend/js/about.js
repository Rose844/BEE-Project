// ============================================
// QUIZ ARENA - ABOUT PAGE
// ============================================
(async function () {

    const user = await QA.requireAuth();
    QA.initNav(user);

    try {
        // GET /api/leaderboard/stats - totals calculated by MongoDB
        const stats = (await QA.api("/leaderboard/stats")).stats;

        document.getElementById("aboutPlayers").textContent = stats.totalPlayers;
        document.getElementById("aboutQuizzes").textContent = stats.totalQuizzes;
        document.getElementById("aboutQuestions").textContent = stats.totalQuestions;
    } catch (error) {
        console.error(error);
    }

})();
