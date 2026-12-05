
// ======================================
// EXAMPRO - ONLINE EXAMINATION SYSTEM
// ======================================

// 1. DATABASE INITIALIZATION

const defaultQuestions = [
    {
        id: 1,
        question: "What is the derivative of x²?",
        options: ["x", "2x", "x³", "2"],
        answer: 1
    },
    {
        id: 2,
        question: "What is the value of 5 + 7?",
        options: ["10", "11", "12", "13"],
        answer: 2
    },
    {
        id: 3,
        question: "What is the probability of getting a head when tossing a fair coin?",
        options: ["1/4", "1/2", "1/3", "1"],
        answer: 1
    },
    {
        id: 4,
        question: "Which language is used to structure web pages?",
        options: ["CSS", "JavaScript", "HTML", "Python"],
        answer: 2
    },
    {
        id: 5,
        question: "What is the square root of 81?",
        options: ["7", "8", "9", "10"],
        answer: 2
    }
];

function getData(key, fallback) {
    try {
        const saved = localStorage.getItem(key);
        return saved === null ? fallback : JSON.parse(saved);
    } catch (error) {
        return fallback;
    }
}

function saveData(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
}

let users = getData("examUsers", []);
let questions = getData("examQuestions", defaultQuestions);
let results = getData("examResults", []);

if (!localStorage.getItem("examQuestions")) {
    saveData("examQuestions", defaultQuestions);
}

// 2. APPLICATION STATE

let currentRole = "student";
let currentUser = null;
let currentQuestion = 0;
let userAnswers = [];
let activeQuestions = [];
let timerInterval = null;
let timeLeft = 0;
let examSubmitted = false;

const ADMIN_EMAIL = "admin@exampro.com";
const ADMIN_PASSWORD = "admin123";

const EXAM_DURATION = 10;
const EXAM_TITLE = "General Knowledge Examination";

// 3. HELPER FUNCTIONS

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}

function showSection(sectionId) {
    const sections = [
        "loginSection",
        "studentDashboard",
        "examSection",
        "adminDashboard",
        "resultSection"
    ];

    sections.forEach(id => {
        document.getElementById(id).classList.add("hidden");
    });

    document.getElementById(sectionId).classList.remove("hidden");
}

function showLogin(role = "student") {
    currentRole = role;

    document.getElementById("loginForm").classList.remove("hidden");
    document.getElementById("registerForm").classList.add("hidden");
    document.getElementById("registerArea").classList.toggle(
        "hidden", role === "admin"
    );

    document.getElementById("studentTab").classList.toggle(
        "active", role === "student"
    );

    document.getElementById("adminTab").classList.toggle(
        "active", role === "admin"
    );

    document.getElementById("loginMessage").textContent =
        role === "admin" ? "Administrator login" : "";

    document.getElementById("loginEmail").value = "";
    document.getElementById("loginPassword").value = "";

    showSection("loginSection");
}

function showRegister() {
    document.getElementById("loginForm").classList.add("hidden");
    document.getElementById("registerArea").classList.add("hidden");
    document.getElementById("registerForm").classList.remove("hidden");
    document.getElementById("loginMessage").textContent = "";
}

function updateHeader(name) {
    document.getElementById("headerUser").textContent = name;
    document.getElementById("logoutBtn").classList.remove("hidden");
}

// 4. STUDENT REGISTRATION

document.getElementById("signupForm").addEventListener("submit", function(e) {
    e.preventDefault();

    const name = document.getElementById("regName").value.trim();
    const email = document.getElementById("regEmail").value.trim().toLowerCase();
    const password = document.getElementById("regPassword").value;

    if (!name || !email || !password) return;

    if (email === ADMIN_EMAIL) {
        alert("This email is reserved for the administrator.");
        return;
    }

    if (users.some(user => user.email === email)) {
        alert("This email is already registered.");
        return;
    }

    users.push({
        id: Date.now(),
        name,
        email,
        password,
        role: "student"
    });

    saveData("examUsers", users);

    alert("Registration successful! Please log in.");

    this.reset();
    showLogin("student");
});

// 5. LOGIN SYSTEM

document.getElementById("loginForm").addEventListener("submit", function(e) {
    e.preventDefault();

    const email = document.getElementById("loginEmail")
        .value.trim().toLowerCase();

    const password = document.getElementById("loginPassword").value;

    const message = document.getElementById("loginMessage");

    if (currentRole === "admin") {
        if (email === ADMIN_EMAIL && password === ADMIN_PASSWORD) {
            currentUser = {
                name: "Administrator",
                email: ADMIN_EMAIL,
                role: "admin"
            };

            updateHeader("Administrator");
            loadAdminDashboard();
        } else {
            message.textContent = "Incorrect administrator credentials.";
        }

        return;
    }

    const user = users.find(u =>
        u.email === email &&
        u.password === password
    );

    if (!user) {
        message.textContent = "Invalid email or password.";
        return;
    }

    currentUser = user;
    updateHeader(user.name);
    loadStudentDashboard();
});

