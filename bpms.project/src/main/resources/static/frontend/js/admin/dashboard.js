
const API_BASE_URL = "http://localhost:8080";

// Authentication check
const token = sessionStorage.getItem("authToken");
const role = sessionStorage.getItem("userRole");

if (!token || role !== "ADMIN") {
    sessionStorage.clear();
    window.location.replace("../login.html");
}

// Display admin information
const userName = sessionStorage.getItem("userName");

document.getElementById("userName").textContent =
    userName || "Administrator";

document.getElementById("welcomeName").textContent =
    userName || "Admin";

document.querySelector(".profile-icon").textContent =
    userName ? userName.charAt(0).toUpperCase() : "A";


// Reusable API function
async function fetchData(endpoint) {

    const response = await fetch(
        `${API_BASE_URL}${endpoint}`,
        {
            method: "GET",
            headers: {
                "Authorization": `Bearer ${token}`,
                "Content-Type": "application/json"
            }
        }
    );

    if (response.status === 401) {
        sessionStorage.clear();
        window.location.replace("../login.html");
        throw new Error("Session expired. Please log in again.");
    }

    if (!response.ok) {
        throw new Error(
            `Failed to fetch ${endpoint}: ${response.status}`
        );
    }

    return await response.json();
}


// Load dashboard statistics
async function loadDashboardStats() {

    try {

        const [users, processes, instances, tasks] =
            await Promise.all([
                fetchData("/api/users"),
                fetchData("/api/process-definition"),
                fetchData("/api/process-instance"),
                fetchData("/api/task")
            ]);

        // Total users
        document.getElementById("totalUsers").textContent =
            users.length;

        // Total process definitions
        document.getElementById("totalProcesses").textContent =
            processes.length;

        // Active process instances
        const activeCount = instances.filter(
            instance => instance.status === "RUNNING"
        ).length;

        document.getElementById("activeProcesses").textContent =
            activeCount;

        // Pending tasks
        const pendingCount = tasks.filter(
            task => task.status === "PENDING"
        ).length;

        document.getElementById("pendingTasks").textContent =
            pendingCount;

    } catch (error) {

        console.error("Dashboard loading error:", error);

    }
}

document.getElementById("manageUsers")
    .addEventListener("click", function () {

        window.location.href = "users.html";

    });

document.getElementById("manageProcesses")
    .addEventListener("click", function () {

        window.location.href = "processes.html";

    });

document.getElementById("viewAuditLogs")
    .addEventListener("click", function () {

        window.location.href = "audit-logs.html";

    });

// Logout
document.getElementById("logoutButton").addEventListener("click", () => {

    sessionStorage.clear();

    window.location.replace("../login.html");

});


// Load dashboard
loadDashboardStats();
