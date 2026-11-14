// ======================================================
// QUIZ ARENA - API QUIZ ENGINE
// Questions are loaded dynamically from Open Trivia DB.
// ======================================================

// ===============================
// TOPIC (from the URL: quiz.html?topic=Java)
// ===============================
const selectedTopic = new URLSearchParams(window.location.search).get("topic");

if (!selectedTopic) {
    alert("Please select a quiz first.");
    window.location.href = "dashboard.html";
}

// ===============================
// HOW THE QUIZ WORKS NOW
// 1. POST /api/quiz/start   -> the SERVER fetches questions from Open Trivia DB
//                              and keeps the right answers; we get questions only.
// 2. POST /api/quiz/answer  -> after each click the server says right/wrong.
// 3. POST /api/quiz/submit  -> the server calculates the final score and saves it in MongoDB.
// The browser never decides the score.
// ===============================
let currentUsername = "";
let quizId = null;

// ===============================
// QUIZ VARIABLES
// ===============================
let questions = [];
let currentQuestionIndex = 0;
let score = 0;
let correctAnswers = 0;
let quizSeconds = 0;
let answered = false;
let quizTimer = null;

// ===============================
// DOM ELEMENTS
// ===============================
const questionText = document.getElementById("questionText");
const optionsContainer = document.getElementById("options");
const questionNumber = document.getElementById("questionNumber");
const totalQuestions = document.getElementById("totalQuestions");
const progressBar = document.getElementById("progressBar");
const nextButton = document.getElementById("nextButton");
const answerMessage = document.getElementById("answerMessage");
const timeDisplay = document.getElementById("time");
const timer = document.getElementById("timer");
const liveScore = document.getElementById("liveScore");
const usernameElement = document.getElementById("quizUsername");
const avatarElement = document.getElementById("quizAvatar");
const topicElement = document.getElementById("questionTopic");

// ===============================
// USER INFORMATION
// ===============================
if (topicElement && selectedTopic) {
    topicElement.textContent = selectedTopic.toUpperCase() + " QUIZ";
}

// ===============================
// SHOW LOADING STATE
// ===============================
function showLoading() {
    if (questionText) {
        questionText.textContent = "Loading questions from API...";
    }

    if (optionsContainer) {
        optionsContainer.innerHTML = `
            <div class="api-loading">
                <div class="api-spinner"></div>
                <p>Fetching fresh questions...</p>
            </div>
        `;
    }

    if (nextButton) {
        nextButton.disabled = true;
    }
}

// ===============================
// SHOW API ERROR
// ===============================
function showApiError(message) {
    if (questionText) {
        questionText.textContent = "Unable to load quiz questions.";
    }

    if (optionsContainer) {
        optionsContainer.innerHTML = `
            <div class="api-error">
                <strong>⚠️ ${QA.escapeHTML(message)}</strong>
                <p>Please check your internet connection and try again.</p>
                <button type="button" class="next-btn" id="retryButton">
                    Try Again ↻
                </button>
                <button type="button" class="secondary-api-btn" id="dashboardButton">
                    Back to Dashboard
                </button>
            </div>
        `;

        document.getElementById("retryButton")?.addEventListener("click", loadQuestions);
        document.getElementById("dashboardButton")?.addEventListener("click", function () {
            window.location.href = "dashboard.html";
        });
    }

    if (answerMessage) {
        answerMessage.textContent = "";
    }
}

// ===============================
// START QUIZ ON THE SERVER
// ===============================
async function loadQuestions() {
    showLoading();

    try {
        const data = await QA.api("/quiz/start", { method: "POST", body: { topic: selectedTopic } });

        quizId = data.quizId;
        questions = data.questions;   // [{ question, options }]  - no answers!

        if (totalQuestions) {
            totalQuestions.textContent = questions.length;
        }

        currentQuestionIndex = 0;
        score = 0;
        correctAnswers = 0;
        quizSeconds = 0;
        answered = false;

        if (liveScore) {
            liveScore.textContent = "0";
        }

        startTimer();
        loadQuestion();
    } catch (error) {
        console.error("Quiz API error:", error);
        showApiError(error.message || "Could not fetch questions.");
    }
}

