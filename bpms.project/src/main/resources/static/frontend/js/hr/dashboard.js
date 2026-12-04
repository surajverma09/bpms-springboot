
const API_BASE_URL = "http://localhost:8080";

const token = sessionStorage.getItem("authToken");
const userRole = sessionStorage.getItem("userRole");

// HR Authentication Guard
if (!token || userRole !== "HR") {
    sessionStorage.clear();
    window.location.href = "../login.html";
}

// API Request Helper
async function apiRequest(endpoint) {

    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        method: "GET",
        headers: {
            "Authorization": `Bearer ${token}`,
            "Content-Type": "application/json"
        }
    });

    if (response.status === 401 || response.status === 403) {
        throw new Error(
            response.status === 401
                ? "Session expired. Please log in again."
                : "You are not authorized to access this resource."
        );
    }

    if (!response.ok) {
        throw new Error(
            `Unable to fetch ${endpoint}. Status: ${response.status}`
        );
    }

    return response.json();
}

// Load HR Profile
function loadHRProfile() {

    const name = sessionStorage.getItem("userName") || "HR";

    document.getElementById("userName").textContent = name;
    document.getElementById("welcomeName").textContent = name;

    document.querySelector(".profile-icon").textContent =
        name.charAt(0).toUpperCase();
}

// Load Dashboard Statistics
async function loadDashboardStats() {

    try {

        const [tasks, instances] = await Promise.all([
            apiRequest("/api/task"),
            apiRequest("/api/process-instance")
        ]);

        const assignedTasks = tasks.length;

        const pendingApprovals = tasks.filter(
            task => task.status === "PENDING"
        ).length;

        const completedTasks = tasks.filter(
            task =>
                task.status === "APPROVED" ||
                task.status === "REJECTED"
        ).length;

        const activeWorkflows = instances.filter(
            instance =>
                instance.status === "RUNNING" ||
                instance.status === "IN_PROGRESS"
        ).length;

        document.getElementById("assignedTasks").textContent =
            assignedTasks;

        document.getElementById("pendingApprovals").textContent =
            pendingApprovals;

        document.getElementById("activeWorkflows").textContent =
            activeWorkflows;

        document.getElementById("completedTasks").textContent =
            completedTasks;

    } catch (error) {

        console.error("HR Dashboard loading error:", error);

        document.getElementById("assignedTasks").textContent = "Error";
        document.getElementById("pendingApprovals").textContent = "Error";
        document.getElementById("activeWorkflows").textContent = "Error";
        document.getElementById("completedTasks").textContent = "Error";
    }
}

// Quick Actions
document.getElementById("viewTasks").addEventListener("click", () => {
    window.location.href = "tasks.html";
});

document.getElementById("viewWorkflows").addEventListener("click", () => {
    window.location.href = "process-instances.js.html";
});

document.getElementById("viewProfile").addEventListener("click", () => {
    window.location.href = "profile.html";
});

// Logout
document.getElementById("logoutButton").addEventListener("click", () => {

    sessionStorage.clear();
    window.location.href = "../login.html";
});

// Initialize Dashboard
loadHRProfile();
loadDashboardStats();
