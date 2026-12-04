
const API_BASE_URL = "http://localhost:8080";

// Authentication
const token = sessionStorage.getItem("authToken");
const userRole = sessionStorage.getItem("userRole");

if (!token || userRole !== "ADMIN") {
    sessionStorage.clear();
    window.location.href = "../login.html";
}

// DOM Elements
const detailsMessage = document.getElementById("detailsMessage");

const instanceId = document.getElementById("instanceId");
const processName = document.getElementById("processName");
const processDefinitionId = document.getElementById("processDefinitionId");
const processVersion = document.getElementById("processVersion");
const startedBy = document.getElementById("startedBy");
const instanceStatus = document.getElementById("instanceStatus");
const createdAt = document.getElementById("createdAt");
const updatedAt = document.getElementById("updatedAt");

// Updated HTML IDs
const requestData = document.getElementById("instanceRequestData");
const copyJsonButton = document.getElementById("instanceCopyJsonButton");

const activityMessage = document.getElementById("instanceActivityMessage");
const activityTimeline = document.getElementById("instanceActivityTimeline");

// API Helper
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
        throw new Error(`API request failed: ${response.status}`);
    }

    return response.json();
}

// Format Date
function formatDate(value) {

    if (!value) return "—";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "—";

    return date.toLocaleString();
}

// Status CSS
function getStatusClass(status) {

    const classes = {
        PENDING: "status-pending",
        RUNNING: "status-in-progress",
        IN_PROGRESS: "status-in-progress",
        COMPLETED: "status-completed",
        REJECTED: "status-rejected"
    };

    return classes[status] || "";
}

// Load Process Instance Details
async function loadInstanceDetails() {

    const params = new URLSearchParams(window.location.search);
    const id = params.get("id");

    if (!id || !/^\d+$/.test(id)) {
        detailsMessage.textContent = "Invalid process instance ID.";
        return;
    }

    try {

        detailsMessage.textContent = "Loading process instance details...";

        const instance = await apiRequest(
            `/api/process-instance/${encodeURIComponent(id)}`
        );

        // Basic Information
        instanceId.textContent = instance.id ?? "—";
        processName.textContent = instance.processDefinitionName ?? "—";
        processDefinitionId.textContent = instance.processDefinitionId ?? "—";
        processVersion.textContent = instance.processDefinitionVersion ?? "—";
        startedBy.textContent = instance.startedByUserName ?? "—";

        // Status
        const status = String(instance.status || "UNKNOWN").toUpperCase();

        instanceStatus.textContent = status.replaceAll("_", " ");
        instanceStatus.className =
            `detail-status ${getStatusClass(status)}`;

        // Dates
        createdAt.textContent = formatDate(instance.createdAt);
        updatedAt.textContent = formatDate(instance.updatedAt);

        // Request Data
        requestData.textContent =
            instance.requestData &&
            Object.keys(instance.requestData).length > 0
                ? JSON.stringify(instance.requestData, null, 4)
                : "No request data available.";

        detailsMessage.textContent = "";

        // Load Activity Timeline
        await loadActivityTimeline(instance);

    } catch (error) {

        detailsMessage.textContent = error.message;
    }
}
// Back to Process Instances
document.getElementById("backButton").addEventListener("click", () => {
    window.location.href = "process-instances.html";
});
// Initial Load

async function loadActivityTimeline(instance) {

    try {

        activityMessage.textContent = "Loading activity history...";
        activityTimeline.innerHTML = "";

        // Fetch tasks and audit logs
        const [tasks, auditLogs] = await Promise.all([
            apiRequest("/api/task"),
            apiRequest("/api/audit-log")
        ]);

        // Find tasks belonging to this process instance
        const instanceTasks = tasks.filter(task =>
            Number(task.processInstanceId) === Number(instance.id)
        );

        // Collect task IDs
        const taskIds = new Set(
            instanceTasks.map(task => Number(task.id))
        );

        // Filter process instance and task audit logs
        const relevantLogs = auditLogs.filter(log => {

            const entityType = String(log.entityType).toUpperCase();

            if (entityType === "PROCESS_INSTANCE") {
                return Number(log.entityId) === Number(instance.id);
            }

            if (entityType === "TASK") {
                return taskIds.has(Number(log.entityId));
            }

            return false;
        });

        // Sort events chronologically
        relevantLogs.sort((a, b) =>
            new Date(a.createdAt) - new Date(b.createdAt)
        );

        if (relevantLogs.length === 0) {

            activityMessage.textContent =
                "No activity history available for this process instance.";

            return;
        }

        activityMessage.textContent = "";

        // Display timeline events
        relevantLogs.forEach(log => {

            const event = document.createElement("div");
            event.classList.add("activity-item");

            const title = document.createElement("h3");

            title.textContent = String(log.action || "ACTIVITY")
                .replaceAll("_", " ");

            const description = document.createElement("p");
            description.textContent =
                log.details || "No additional details available.";

            const date = document.createElement("span");
            date.textContent = formatDate(log.createdAt);

            event.appendChild(title);
            event.appendChild(description);
            event.appendChild(date);

            activityTimeline.appendChild(event);
        });

    } catch (error) {

        activityMessage.textContent =
            "Unable to load activity history: " + error.message;
    }

}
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
// Copy Request Data JSON
copyJsonButton.addEventListener("click", async () => {

    const jsonText = requestData.textContent;

    if (!jsonText || jsonText === "No request data available.") {
        showToast("No request data available to copy.", "error");
        return;
    }

    try {
        await navigator.clipboard.writeText(jsonText);
        showToast("Request data copied successfully!", "success");

    } catch (error) {
        console.error("Copy JSON error:", error);
        showToast("Unable to copy request data.", "error");
    }
});


loadInstanceDetails();