// ===============================
// TIMER
// ===============================
function startTimer() {
    if (quizTimer) {
        clearInterval(quizTimer);
    }

    quizTimer = setInterval(function () {
        quizSeconds++;
        updateTimer();
    }, 1000);
}

function updateTimer() {
    const minutes = Math.floor(quizSeconds / 60);
    const seconds = quizSeconds % 60;

    if (timeDisplay) {
        timeDisplay.textContent =
            String(minutes).padStart(2, "0") + ":" +
            String(seconds).padStart(2, "0");
    }

    if (quizSeconds >= 60 && timer) {
        timer.classList.add("warning");
    }
}

// ===============================
// LOAD QUESTION
// ===============================
function loadQuestion() {
    answered = false;

    nextButton.disabled = true;
    nextButton.textContent = "Next Question →";

    answerMessage.textContent = "";
    answerMessage.className = "answer-message";

    const question = questions[currentQuestionIndex];

    questionNumber.textContent = currentQuestionIndex + 1;
    questionText.textContent = question.question;

    const progress = ((currentQuestionIndex + 1) / questions.length) * 100;
    progressBar.style.width = progress + "%";

    optionsContainer.innerHTML = "";

    question.options.forEach(function (optionText) {
        const button = document.createElement("button");

        button.className = "option";
        button.textContent = optionText;
        button.type = "button";

        button.addEventListener("click", function () {
            checkAnswer(button, optionText);
        });

        optionsContainer.appendChild(button);
    });
}

// ===============================
// CHECK ANSWER  (the server tells us if it was right)
// ===============================
async function checkAnswer(selectedButton, selectedAnswer) {
    if (answered) {
        return;
    }

    answered = true;

    const allOptions = document.querySelectorAll(".option");

    allOptions.forEach(function (option) {
        option.disabled = true;
    });

    let result;

    try {
        result = await QA.api("/quiz/answer", {
            method: "POST",
            body: { quizId: quizId, index: currentQuestionIndex, answer: selectedAnswer }
        });
    } catch (error) {
        answerMessage.textContent = "⚠️ " + error.message;
        answered = false;
        allOptions.forEach(function (option) { option.disabled = false; });
        return;
    }

    if (result.correct) {
        selectedButton.classList.add("correct");

        score += result.points;
        correctAnswers++;

        if (liveScore) {
            liveScore.textContent = score;
        }

        answerMessage.textContent = "🎉 Correct! +" + result.points + " points";
        answerMessage.style.color = "#166534";
        answerMessage.style.background = "#dcfce7";
    } else {
        selectedButton.classList.add("wrong");

        allOptions.forEach(function (option) {
            if (option.textContent === result.correctAnswer) {
                option.classList.add("correct");
            }
        });

        answerMessage.textContent = "❌ Wrong answer!";
        answerMessage.style.color = "#991b1b";
        answerMessage.style.background = "#fee2e2";
    }

    nextButton.disabled = false;

    if (currentQuestionIndex === questions.length - 1) {
        nextButton.textContent = "Finish Quiz 🏆";
    }
}

// ===============================
// NEXT QUESTION
// ===============================
nextButton.addEventListener("click", function () {
    currentQuestionIndex++;

    if (currentQuestionIndex >= questions.length) {
        finishQuiz();
        return;
    }

    loadQuestion();
});

// ===============================
// FINISH QUIZ  ->  POST /api/quiz/submit
// ===============================
async function finishQuiz() {
    if (quizTimer) {
        clearInterval(quizTimer);
    }

    nextButton.disabled = true;
    nextButton.textContent = "Saving result...";

    try {
        const data = await QA.api("/quiz/submit", { method: "POST", body: { quizId: quizId } });
        window.location.href = "result.html?id=" + encodeURIComponent(data.attempt.id);
    } catch (error) {
        alert("Could not save your result: " + error.message);
        window.location.href = "dashboard.html";
    }
}

// ===============================
// START QUIZ
// ===============================
(async function () {
    const user = await QA.requireAuth();
    currentUsername = user.username;

    if (usernameElement) {
        usernameElement.textContent = user.username;
    }
    QA.setAvatar(avatarElement, user);

    loadQuestions();
})();
