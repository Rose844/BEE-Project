// ======================================================
// ADMIN PAGE  (every API call below is admin-only on the server)
// ======================================================
(async function () {

    const user = await QA.requireAuth();

    // Hiding the page is only cosmetic - the API itself returns 403 to non-admins.
    if (user.role !== "admin") {
        alert("Admins only.");
        window.location.href = "dashboard.html";
        return;
    }

    QA.initNav(user);

    const E = QA.escapeHTML;

    async function load() {
        const dash = await QA.api("/admin/dashboard");
        const users = (await QA.api("/admin/users")).users;
        const attempts = (await QA.api("/admin/attempts")).attempts;

        document.getElementById("adminStats").innerHTML = `
            <div class="player-stat-card"><div class="stat-icon">👥</div><div><small>Users</small><strong>${dash.stats.totalUsers}</strong></div></div>
            <div class="player-stat-card"><div class="stat-icon">🛡️</div><div><small>Admins</small><strong>${dash.stats.totalAdmins}</strong></div></div>
            <div class="player-stat-card"><div class="stat-icon">📝</div><div><small>Quiz Attempts</small><strong>${dash.stats.totalAttempts}</strong></div></div>
        `;

        document.getElementById("usersBody").innerHTML = users.map(function (u) {
            const canDelete = u.role !== "admin";
            return `
                <tr>
                    <td><span class="admin-mini-avatar">${QA.avatarHTML(u)}</span>${E(u.username)}</td>
                    <td>${E(u.email)}</td>
                    <td>${E(u.role)}</td>
                    <td>${u.totalScore}</td>
                    <td>${u.quizzesPlayed}</td>
                    <td>${new Date(u.createdAt).toLocaleDateString()}</td>
                    <td>${canDelete ? `<button class="admin-delete-btn" data-id="${E(u.id)}" data-name="${E(u.username)}">Delete</button>` : ""}</td>
                </tr>`;
        }).join("");

        document.getElementById("attemptsBody").innerHTML = attempts.map(function (a) {
            return `
                <tr>
                    <td>${E(a.user && a.user.username ? a.user.username : "(deleted)")}</td>
                    <td>${E(a.category)}</td>
                    <td>${a.score}</td>
                    <td>${a.correctAnswers}/${a.totalQuestions}</td>
                    <td>${QA.formatTime(a.timeTaken)}</td>
                    <td>${new Date(a.attemptDate).toLocaleString()}</td>
                </tr>`;
        }).join("");
    }

    // One listener for all delete buttons (event delegation)
    document.getElementById("usersBody").addEventListener("click", async function (event) {
        const button = event.target.closest(".admin-delete-btn");
        if (!button) { return; }

        if (!confirm('Delete user "' + button.dataset.name + '" and all their quiz attempts?')) { return; }

        try {
            await QA.api("/admin/users/" + encodeURIComponent(button.dataset.id), { method: "DELETE" });
            await load();
        } catch (error) {
            alert(error.message);
        }
    });

    try {
        await load();
    } catch (error) {
        alert(error.message);
    }

})();
