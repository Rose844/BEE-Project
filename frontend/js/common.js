// ======================================================
// QUIZ ARENA - SHARED FRONTEND HELPERS  (loaded before every page script)
// Everything is exposed through ONE global object: QA
// ======================================================
const QA = (function () {

    // --------------------------------------------------
    // api(): the ONLY place that talks to the backend.
    //  - same-origin fetch, so the browser automatically attaches the
    //    HTTP-only JWT cookie (we never touch the token in JavaScript)
    //  - JSON in, JSON out; FormData is sent as multipart/form-data
    // --------------------------------------------------
    async function api(path, options) {
        options = options || {};
        const init = {
            method: options.method || "GET",
            credentials: "same-origin",
            headers: {}
        };

        if (options.body instanceof FormData) {
            init.body = options.body;               // browser sets the multipart boundary itself
        } else if (options.body !== undefined) {
            init.headers["Content-Type"] = "application/json";
            init.body = JSON.stringify(options.body);
        }

        let response;
        try {
            response = await fetch("/api" + path, init);
        } catch (networkError) {
            throw new Error("Cannot reach the server. Is it running?");
        }

        let data = {};
        try { data = await response.json(); } catch (e) { /* empty body */ }

        if (!response.ok) {
            const error = new Error(data.message || ("Request failed (" + response.status + ")"));
            error.status = response.status;
            throw error;
        }
        return data;
    }

    // --------------------------------------------------
    // Protects a page: returns the logged-in user, or sends the
    // visitor to the login page and never resolves.
    // --------------------------------------------------
    async function requireAuth() {
        try {
            const data = await api("/auth/me");
            return data.user;
        } catch (error) {
            if (error.status === 401) {
                window.location.href = "index.html";
            } else {
                alert(error.message);
            }
            return new Promise(function () {});
        }
    }

    // Escape text before putting it in innerHTML (prevents XSS).
    function escapeHTML(value) {
        return String(value === undefined || value === null ? "" : value)
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#39;");
    }

    // Fills an avatar circle: uploaded picture if there is one, else the first letter.
    function avatarHTML(user) {
        if (user && user.profilePicture) {
            return '<img class="avatar-img" src="' + escapeHTML(user.profilePicture) + '" alt="">';
        }
        return escapeHTML(((user && user.username) || "?").charAt(0).toUpperCase());
    }

    function setAvatar(element, user) {
        if (element) { element.innerHTML = avatarHTML(user); }
    }

    function formatTime(seconds) {
        seconds = Number(seconds) || 0;
        const m = Math.floor(seconds / 60);
        const s = seconds % 60;
        return m === 0 ? s + "s" : m + "m " + s + "s";
    }

    async function logout() {
        try { await api("/auth/logout", { method: "POST" }); } catch (e) { /* ignore */ }
        window.location.href = "index.html";
    }

    // Fills the navbar (avatar, name, logout, profile link, admin link).
    function initNav(user) {
        setAvatar(document.getElementById("navAvatar"), user);

        const nameEl = document.getElementById("navUsername");
        if (nameEl) { nameEl.textContent = user.username; }

        [document.getElementById("navAvatar"), nameEl].forEach(function (el) {
            if (el) {
                el.style.cursor = "pointer";
                el.title = "My profile";
                el.addEventListener("click", function () { window.location.href = "profile.html"; });
            }
        });

        const logoutButton = document.getElementById("logoutBtn");
        if (logoutButton) { logoutButton.addEventListener("click", logout); }

        // Admin-only link. (The server enforces the permission; this only hides a link.)
        const links = document.querySelector(".nav-links");
        if (user.role === "admin" && links && !links.querySelector("[data-admin-link]")) {
            const a = document.createElement("a");
            a.href = "admin.html";
            a.textContent = "🛡️ Admin";
            a.setAttribute("data-admin-link", "1");
            links.appendChild(a);
        }
    }

    return {
        api: api,
        requireAuth: requireAuth,
        escapeHTML: escapeHTML,
        avatarHTML: avatarHTML,
        setAvatar: setAvatar,
        formatTime: formatTime,
        logout: logout,
        initNav: initNav
    };
})();
