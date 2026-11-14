// ======================================================
// LEADERBOARD  (ranked by MongoDB, refreshed every 10 seconds)
// ======================================================

const leaderboardList = document.getElementById("leaderboardList");
const playerSearch = document.getElementById("playerSearch");

let allPlayers = [];

// ======================================================
// DISPLAY LEADERBOARD
// ======================================================
function displayLeaderboard(searchText) {

    let players = allPlayers.slice(); // already sorted + ranked by the server

    searchText = (searchText || "").trim().toLowerCase();

    if (searchText !== "") {
        players = players.filter(function (player) {
            return player.username.toLowerCase().includes(searchText);
        });
    }

    leaderboardList.innerHTML = "";

    if (players.length === 0) {
        leaderboardList.innerHTML = `
            <div class="no-player">
                <div class="no-player-icon">🔍</div>
                <h3>No player found</h3>
                <p>Try searching with another username.</p>
            </div>
        `;
        return;
    }

    players.forEach(function (player) {

        const rank = player.rank; // real rank, even while searching

        const card = document.createElement("div");
        card.className = "leaderboard-player";

        if (player.isYou) {
            card.classList.add("current-player");
        }

        let rankDisplay = rank;
        if (rank === 1) { rankDisplay = "🥇"; }
        else if (rank === 2) { rankDisplay = "🥈"; }
        else if (rank === 3) { rankDisplay = "🥉"; }

        card.innerHTML = `
            <div class="player-rank">${rankDisplay}</div>

            <div class="leader-player-avatar">${QA.avatarHTML(player)}</div>

            <div class="leader-player-info">
                <strong>${QA.escapeHTML(player.username)}</strong>
                ${player.isYou ? `<span class="you-badge">YOU</span>` : ""}
                <small>${player.quizzesPlayed || 0} quizzes played</small>
            </div>

            <div class="leader-player-score">
                <strong>${player.totalScore || 0}</strong>
                <span>POINTS</span>
            </div>
        `;

        leaderboardList.appendChild(card);
    });
}

// ======================================================
// LOAD FROM THE API
// ======================================================
async function loadLeaderboard() {
    try {
        const data = await QA.api("/leaderboard");
        allPlayers = data.players;
        displayLeaderboard(playerSearch ? playerSearch.value : "");
    } catch (error) {
        if (!allPlayers.length) {
            leaderboardList.innerHTML = `<div class="no-player"><h3>Could not load leaderboard</h3><p>${QA.escapeHTML(error.message)}</p></div>`;
        }
    }
}

// ======================================================
// START
// ======================================================
(async function () {
    const user = await QA.requireAuth();

    document.getElementById("leaderUsername").textContent = user.username;
    QA.setAvatar(document.getElementById("leaderAvatar"), user);

    if (playerSearch) {
        playerSearch.addEventListener("input", function () {
            displayLeaderboard(playerSearch.value);
        });
    }

    await loadLeaderboard();

    // "Real-time": ask the server again every 10 seconds (polling)
    setInterval(loadLeaderboard, 10000);
})();
