 // ============================================
// QUIZ ARENA - PLAYERS
// ============================================


// DATA COMES FROM THE SERVER (GET /api/leaderboard)
// Each player: { username, profilePicture, totalScore, quizzesPlayed,
//                correctAnswers, totalQuestions, totalTime, accuracy, rank, isYou }

let players = [];

// ============================================
// ACCURACY
// ============================================

function getAccuracy(player) {

    const correct =
        Number(player.correctAnswers) || 0;

    const total =
        Number(player.totalQuestions) || 0;


    if (total === 0) {
        return 0;
    }


    return Math.round(
        (correct / total) * 100
    );

}


// ============================================
// TIME
// ============================================

function formatTime(seconds) {

    seconds =
        Number(seconds) || 0;


    const minutes =
        Math.floor(seconds / 60);

    const secs =
        seconds % 60;


    if (minutes === 0) {
        return secs + "s";
    }


    return minutes + "m " + secs + "s";

}


// ============================================
// STATUS
// ============================================

function getStatus(player) {

    const score =
        Number(player.totalScore) || 0;


    if (score >= 900) {

        return {
            name: "Elite",
            icon: "🔥",
            className: "elite"
        };

    }


    if (score >= 700) {

        return {
            name: "Rising",
            icon: "⚡",
            className: "rising"
        };

    }


    return {
        name: "Active",
        icon: "🎯",
        className: "active"
    };

}


// ============================================
// OVERVIEW
// ============================================

function updateOverview() {

    document.getElementById(
        "totalPlayers"
    ).textContent =
        players.length;


    const highest =
        Math.max(
            0,
            ...players.map(
                p => Number(p.totalScore) || 0
            )
        );


    document.getElementById(
        "highestScore"
    ).textContent =
        highest;


    const accuracy =
        Math.max(
            0,
            ...players.map(
                getAccuracy
            )
        );


    document.getElementById(
        "bestAccuracy"
    ).textContent =
        accuracy + "%";


    const active =
        players.filter(
            p =>
                (p.quizzesPlayed || 0) > 0
        ).length;


    document.getElementById(
        "activePlayers"
    ).textContent =
        active;


    document.getElementById(
        "onlineCount"
    ).textContent =
        active +
        " Players Active";

}


// ============================================
// TOP PLAYERS
// ============================================

function showTopPlayers() {

    const container =
        document.getElementById(
            "topPlayerGrid"
        );


    container.innerHTML = "";


    const top = players.slice(0, 3); // the server already sorted them by rank

    top.forEach(
        (player, index) => {

            const medals =
                ["🥇", "🥈", "🥉"];


            const card =
                document.createElement(
                    "div"
                );


            card.className =
                "top-player-card";


            card.innerHTML = `

                <div class="top-medal">
                    ${medals[index]}
                </div>

                <div class="top-avatar">
                    ${QA.avatarHTML(player)}
                </div>

                <h3>
                    ${QA.escapeHTML(player.username)}
                </h3>

                <span>
                    Rank #${index + 1}
                </span>

                <strong>
                    ${player.totalScore || 0}
                </strong>

                <small>
                    POINTS
                </small>

            `;


            card.addEventListener(
                "click",
                () => openProfile(player)
            );


            container.appendChild(card);

        }
    );

}


// ============================================
// GET FILTERED PLAYERS
// ============================================

function getPlayers() {

    let result =
        [...players];


    // SEARCH

    const search =
        document.getElementById(
            "playerSearch"
        )
        .value
        .toLowerCase()
        .trim();


    if (search) {

        result =
            result.filter(
                player =>
                    player.username
                        .toLowerCase()
                        .includes(search)
            );

    }


    // FILTER

    const filter =
        document.getElementById(
            "playerFilter"
        ).value;


    if (filter !== "all") {

        result =
            result.filter(
                player =>
                    getStatus(player)
                        .className ===
                    filter
            );

    }


    // SORT

    const sort =
        document.getElementById(
            "playerSort"
        ).value;


    result.sort(
        (a, b) => {

            if (sort === "accuracy") {

                return (
                    getAccuracy(b) -
                    getAccuracy(a)
                );

            }


            if (sort === "quizzes") {

                return (
                    (b.quizzesPlayed || 0) -
                    (a.quizzesPlayed || 0)
                );

            }


            if (sort === "time") {

                return (
                    (a.totalTime || 0) -
                    (b.totalTime || 0)
                );

            }


            if (sort === "name") {

                return a.username
                    .localeCompare(
                        b.username
                    );

            }


            return a.rank - b.rank; // default: by leaderboard rank

        }
    );


    return result;

}