// 6. STUDENT DASHBOARD

function loadStudentDashboard() {
    showSection("studentDashboard");

    const myResults = results.filter(
        result => result.studentEmail === currentUser.email
    );

    const average = myResults.length
        ? myResults.reduce((sum, r) => sum + r.percentage, 0)
            / myResults.length
        : 0;

    document.getElementById("studentName").textContent = currentUser.name;
    document.getElementById("availableCount").textContent =
        questions.length > 0 ? "1" : "0";

    document.getElementById("completedCount").textContent =
        myResults.length;

    document.getElementById("averageScore").textContent =
        average.toFixed(1) + "%";

    const examList = document.getElementById("examList");

    examList.innerHTML = questions.length
        ? `
        <div class="exam-card">
            <div>
                <h3>${EXAM_TITLE}</h3>
                <p>${questions.length} questions | ${EXAM_DURATION} minutes</p>
            </div>
            <button class="primary" onclick="startExam()">
                Start Examination
            </button>
        </div>
        `
        : `<div class="empty">No questions available yet.</div>`;

    renderStudentResults();
}

function renderStudentResults() {
    const myResults = results.filter(
        result => result.studentEmail === currentUser.email
    );

    const container = document.getElementById("studentResults");

    if (!myResults.length) {
        container.innerHTML =
            `<div class="empty">You have not completed any examinations.</div>`;
        return;
    }

    container.innerHTML = `
        <div class="table-wrap">
        <table>
            <thead>
                <tr>
                    <th>Examination</th>
                    <th>Score</th>
                    <th>Percentage</th>
                    <th>Date</th>
                </tr>
            </thead>
            <tbody>
                ${myResults.map(r => `
                    <tr>
                        <td>${escapeHTML(r.examTitle)}</td>
                        <td>${r.score}/${r.total}</td>
                        <td>${r.percentage.toFixed(1)}%</td>
                        <td>${escapeHTML(r.date)}</td>
                    </tr>
                `).join("")}
            </tbody>
        </table>
        </div>
    `;
}

// 7. START EXAMINATION

function startExam() {
    if (questions.length === 0) {
        alert("There are no questions available.");
        return;
    }

    activeQuestions = [...questions];
    currentQuestion = 0;
    userAnswers = new Array(activeQuestions.length).fill(null);
    examSubmitted = false;

    timeLeft = EXAM_DURATION * 60;

    document.getElementById("examTitle").textContent = EXAM_TITLE;

    showSection("examSection");
    renderQuestion();
    startTimer();
}

// 8. DISPLAY QUESTIONS

function renderQuestion() {
    const q = activeQuestions[currentQuestion];

    document.getElementById("questionProgress").textContent =
        `Question ${currentQuestion + 1} of ${activeQuestions.length}`;

    let optionsHTML = q.options.map((option, index) => `
        <label class="answer-option">
            <input
                type="radio"
                name="answer"
                value="${index}"
                ${userAnswers[currentQuestion] === index ? "checked" : ""}
            >
            <span>${String.fromCharCode(65 + index)}. ${escapeHTML(option)}</span>
        </label>
    `).join("");

    document.getElementById("questionArea").innerHTML = `
        <div class="question-card">
            <h3 class="question-title">
                ${currentQuestion + 1}. ${escapeHTML(q.question)}
            </h3>
            ${optionsHTML}
        </div>
    `;

    document.querySelectorAll('input[name="answer"]').forEach(input => {
        input.addEventListener("change", function() {
            userAnswers[currentQuestion] = Number(this.value);
        });
    });

    document.getElementById("previousBtn").disabled =
        currentQuestion === 0;

    document.getElementById("previousBtn").style.opacity =
        currentQuestion === 0 ? "0.4" : "1";

    document.getElementById("nextBtn").classList.toggle(
        "hidden", currentQuestion === activeQuestions.length - 1
    );

    document.getElementById("submitExamBtn").classList.toggle(
        "hidden", currentQuestion !== activeQuestions.length - 1
    );
}

// 9. EXAMINATION NAVIGATION

function nextQuestion() {
    if (currentQuestion < activeQuestions.length - 1) {
        currentQuestion++;
        renderQuestion();
    }
}

function previousQuestion() {
    if (currentQuestion > 0) {
        currentQuestion--;
        renderQuestion();
    }
}

// 10. COUNTDOWN TIMER

function startTimer() {
    clearInterval(timerInterval);
    updateTimerDisplay();

    timerInterval = setInterval(() => {
        timeLeft--;
        updateTimerDisplay();

        if (timeLeft <= 0) {
            clearInterval(timerInterval);
            submitExam(true);
        }
    }, 1000);
}

