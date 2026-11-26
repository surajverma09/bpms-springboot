
const API_BASE_URL = "http://localhost:8080/api";

const token = sessionStorage.getItem("authToken");
const userRole = sessionStorage.getItem("userRole");

// Admin access check
if (!token || userRole !== "ADMIN") {
    sessionStorage.clear();
    window.location.href = "../login.html";
}

// DOM elements
const auditTableBody = document.getElementById("auditTableBody");
const auditMessage = document.getElementById("auditMessage");
const searchAudit = document.getElementById("searchAudit");
const entityFilter = document.getElementById("entityFilter");
const roleFilter = document.getElementById("roleFilter");

let allAuditLogs = [];

// Display admin name
document.getElementById("adminName").textContent =
    sessionStorage.getItem("userName") || "Admin";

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

// Load audit logs
async function loadAuditLogs() {
    try {
        auditMessage.textContent = "Loading audit logs...";

        const selectedRole = roleFilter.value;

        const endpoint = selectedRole
            ? `${API_BASE_URL}/audit-log/role/${encodeURIComponent(selectedRole)}`
            : `${API_BASE_URL}/audit-log`;

        const response = await fetch(endpoint, {
            method: "GET",
            headers: {
                "Authorization": `Bearer ${token}`,
                "Content-Type": "application/json"
            }
        });

        if (!response.ok) {
            throw new Error(
                `Unable to load audit logs. Status: ${response.status}`
            );
        }

        allAuditLogs = await response.json();

        updateStatistics();
        filterAuditLogs();

        auditMessage.textContent = "";

    } catch (error) {
        console.error("Audit log loading error:", error);

        auditMessage.textContent = error.message;
        auditMessage.style.color = "#dc2626";
    }
}

// Update statistics
function updateStatistics() {
    const total = allAuditLogs.length;

    const userCount = allAuditLogs.filter(
        log => log.entityType === "USER"
    ).length;

    const taskCount = allAuditLogs.filter(
        log => log.entityType === "TASK"
    ).length;

    const processCount = allAuditLogs.filter(
        log => ["PROCESS_INSTANCE", "PROCESS_DEFINITION"]
            .includes(log.entityType)
    ).length;

    document.getElementById("totalEvents").textContent = total;
    document.getElementById("userActivities").textContent = userCount;
    document.getElementById("taskActivities").textContent = taskCount;
    document.getElementById("processActivities").textContent = processCount;
}

// Render audit logs
function renderAuditLogs(logs) {
    auditTableBody.innerHTML = "";

    if (!logs || logs.length === 0) {
        auditTableBody.innerHTML = `
            <tr>
                <td colspan="7" style="text-align:center; padding:25px;">
                    No audit logs found.
                </td>
            </tr>
        `;
        return;
    }

    logs.forEach(log => {
        const row = document.createElement("tr");

        row.innerHTML = `
            <td>#${escapeHTML(log.id)}</td>

            <td>${escapeHTML(log.userId)}</td>

            <td>
                <span class="audit-action">
                    ${escapeHTML(log.action)}
                </span>
            </td>

            <td>
                <span class="audit-entity">
                    ${escapeHTML(log.entityType)}
                </span>
            </td>

            <td>#${escapeHTML(log.entityId)}</td>

            <td>${escapeHTML(formatDate(log.createdAt))}</td>

            <td>
                <button
                    class="view-audit-button"
                    data-audit-id="${escapeHTML(log.id)}">
                    View
                </button>
            </td>
        `;

        auditTableBody.appendChild(row);
    });
}

// Search and entity filtering
function filterAuditLogs() {
    const searchValue = searchAudit.value.trim().toLowerCase();
    const selectedEntity = entityFilter.value;

    const filteredLogs = allAuditLogs.filter(log => {

        const matchesSearch =
            String(log.id ?? "").toLowerCase().includes(searchValue) ||
            String(log.userId ?? "").toLowerCase().includes(searchValue) ||
            String(log.action ?? "").toLowerCase().includes(searchValue) ||
            String(log.entityId ?? "").toLowerCase().includes(searchValue) ||
            String(log.details ?? "").toLowerCase().includes(searchValue);

        const matchesEntity =
            !selectedEntity || log.entityType === selectedEntity;

        return matchesSearch && matchesEntity;
    });

    renderAuditLogs(filteredLogs);
}

// Event listeners
searchAudit.addEventListener("input", filterAuditLogs);

entityFilter.addEventListener("change", filterAuditLogs);

roleFilter.addEventListener("change", loadAuditLogs);

// Navigate to Audit Log Details
auditTableBody.addEventListener("click", event => {

    const button = event.target.closest(".view-audit-button");

    if (!button) {
        return;
    }

    const auditId = button.dataset.auditId;

    window.location.href = `audit-log-detail.html?id=${auditId}`;
});
// Initial load
loadAuditLogs();
