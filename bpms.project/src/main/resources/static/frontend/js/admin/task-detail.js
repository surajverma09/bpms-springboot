
const API_BASE_URL = "http://localhost:8080/api";

const token = sessionStorage.getItem("authToken");
const userRole = sessionStorage.getItem("userRole");

// Admin access check
if (!token || userRole !== "ADMIN") {
    sessionStorage.clear();
    window.location.href = "../login.html";
}

// Get Task ID from URL
const params = new URLSearchParams(window.location.search);
const taskId = params.get("id");

// DOM elements
const taskMessage = document.getElementById("actionHistoryMessage");
const actionHistoryTimeline = document.getElementById("actionHistoryTimeline");

// Logout
document.getElementById("logoutButton").addEventListener("click", () => {
    sessionStorage.clear();
    window.location.href = "../login.html";
});

// Back button
document.getElementById("backButton").addEventListener("click", () => {
    window.location.href = "tasks.html";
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

// Escape HTML
function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[character]);
}

// Load Task Information
async function loadTaskDetails() {
    try {
        const response = await fetch(`${API_BASE_URL}/task/${taskId}`, {
            method: "GET",
            headers: {
                "Authorization": `Bearer ${token}`,
                "Content-Type": "application/json"
            }
        });

        if (!response.ok) {
            throw new Error(`Unable to load task. Status: ${response.status}`);
        }

        const task = await response.json();

        document.getElementById("taskId").textContent =
            `#${task.id}`;

        document.getElementById("processInstanceId").textContent =
            `#${task.processInstanceId}`;

        document.getElementById("processStepName").textContent =
            task.processStepName || "—";

        document.getElementById("assignedTo").textContent =
            task.assignedToUserName || "—";

        document.getElementById("createdAt").textContent =
            formatDate(task.createdAt);

        document.getElementById("completedAt").textContent =
            formatDate(task.completedAt);

        const statusElement = document.getElementById("taskStatus");
        const status = String(task.status || "").toUpperCase();

        statusElement.innerHTML = `
            <span class="task-detail-status ${escapeHTML(status.toLowerCase())}">
                ${escapeHTML(status || "UNKNOWN")}
            </span>
        `;

    } catch (error) {
        console.error("Task details error:", error);

        document.getElementById("taskId").textContent = "Unavailable";
        taskMessage.textContent = error.message;
        taskMessage.style.color = "#dc2626";
    }
}

// Load Task Action History
async function loadActionHistory() {
    try {
        taskMessage.textContent = "Loading action history...";

        const response = await fetch(
            `${API_BASE_URL}/task-action/task/${taskId}`,
            {
                method: "GET",
                headers: {
                    "Authorization": `Bearer ${token}`,
                    "Content-Type": "application/json"
                }
            }
        );

        if (!response.ok) {
            throw new Error(
                `Unable to load action history. Status: ${response.status}`
            );
        }

        const actions = await response.json();

        actionHistoryTimeline.innerHTML = "";

        if (!actions || actions.length === 0) {
            taskMessage.textContent = "No action history available for this task.";
            return;
        }

        taskMessage.textContent = "";

        actions.forEach(action => {
            const actionType = String(action.action || "").toUpperCase();

            const badgeClass =
                actionType === "APPROVE" ? "approve" :
                    actionType === "REJECT" ? "reject" : "";

            const actionCard = document.createElement("div");

            actionCard.className = "action-history-item";

            actionCard.innerHTML = `
                <span class="action-history-badge ${badgeClass}">
                    ${escapeHTML(actionType)}
                </span>

                <h3>${escapeHTML(action.actionByUserName || "Unknown User")}</h3>

                <p>${escapeHTML(action.comment || "No comment provided.")}</p>

                <span>Action Date: ${escapeHTML(formatDate(action.createdAt))}</span>
            `;

            actionHistoryTimeline.appendChild(actionCard);
        });

    } catch (error) {
        console.error("Action history error:", error);

        taskMessage.textContent = error.message;
        taskMessage.style.color = "#dc2626";
    }
}

// Initial Load
if (!taskId || !/^\d+$/.test(taskId) || Number(taskId) <= 0) {
    taskMessage.textContent = "Invalid or missing Task ID.";
    taskMessage.style.color = "#dc2626";
} else {
    loadTaskDetails();
    loadActionHistory();
}