// ============================================
// DISPLAY PLAYERS
// ============================================

function displayPlayers() {

    const container =
        document.getElementById(
            "playersGrid"
        );


    const noPlayers =
        document.getElementById(
            "noPlayers"
        );


    const result =
        getPlayers();


    container.innerHTML = "";


    document.getElementById(
        "playerCount"
    ).textContent =
        result.length +
        (
            result.length === 1
                ? " player"
                : " players"
        );


    if (result.length === 0) {

        noPlayers.classList.remove(
            "hidden"
        );

        return;

    }


    noPlayers.classList.add(
        "hidden"
    );


    result.forEach(
        player => {

            const status =
                getStatus(player);


            const accuracy =
                getAccuracy(player);


            const rank =
                player.rank;


            const card =
                document.createElement(
                    "article"
                );


            card.className =
                "player-card";


            if (
                player.isYou
            ) {

                card.classList.add(
                    "current-player"
                );

            }


            card.innerHTML = `

                <div class="card-top">

                    <span>
                        #${rank}
                    </span>

                    ${
                        player.isYou
                            ? `
                                <b class="you-badge">
                                    YOU
                                </b>
                              `
                            : ""
                    }

                </div>


                <div class="player-avatar">

                    ${player.username
                        .charAt(0)
                        .toUpperCase()}

                </div>


                <h3>
                    ${player.username}
                </h3>


                <span
                    class="player-status ${status.className}">

                    ${status.icon}
                    ${status.name}

                </span>


                <div class="score-area">

                    <small>
                        SCORE
                    </small>

                    <strong>
                        ${player.totalScore || 0}
                    </strong>

                </div>


                <div class="mini-stats">

                    <div>
                        <small>Accuracy</small>
                        <b>${accuracy}%</b>
                    </div>

                    <div>
                        <small>Quizzes</small>
                        <b>${player.quizzesPlayed || 0}</b>
                    </div>

                    <div>
                        <small>Time</small>
                        <b>${formatTime(player.totalTime)}</b>
                    </div>

                </div>


                <button class="profile-btn">
                    View Profile →
                </button>

            `;


            card.addEventListener(
                "click",
                () => openProfile(player)
            );


            container.appendChild(card);

        }
    );

}


// ============================================
// PROFILE
// ============================================

function openProfile(player) {

    const status =
        getStatus(player);


    const accuracy =
        getAccuracy(player);


    document.getElementById(
        "profileAvatar"
    ).innerHTML =
        QA.avatarHTML(player);


    document.getElementById(
        "profileName"
    ).textContent =
        player.username;


    document.getElementById(
        "profileLevel"
    ).textContent =
        status.icon +
        " " +
        status.name;


    document.getElementById(
        "profileRank"
    ).textContent =
        "Global Rank #" +
        player.rank;


    document.getElementById(
        "profileScore"
    ).textContent =
        player.totalScore || 0;


    document.getElementById(
        "profileAccuracy"
    ).textContent =
        accuracy + "%";


    document.getElementById(
        "profileQuizzes"
    ).textContent =
        player.quizzesPlayed || 0;


    document.getElementById(
        "profileTime"
    ).textContent =
        formatTime(player.totalTime);


    document.getElementById(
        "performanceValue"
    ).textContent =
        accuracy + "%";


    document.getElementById(
        "performanceBar"
    ).style.width =
        accuracy + "%";


    document.getElementById(
        "profileModal"
    ).classList.remove(
        "hidden"
    );

}


// ============================================
// CLOSE PROFILE
// ============================================

document.getElementById(
    "closeProfile"
).onclick = function () {

    document.getElementById(
        "profileModal"
    ).classList.add(
        "hidden"
    );

};


// ============================================
// SEARCH
// ============================================

document.getElementById(
    "playerSearch"
).addEventListener(
    "input",
    displayPlayers
);


// ============================================
// FILTER
// ============================================

document.getElementById(
    "playerFilter"
).addEventListener(
    "change",
    displayPlayers
);


// ============================================
// SORT
// ============================================

document.getElementById(
    "playerSort"
).addEventListener(
    "change",
    displayPlayers
);


// ============================================
// START: load players from the API
// ============================================

(async function () {

    const user = await QA.requireAuth();

    QA.initNav(user); // navbar avatar, username, logout button

    try {
        const data = await QA.api("/leaderboard");
        players = data.players;
    } catch (error) {
        alert(error.message);
        return;
    }

    updateOverview();
    showTopPlayers();
    displayPlayers();

})();