function updateTimerDisplay() {
    const minutes = Math.floor(timeLeft / 60);
    const seconds = timeLeft % 60;

    document.getElementById("timer").textContent =
        `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

// 11. AUTOMATIC MARKING AND SUBMISSION

function submitExam(autoSubmit = false) {
    if (examSubmitted) return;

    if (!autoSubmit) {
        const confirmed = confirm(
            "Are you sure you want to submit your examination?"
        );

        if (!confirmed) return;
    }

    examSubmitted = true;
    clearInterval(timerInterval);

    let score = 0;

    activeQuestions.forEach((q, index) => {
        if (userAnswers[index] === q.answer) {
            score++;
        }
    });

    const total = activeQuestions.length;
    const percentage = (score / total) * 100;

    const result = {
        id: Date.now(),
        studentName: currentUser.name,
        studentEmail: currentUser.email,
        examTitle: EXAM_TITLE,
        score,
        total,
        percentage,
        date: new Date().toLocaleString()
    };

    results.push(result);
    saveData("examResults", results);

    document.getElementById("resultScore").textContent =
        percentage.toFixed(1) + "%";

    document.getElementById("resultDetails").textContent =
        `You scored ${score} out of ${total} questions.`;

    showSection("resultSection");
}

// 12. RETURN TO DASHBOARD

function returnToDashboard() {
    if (currentUser.role === "admin") {
        loadAdminDashboard();
    } else {
        loadStudentDashboard();
    }
}

// 13. ADMIN DASHBOARD

function loadAdminDashboard() {
    showSection("adminDashboard");

    document.getElementById("adminStudents").textContent = users.length;
    document.getElementById("adminQuestions").textContent = questions.length;
    document.getElementById("adminAttempts").textContent = results.length;

    renderAdminQuestions();
    renderAdminResults();
}

// 14. ADD NEW QUESTIONS

document.getElementById("questionForm").addEventListener("submit", function(e) {
    e.preventDefault();

    if (!currentUser || currentUser.role !== "admin") return;

    const question = document.getElementById("questionText").value.trim();

    const options = [
        document.getElementById("optionA").value.trim(),
        document.getElementById("optionB").value.trim(),
        document.getElementById("optionC").value.trim(),
        document.getElementById("optionD").value.trim()
    ];

    const answer = Number(document.getElementById("correctAnswer").value);

    if (!question || options.some(option => !option)) {
        alert("Please complete all question fields.");
        return;
    }

    questions.push({
        id: Date.now(),
        question,
        options,
        answer
    });

    saveData("examQuestions", questions);

    this.reset();

    document.getElementById("adminMessage").textContent =
        "Question added successfully!";

    loadAdminDashboard();
});

// 15. ADMIN QUESTION BANK

function renderAdminQuestions() {
    const container = document.getElementById("adminQuestionList");

    if (!questions.length) {
        container.innerHTML =
            `<div class="empty">No questions have been added.</div>`;
        return;
    }

    container.innerHTML = questions.map((q, index) => `
        <div class="question-card">
            <h3>${index + 1}. ${escapeHTML(q.question)}</h3>
            <p class="muted">
                Correct answer:
                ${String.fromCharCode(65 + q.answer)}.
                ${escapeHTML(q.options[q.answer])}
            </p>
            <button class="delete-btn"
                onclick="deleteQuestion(${q.id})">
                Delete Question
            </button>
        </div>
    `).join("");
}

function deleteQuestion(id) {
    if (!confirm("Delete this question?")) return;

    questions = questions.filter(q => q.id !== id);

    saveData("examQuestions", questions);
    loadAdminDashboard();
}

// 16. ADMIN RESULTS

function renderAdminResults() {
    const container = document.getElementById("adminResults");

    if (!results.length) {
        container.innerHTML =
            `<div class="empty">No examination results available.</div>`;
        return;
    }

    container.innerHTML = `
        <div class="table-wrap">
        <table>
            <thead>
                <tr>
                    <th>Student</th>
                    <th>Email</th>
                    <th>Score</th>
                    <th>Percentage</th>
                    <th>Date</th>
                </tr>
            </thead>
            <tbody>
                ${results.map(r => `
                    <tr>
                        <td>${escapeHTML(r.studentName)}</td>
                        <td>${escapeHTML(r.studentEmail)}</td>
                        <td>${r.score}/${r.total}</td>
                        <td>${r.percentage.toFixed(1)}%</td>
                        <td>${escapeHTML(r.date)}</td>
                    </tr>
                `).join("")}
            </tbody>
        </table>
        </div>
    `;
}

// 17. LOGOUT

function logout() {
    clearInterval(timerInterval);

    currentUser = null;
    activeQuestions = [];
    userAnswers = [];

    document.getElementById("logoutBtn").classList.add("hidden");
    document.getElementById("headerUser").textContent =
        "Online Examination Portal";

    showLogin("student");
}

// 18. START APPLICATION

showLogin("student");
