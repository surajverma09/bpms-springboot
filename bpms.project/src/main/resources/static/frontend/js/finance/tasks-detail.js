
const API_BASE_URL = "http://localhost:8080/api";

const token = sessionStorage.getItem("authToken");
const userRole = sessionStorage.getItem("userRole");

// Finance access check
if (!token || userRole !== "FINANCE") {
    sessionStorage.clear();
    window.location.href = "../login.html";
}

// Get Task ID
const params = new URLSearchParams(window.location.search);
const taskId = params.get("id");

// DOM elements
const taskMessage = document.getElementById("taskMessage");
const actionHistoryMessage = document.getElementById("actionHistoryMessage");
const actionHistoryTimeline = document.getElementById("actionHistoryTimeline");

const approvalSection = document.getElementById("approvalSection");
const taskComment = document.getElementById("taskComment");
const approveButton = document.getElementById("approveButton");
const rejectButton = document.getElementById("rejectButton");

let currentTask = null;
let isProcessing = false;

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

// API request helper
async function apiRequest(endpoint, options = {}) {

    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        ...options,
        headers: {
            "Authorization": `Bearer ${token}`,
            ...(options.body ? { "Content-Type": "application/json" } : {}),
            ...options.headers
        }
    });

    if (!response.ok) {

        const errorText = await response.text();

        let errorMessage = errorText;

        try {
            const errorData = JSON.parse(errorText);
            errorMessage = errorData.message || errorData.error || errorText;
        } catch (error) {
            // Keep original response text
        }

        throw new Error(
            errorMessage || `Request failed. Status: ${response.status}`
        );
    }

    if (response.status === 204) {
        return null;
    }

    return response.json();
}

// Show toast notification
function showToast(message, type = "success") {

    const toast = document.getElementById("toastNotification");
    const toastMessage = document.getElementById("toastMessage");

    toastMessage.textContent = message;

    toast.classList.remove("success", "error");
    toast.classList.add(type, "show");

    setTimeout(() => {
        toast.classList.remove("show");
    }, 3000);
}

// Load task details
async function loadTaskDetails() {

    try {

        const task = await apiRequest(`/task/${taskId}`);

        currentTask = task;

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

        const status = String(task.status || "").toUpperCase();

        document.getElementById("taskStatus").innerHTML = `
            <span class="task-detail-status ${escapeHTML(status.toLowerCase())}">
                ${escapeHTML(status)}
            </span>
        `;

        // Show approval controls only for pending tasks
        approvalSection.style.display =
            status === "PENDING" ? "block" : "none";

    } catch (error) {

        console.error("Finance task details error:", error);

        taskMessage.textContent = error.message;
        taskMessage.style.color = "#dc2626";

        approvalSection.style.display = "none";
    }
}

// Load task action history
async function loadActionHistory() {

    try {

        actionHistoryMessage.textContent = "Loading action history...";

        const actions = await apiRequest(
            `/task-action/task/${taskId}`
        );

        actionHistoryTimeline.innerHTML = "";

        if (!actions || actions.length === 0) {

            actionHistoryMessage.textContent =
                "No action history available for this task.";

            return;
        }

        actionHistoryMessage.textContent = "";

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

                <h3>
                    ${escapeHTML(action.actionByUserName || "Unknown User")}
                </h3>

                <p>
                    ${escapeHTML(action.comment || "No comment provided.")}
                </p>

                <span>
                    Action Date: ${escapeHTML(formatDate(action.createdAt))}
                </span>
            `;

            actionHistoryTimeline.appendChild(actionCard);
        });

    } catch (error) {

        console.error("Action history error:", error);

        actionHistoryMessage.textContent = error.message;
        actionHistoryMessage.style.color = "#dc2626";
    }
}

// Approve or reject task
async function processTask(actionType) {

    if (isProcessing) {
        return;
    }

    const comment = taskComment.value.trim();

    if (!comment) {
        showToast("Please enter a comment before submitting.", "error");
        taskComment.focus();
        return;
    }

    if (!currentTask || currentTask.status !== "PENDING") {
        showToast("This task is no longer pending.", "error");
        return;
    }

    const actionVerb =
        actionType === "APPROVE" ? "approve" : "reject";

    const confirmed = window.confirm(
        `Are you sure you want to ${actionVerb} this task?`
    );

    if (!confirmed) {
        return;
    }

    isProcessing = true;

    approveButton.disabled = true;
    rejectButton.disabled = true;

    try {

        await apiRequest(
            `/task/${taskId}/action?typeAction=${actionType}`,
            {
                method: "PATCH",
                body: JSON.stringify({
                    comment: comment
                })
            }
        );

        showToast(
            actionType === "APPROVE"
                ? "Task approved successfully!"
                : "Task rejected successfully!",
            "success"
        );

        taskComment.value = "";

        await loadTaskDetails();
        await loadActionHistory();

    } catch (error) {

        console.error("Finance task action error:", error);

        showToast(error.message, "error");

    } finally {

        isProcessing = false;

        approveButton.disabled = false;
        rejectButton.disabled = false;
    }
}

// Button events
approveButton.addEventListener("click", () => {
    processTask("APPROVE");
});

rejectButton.addEventListener("click", () => {
    processTask("REJECT");
});

// Initial load
if (!taskId || !/^\d+$/.test(taskId) || Number(taskId) <= 0) {

    taskMessage.textContent = "Invalid or missing Task ID.";
    taskMessage.style.color = "#dc2626";

    approvalSection.style.display = "none";

} else {

    loadTaskDetails();
    loadActionHistory();
}
