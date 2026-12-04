
const API_BASE_URL = "http://localhost:8080";

// Authentication
const token = sessionStorage.getItem("authToken");
const userRole = sessionStorage.getItem("userRole");

// FINANCE access only
if (!token || userRole !== "FINANCE") {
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
        let formattedRequestData = "No request data available.";

        if (instance.requestData) {
            try {
                const data = typeof instance.requestData === "string"
                    ? JSON.parse(instance.requestData)
                    : instance.requestData;

                if (
                    data &&
                    typeof data === "object" &&
                    Object.keys(data).length > 0
                ) {
                    formattedRequestData = JSON.stringify(data, null, 4);
                }
            } catch (error) {
                formattedRequestData = String(instance.requestData);
            }
        }

        requestData.textContent = formattedRequestData;

        detailsMessage.textContent = "";

        // Load Finance-visible task timeline
        await loadActivityTimeline(instance);

    } catch (error) {

        detailsMessage.textContent = error.message;
    }
}

// Load Activity Timeline using Finance-visible tasks
async function loadActivityTimeline(instance) {

    try {

        activityMessage.textContent = "Loading task activity...";
        activityTimeline.innerHTML = "";

        const tasks = await apiRequest("/api/task");

        const instanceTasks = tasks.filter(task =>
            Number(task.processInstanceId) === Number(instance.id)
        );

        // Sort tasks chronologically
        instanceTasks.sort((a, b) =>
            new Date(a.createdAt) - new Date(b.createdAt)
        );

        if (instanceTasks.length === 0) {

            activityMessage.textContent =
                "No task activity is available for this workflow.";

            return;
        }

        activityMessage.textContent = "";

        instanceTasks.forEach(task => {

            const event = document.createElement("div");
            event.classList.add("activity-item");

            const title = document.createElement("h3");

            title.textContent =
                task.processStepName || `Task #${task.id}`;

            const description = document.createElement("p");

            description.textContent =
                `Task status: ${String(task.status || "UNKNOWN").replaceAll("_", " ")}`;

            const date = document.createElement("span");

            date.textContent =
                `Created: ${formatDate(task.createdAt)}` +
                (task.completedAt
                    ? ` | Completed: ${formatDate(task.completedAt)}`
                    : "");

            event.appendChild(title);
            event.appendChild(description);
            event.appendChild(date);

            activityTimeline.appendChild(event);
        });

    } catch (error) {

        activityMessage.textContent =
            "Unable to load task activity: " + error.message;
    }
}

// Back to Finance Workflows
document.getElementById("backButton").addEventListener("click", () => {
    window.location.href = "process-instances.html";
});

// Logout
document.getElementById("logoutButton").addEventListener("click", () => {

    sessionStorage.clear();
    window.location.href = "../login.html";
});

// Toast Notification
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

// Initial Load
loadInstanceDetails();
