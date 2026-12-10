// ==========================================
// QUIZ ARENA - LOGIN / REGISTER (talks to the backend)
// ==========================================

const loginSection = document.getElementById("loginSection");
const signupSection = document.getElementById("signupSection");
const showSignup = document.getElementById("showSignup");
const showLogin = document.getElementById("showLogin");
const loginForm = document.getElementById("loginForm");
const signupForm = document.getElementById("signupForm");

// Already logged in (valid cookie)? Skip the login page.
QA.api("/auth/me").then(function () {
    window.location.replace("dashboard.html");
}).catch(function () { /* not logged in - stay here */ });

// ------------------------------------------
// LOGIN / SIGNUP SWITCH
// ------------------------------------------
if (showSignup) {
    showSignup.addEventListener("click", function () {
        loginSection.classList.add("hidden");
        signupSection.classList.remove("hidden");
        document.getElementById("loginError").textContent = "";
    });
}

if (showLogin) {
    showLogin.addEventListener("click", function () {
        signupSection.classList.add("hidden");
        loginSection.classList.remove("hidden");
        document.getElementById("signupError").textContent = "";
    });
}

// ------------------------------------------
// LOGIN  ->  POST /api/auth/login
// ------------------------------------------
if (loginForm) {
    loginForm.addEventListener("submit", async function (event) {
        event.preventDefault();

        const identifier = document.getElementById("loginUsername").value.trim();
        const password = document.getElementById("loginPassword").value;
        const loginError = document.getElementById("loginError");
        const button = loginForm.querySelector("button[type='submit']");

        loginError.textContent = "";
        button.disabled = true;

        try {
            await QA.api("/auth/login", { method: "POST", body: { identifier: identifier, password: password } });
            window.location.href = "dashboard.html";
        } catch (error) {
            loginError.textContent = "❌ " + error.message;
        } finally {
            button.disabled = false;
        }
    });
}

// ------------------------------------------
// SIGNUP  ->  POST /api/auth/register
// ------------------------------------------
if (signupForm) {
    signupForm.addEventListener("submit", async function (event) {
        event.preventDefault();

        const username = document.getElementById("signupUsername").value.trim();
        const email = document.getElementById("signupEmail").value.trim();
        const password = document.getElementById("signupPassword").value;
        const confirmPassword = document.getElementById("confirmPassword").value;
        const signupError = document.getElementById("signupError");
        const button = signupForm.querySelector("button[type='submit']");

        signupError.textContent = "";

        // Quick checks for a friendly message. The server validates everything again.
        if (username === "") { signupError.textContent = "❌ Please enter a username."; return; }
        if (password !== confirmPassword) { signupError.textContent = "❌ Passwords do not match."; return; }
        if (password.length < 6) { signupError.textContent = "⚠️ Password must contain at least 6 characters."; return; }

        button.disabled = true;
        try {
            await QA.api("/auth/register", { method: "POST", body: { username: username, email: email, password: password } });
            window.location.href = "dashboard.html"; // the server already logged us in (cookie set)
        } catch (error) {
            signupError.textContent = "⚠️ " + error.message;
        } finally {
            button.disabled = false;
        }
    });
}

// ------------------------------------------
// SHOW / HIDE PASSWORD
// ------------------------------------------
function togglePassword(inputId, buttonId) {
    const input = document.getElementById(inputId);
    const button = document.getElementById(buttonId);
    if (!input || !button) { return; }

    button.addEventListener("click", function () {
        if (input.type === "password") {
            input.type = "text";
            button.textContent = "🙈";
        } else {
            input.type = "password";
            button.textContent = "👁️";
        }
    });
}

togglePassword("loginPassword", "toggleLoginPassword");
togglePassword("signupPassword", "toggleSignupPassword");
togglePassword("confirmPassword", "toggleConfirmPassword");
