
const API_BASE_URL = "http://localhost:8080/api";

const token = sessionStorage.getItem("authToken");
const userRole = sessionStorage.getItem("userRole");

// Employee access check
if (!token || userRole !== "EMPLOYEE") {
    sessionStorage.clear();
    window.location.href = "../login.html";
}

// DOM elements
const taskTableBody = document.getElementById("taskTableBody");
const taskMessage = document.getElementById("taskMessage");
const searchTask = document.getElementById("searchTask");
const statusFilter = document.getElementById("statusFilter");

let allTasks = [];

// Display Employee name
const employeeName = sessionStorage.getItem("userName") || "Employee";

document.getElementById("employeeName").textContent = employeeName;

document.querySelector(".profile-icon").textContent =
    employeeName.trim().charAt(0).toUpperCase() || "E";

// Logout
document.getElementById("logoutButton").addEventListener("click", () => {
    sessionStorage.clear();
    window.location.href = "../login.html";
});

// Format date
function formatDate(dateValue) {

    if (!dateValue) {
        return "—";
    }

    const date = new Date(dateValue);

    if (isNaN(date.getTime())) {
        return "—";
    }

    return date.toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit"
    });
}

// Prevent HTML injection
function escapeHTML(value) {

    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[character]);
}

// Load Employee's assigned tasks
async function loadTasks() {

    try {

        taskMessage.textContent = "Loading your tasks...";

        const response = await fetch(`${API_BASE_URL}/task`, {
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
                    : "You are not authorized to access these tasks."
            );
        }

        if (!response.ok) {
            throw new Error(`Failed to load tasks. Status: ${response.status}`);
        }

        allTasks = await response.json();

        updateTaskStatistics();
        renderTasks(allTasks);

        taskMessage.textContent = "";

    } catch (error) {

        console.error("Error loading Employee tasks:", error);

        taskMessage.textContent = error.message;
        taskMessage.style.color = "#dc2626";
    }
}

// Update task statistics
function updateTaskStatistics() {

    const total = allTasks.length;

    const pending = allTasks.filter(
        task => task.status === "PENDING"
    ).length;

    const approved = allTasks.filter(
        task => task.status === "APPROVED"
    ).length;

    const rejected = allTasks.filter(
        task => task.status === "REJECTED"
    ).length;

    document.getElementById("totalTasks").textContent = total;
    document.getElementById("pendingTasks").textContent = pending;
    document.getElementById("approvedTasks").textContent = approved;
    document.getElementById("rejectedTasks").textContent = rejected;
}

// Render tasks table
function renderTasks(tasks) {

    taskTableBody.innerHTML = "";

    if (!tasks || tasks.length === 0) {

        taskTableBody.innerHTML = `
            <tr>
                <td colspan="7" style="text-align:center; padding:25px;">
                    No assigned tasks found.
                </td>
            </tr>
        `;

        return;
    }

    tasks.forEach(task => {

        const status = String(task.status || "").toLowerCase();

        const row = document.createElement("tr");

        row.innerHTML = `
            <td>#${escapeHTML(task.id)}</td>

            <td>#${escapeHTML(task.processInstanceId)}</td>

            <td>${escapeHTML(task.processStepName)}</td>

            <td>${escapeHTML(formatDate(task.createdAt))}</td>

            <td>${escapeHTML(formatDate(task.completedAt))}</td>

            <td>
                <span class="task-status ${escapeHTML(status)}">
                    ${escapeHTML(task.status)}
                </span>
            </td>

            <td>
                <button
                    class="view-task-button"
                    data-task-id="${escapeHTML(task.id)}">
                    View
                </button>
            </td>
        `;

        taskTableBody.appendChild(row);
    });
}

// Search and status filtering
function filterTasks() {

    const searchValue = searchTask.value.trim().toLowerCase();
    const selectedStatus = statusFilter.value;

    const filteredTasks = allTasks.filter(task => {

        const matchesSearch =
            String(task.id ?? "").toLowerCase().includes(searchValue) ||
            String(task.processInstanceId ?? "").toLowerCase().includes(searchValue) ||
            String(task.processStepName ?? "").toLowerCase().includes(searchValue);

        const matchesStatus =
            !selectedStatus || task.status === selectedStatus;

        return matchesSearch && matchesStatus;
    });

    renderTasks(filteredTasks);
}

searchTask.addEventListener("input", filterTasks);
statusFilter.addEventListener("change", filterTasks);

// View task details
taskTableBody.addEventListener("click", event => {

    const button = event.target.closest(".view-task-button");

    if (!button) {
        return;
    }

    const taskId = button.dataset.taskId;

    window.location.href =
        `task-detail.html?id=${encodeURIComponent(taskId)}`;
});

// Initial load
loadTasks();
