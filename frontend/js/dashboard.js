// ===============================
// DASHBOARD
// ===============================
(async function () {

    // Redirects to the login page if the cookie is missing/invalid/expired
    const user = await QA.requireAuth();

    QA.initNav(user);
    document.getElementById("welcomeUsername").textContent = user.username;

    // ---------- QUIZ BUTTONS ----------
    // The chosen topic travels in the URL:  quiz.html?topic=JavaScript
    document.querySelectorAll(".start-btn").forEach(function (button) {
        button.addEventListener("click", function () {
            const topic = this.getAttribute("data-topic");
            window.location.href = "quiz.html?topic=" + encodeURIComponent(topic);
        });
    });

    // ---------- QUICK START ----------
    const quickStart = document.getElementById("quickStartBtn");
    if (quickStart) {
        quickStart.addEventListener("click", function () {
            window.location.href = "quiz.html?topic=" + encodeURIComponent("JavaScript");
        });
    }

})();
