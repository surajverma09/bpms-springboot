
const API_BASE_URL = "http://localhost:8080";

const token = sessionStorage.getItem("authToken");
const userRole = sessionStorage.getItem("userRole");
const userName = sessionStorage.getItem("userName");

// Employee access check
if (!token || userRole !== "EMPLOYEE") {
    sessionStorage.clear();
    window.location.href = "../login.html";
}

// Employee Profile
const employeeNameElement = document.getElementById("employeeName");

if (employeeNameElement) {
    employeeNameElement.textContent = userName || "Employee";
}

const profileIcon = document.querySelector(".profile-icon");

if (profileIcon) {
    profileIcon.textContent =
        (userName || "Employee").charAt(0).toUpperCase();
}

// DOM Elements
const instanceTableBody = document.getElementById("instanceTableBody");
const searchInstance = document.getElementById("searchInstance");
const statusFilter = document.getElementById("statusFilter");

const startProcessModal = document.getElementById("startProcessModal");
const startProcessButton = document.getElementById("startProcessButton");
const cancelProcessButton = document.getElementById("cancelProcessButton");

const startProcessForm = document.getElementById("startProcessForm");
const processDefinition = document.getElementById("processDefinition");
const requestData = document.getElementById("requestData");

const instanceMessage = document.getElementById("instanceMessage");
const formMessage = document.getElementById("formMessage");
const submitProcessButton = document.getElementById("submitProcessButton");

let allInstances = [];

