// ======================================================
// SETTINGS PAGE
// Saves with PUT /api/users/profile as multipart/form-data so a
// profile picture can travel in the same request (handled by Multer).
// ======================================================
(async function () {

    const user = await QA.requireAuth();
    QA.initNav(user);

    const usernameInput = document.getElementById("profileUsername");
    const emailInput = document.getElementById("profileEmail");
    const pictureInput = document.getElementById("profilePicture");
    const currentPasswordInput = document.getElementById("currentPassword");
    const newPasswordInput = document.getElementById("newPassword");
    const saveProfile = document.getElementById("saveProfile");
    const successMessage = document.getElementById("successMessage");

    // ---------- SHOW DATA ----------
    function render(profile, rank) {
        usernameInput.value = profile.username;
        emailInput.value = profile.email;

        document.getElementById("heroUsername").textContent = profile.username;
        QA.setAvatar(document.getElementById("bigAvatar"), profile);

        document.getElementById("statScore").textContent = profile.totalScore;
        document.getElementById("statQuizzes").textContent = profile.quizzesPlayed;
        document.getElementById("statCorrect").textContent = profile.correctAnswers;
        document.getElementById("statRank").textContent = "#" + rank;

        QA.initNav(profile);
    }

    try {
        const data = await QA.api("/users/profile");
        render(data.user, data.rank);
    } catch (error) {
        alert(error.message);
    }

    // ---------- LIVE PREVIEW OF THE CHOSEN PICTURE ----------
    pictureInput.addEventListener("change", function () {
        const file = pictureInput.files[0];

        if (!file) { return; }

        if (file.size > 2 * 1024 * 1024) {
            alert("⚠️ Image is too large (max 2 MB).");
            pictureInput.value = "";
            return;
        }

        const reader = new FileReader();
        reader.onload = function () {
            document.getElementById("bigAvatar").innerHTML =
                '<img class="avatar-img" alt="" src="' + reader.result + '">';
        };
        reader.readAsDataURL(file);
    });

    // ---------- SAVE ----------
    saveProfile.addEventListener("click", async function () {

        const username = usernameInput.value.trim();

        if (!username) {
            alert("⚠️ Username cannot be empty!");
            return;
        }

        // FormData = multipart/form-data (text fields + optional file)
        const form = new FormData();
        form.append("username", username);
        form.append("email", emailInput.value.trim());

        if (pictureInput.files[0]) {
            form.append("profilePicture", pictureInput.files[0]); // field name must match multer.single("profilePicture")
        }

        if (newPasswordInput.value) {
            form.append("currentPassword", currentPasswordInput.value);
            form.append("newPassword", newPasswordInput.value);
        }

        saveProfile.disabled = true;

        try {
            const data = await QA.api("/users/profile", { method: "PUT", body: form });

            render(data.user, data.rank);

            pictureInput.value = "";
            currentPasswordInput.value = "";
            newPasswordInput.value = "";

            successMessage.style.display = "block";
            setTimeout(function () { successMessage.style.display = "none"; }, 3000);
        } catch (error) {
            alert("❌ " + error.message);
        } finally {
            saveProfile.disabled = false;
        }
    });

})();
