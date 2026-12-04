
const API_BASE_URL = "http://localhost:8080/api";

const token = sessionStorage.getItem("authToken");
const userRole = sessionStorage.getItem("userRole");

// Admin access check
if (!token || userRole !== "ADMIN") {
    sessionStorage.clear();
    window.location.href = "../login.html";
}

// Get Audit Log ID from URL
const params = new URLSearchParams(window.location.search);
const auditLogId = params.get("id");

// DOM elements
const auditDetails = document.getElementById("auditDetails");

// Logout
document.getElementById("logoutButton").addEventListener("click", () => {
    sessionStorage.clear();
    window.location.href = "../login.html";
});

// Back button
document.getElementById("backButton").addEventListener("click", () => {
    window.location.href = "audit-logs.html";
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

// Load Audit Log Details
async function loadAuditLogDetails() {

    try {
        const response = await fetch(
            `${API_BASE_URL}/audit-log/${auditLogId}`,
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
                `Unable to load audit log. Status: ${response.status}`
            );
        }

        const log = await response.json();

        document.getElementById("auditLogId").textContent =
            `#${log.id}`;

        document.getElementById("auditUserId").textContent =
            log.userId ?? "—";

        document.getElementById("auditUserRole").textContent =
            log.userRole || "—";

        document.getElementById("auditAction").textContent =
            log.action || "—";

        document.getElementById("auditEntityType").textContent =
            log.entityType || "—";

        document.getElementById("auditEntityId").textContent =
            log.entityId ?? "—";

        document.getElementById("auditCreatedAt").textContent =
            formatDate(log.createdAt);

        auditDetails.textContent =
            log.details || "No event description available.";

    } catch (error) {

        console.error("Audit log details error:", error);

        document.getElementById("auditLogId").textContent =
            "Unavailable";

        auditDetails.textContent = error.message;
        auditDetails.style.color = "#dc2626";
    }
}

// Initial Load
if (!auditLogId || !/^\d+$/.test(auditLogId) || Number(auditLogId) <= 0) {
    document.getElementById("auditLogId").textContent = "Invalid ID";
    auditDetails.textContent = "Invalid or missing Audit Log ID.";
    auditDetails.style.color = "#dc2626";
} else {
    loadAuditLogDetails();
}