// API Request Helper
async function apiRequest(endpoint, options = {}) {

    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        ...options,
        headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${token}`,
            ...options.headers
        }
    });

    if (response.status === 401 || response.status === 403) {
        throw new Error(
            response.status === 401
                ? "Your session has expired. Please log in again."
                : "You are not authorized to perform this action."
        );
    }

    if (!response.ok) {
        const errorText = await response.text();

        let errorMessage = errorText;

        try {
            const errorData = JSON.parse(errorText);
            errorMessage = errorData.message || errorData.error || errorText;
        } catch (error) {
            // Keep original response text
        }

        throw new Error(errorMessage || "Something went wrong.");
    }

    if (response.status === 204) {
        return null;
    }

    return response.json();
}

// Load Employee Process Instances
async function loadInstances() {

    try {

        instanceMessage.textContent = "Loading process instances...";

        const instances = await apiRequest(
            "/api/process-instance"
        );

        allInstances = Array.isArray(instances) ? instances : [];

        renderInstances(allInstances);
        updateStatistics(allInstances);

        instanceMessage.textContent = "";

    } catch (error) {

        console.error("Employee workflow loading error:", error);

        instanceMessage.textContent = error.message;
    }
}

// Render Process Instances
function renderInstances(instances) {

    instanceTableBody.innerHTML = "";

    if (instances.length === 0) {

        const row = document.createElement("tr");
        const cell = document.createElement("td");

        cell.colSpan = 6;
        cell.textContent = "No process instances found.";
        cell.style.textAlign = "center";

        row.appendChild(cell);
        instanceTableBody.appendChild(row);

        return;
    }

    instances.forEach(instance => {

        const row = document.createElement("tr");

        const values = [
            instance.id,
            instance.processDefinitionName,
            instance.startedByUserName,
            formatDate(instance.createdAt)
        ];

        values.forEach(value => {

            const cell = document.createElement("td");
            cell.textContent = value ?? "—";

            row.appendChild(cell);
        });

        // Status
        const statusCell = document.createElement("td");
        const statusBadge = document.createElement("span");

        const status = String(instance.status || "UNKNOWN").toUpperCase();

        statusBadge.textContent = status.replaceAll("_", " ");
        statusBadge.className =
            `status-badge ${getStatusClass(status)}`;

        statusCell.appendChild(statusBadge);
        row.appendChild(statusCell);

        // View Details
        const actionCell = document.createElement("td");
        const viewButton = document.createElement("button");

        viewButton.textContent = "View";
        viewButton.classList.add("view-instance-button");

        viewButton.addEventListener("click", () => {
            window.location.href =
                `process-instance-detail.html?id=${encodeURIComponent(instance.id)}`;
        });

        actionCell.appendChild(viewButton);
        row.appendChild(actionCell);

        instanceTableBody.appendChild(row);
    });
}

// Status CSS Classes
function getStatusClass(status) {

    const statusClasses = {
        PENDING: "status-pending",
        IN_PROGRESS: "status-in-progress",
        RUNNING: "status-in-progress",
        COMPLETED: "status-completed",
        REJECTED: "status-rejected"
    };

    return statusClasses[status] || "";
}

// Format Date
function formatDate(dateValue) {

    if (!dateValue) {
        return "—";
    }

    const date = new Date(dateValue);

    if (Number.isNaN(date.getTime())) {
        return "—";
    }

    return date.toLocaleString("en-IN");
}

// Update Statistics
function updateStatistics(instances) {

    document.getElementById("totalInstances").textContent =
        instances.length;

    document.getElementById("inProgressInstances").textContent =
        instances.filter(instance =>
            ["IN_PROGRESS", "RUNNING"].includes(
                instance.status?.toUpperCase()
            )
        ).length;

    document.getElementById("completedInstances").textContent =
        instances.filter(instance =>
            instance.status?.toUpperCase() === "COMPLETED"
        ).length;

    document.getElementById("pendingInstances").textContent =
        instances.filter(instance =>
            instance.status?.toUpperCase() === "PENDING"
        ).length;
}

// Search and Status Filtering
function applyFilters() {

    const searchValue = searchInstance.value.trim().toLowerCase();
    const selectedStatus = statusFilter.value.toUpperCase();

    const filteredInstances = allInstances.filter(instance => {

        const matchesSearch =
            String(instance.id).includes(searchValue) ||
            (instance.processDefinitionName || "")
                .toLowerCase()
                .includes(searchValue);

        const matchesStatus =
            !selectedStatus ||
            instance.status?.toUpperCase() === selectedStatus;

        return matchesSearch && matchesStatus;
    });

    renderInstances(filteredInstances);
}

searchInstance.addEventListener("input", applyFilters);
statusFilter.addEventListener("change", applyFilters);

// Load Process Definitions
async function loadProcessDefinitions() {

    try {

        formMessage.textContent = "Loading available processes...";

        const definitions = await apiRequest(
            "/api/process-definition"
        );

        processDefinition.innerHTML =
            '<option value="">Select a process</option>';

        if (!Array.isArray(definitions) || definitions.length === 0) {

            formMessage.textContent =
                "No process definitions are available.";

            return;
        }

        definitions.forEach(definition => {

            const option = document.createElement("option");

            option.value = definition.id;

            option.textContent =
                `${definition.name} (Version ${definition.version})`;

            processDefinition.appendChild(option);
        });

        formMessage.textContent = "";

    } catch (error) {

        console.error("Process definition loading error:", error);

        formMessage.textContent =
            error.message === "You are not authorized to perform this action."
                ? "Your Employee role currently does not have permission to view available process definitions. Please contact the administrator."
                : error.message;
    }
}

// Open Start Process Modal
startProcessButton.addEventListener("click", async () => {

    startProcessForm.reset();
    formMessage.textContent = "";

    startProcessModal.style.display = "flex";

    await loadProcessDefinitions();
});

// Close Modal
function closeProcessModal() {

    startProcessModal.style.display = "none";

    startProcessForm.reset();
    formMessage.textContent = "";
}

cancelProcessButton.addEventListener("click", closeProcessModal);

// Close modal when clicking outside
startProcessModal.addEventListener("click", event => {

    if (event.target === startProcessModal) {
        closeProcessModal();
    }
});

// Start New Process
startProcessForm.addEventListener("submit", async event => {

    event.preventDefault();

    formMessage.textContent = "";

    const definitionId = processDefinition.value;

    if (!definitionId) {

        formMessage.textContent =
            "Please select a process definition.";

        return;
    }

    let parsedRequestData = {};
    const rawData = requestData.value.trim();

    // Validate optional JSON
    if (rawData) {

        try {

            parsedRequestData = JSON.parse(rawData);

            if (
                parsedRequestData === null ||
                Array.isArray(parsedRequestData) ||
                typeof parsedRequestData !== "object"
            ) {

                throw new Error(
                    "Request Data must be a JSON object."
                );
            }

        } catch (error) {

            formMessage.textContent =
                "Invalid JSON. Please enter a valid JSON object.";

            return;
        }
    }

    try {

        submitProcessButton.disabled = true;
        submitProcessButton.textContent = "Starting...";

        // Create Process Instance
        await apiRequest(
            `/api/process-instance/${encodeURIComponent(definitionId)}`,
            {
                method: "POST",
                body: JSON.stringify({
                    requestData: parsedRequestData
                })
            }
        );

        closeProcessModal();

        instanceMessage.textContent =
            "Process instance created successfully.";

        await loadInstances();

        setTimeout(() => {
            instanceMessage.textContent = "";
        }, 3000);

    } catch (error) {

        formMessage.textContent = error.message;

    } finally {

        submitProcessButton.disabled = false;
        submitProcessButton.textContent = "Start Process";
    }
});

// Logout
document.getElementById("logoutButton").addEventListener("click", () => {

    sessionStorage.clear();
    window.location.href = "../login.html";
});

// Initial Page Load
loadInstances();
