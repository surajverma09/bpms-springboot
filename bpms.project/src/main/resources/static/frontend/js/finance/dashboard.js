
const API_BASE_URL = "http://localhost:8080";

const token = sessionStorage.getItem("authToken");
const userRole = sessionStorage.getItem("userRole");

// Finance authentication guard
if (!token || userRole !== "FINANCE") {
    sessionStorage.clear();
    window.location.href = "../login.html";
}

// API request helper
async function apiRequest(endpoint) {

    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        method: "GET",
        headers: {
            "Authorization": `Bearer ${token}`,
            "Content-Type": "application/json"
        }
    });

    if (!response.ok) {
        throw new Error(
            `Unable to fetch ${endpoint}. Status: ${response.status}`
        );
    }

    return await response.json();
}

// Load Finance profile
function loadFinanceProfile() {

    const name = sessionStorage.getItem("userName") || "Finance";

    document.getElementById("userName").textContent = name;
    document.getElementById("welcomeName").textContent = name;

    document.querySelector(".profile-icon").textContent =
        name.charAt(0).toUpperCase();
}

// Load dashboard statistics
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

        console.error("Finance dashboard loading error:", error);

        document.getElementById("assignedTasks").textContent = "Error";
        document.getElementById("pendingApprovals").textContent = "Error";
        document.getElementById("activeWorkflows").textContent = "Error";
        document.getElementById("completedTasks").textContent = "Error";
    }
}

// Quick actions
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

// Initialize dashboard
loadFinanceProfile();
loadDashboardStats();
