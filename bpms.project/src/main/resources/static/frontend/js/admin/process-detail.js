
const API_BASE_URL = "http://localhost:8080";

const token = sessionStorage.getItem("authToken");
const role = sessionStorage.getItem("userRole");

if (!token || role !== "ADMIN") {
    sessionStorage.clear();
    window.location.replace("../login.html");
}

// Admin profile
const adminName = sessionStorage.getItem("userName");

document.getElementById("adminName").textContent =
    adminName || "Administrator";

const profileIcon = document.querySelector(".profile-icon");

if (profileIcon) {
    profileIcon.textContent = adminName
        ? adminName.charAt(0).toUpperCase()
        : "A";
}

// Get process ID from URL
const params = new URLSearchParams(window.location.search);
const processId = params.get("id");

// Common API headers
function getHeaders() {
    return {
        "Authorization": `Bearer ${token}`,
        "Content-Type": "application/json"
    };
}

// Fetch process details
async function loadProcessDetails() {

    if (!processId || !/^\d+$/.test(processId)) {
        showError("Invalid process ID.");
        return;
    }

    try {
        const response = await fetch(
            `${API_BASE_URL}/api/process-definition/${processId}`,
            {
                method: "GET",
                headers: getHeaders()
            }
        );

        if (!response.ok) {
            throw new Error(`Request failed: ${response.status}`);
        }

        const process = await response.json();

        document.getElementById("processName").textContent =
            process.name || "N/A";

        document.getElementById("processId").textContent =
            process.id ?? "N/A";

        document.getElementById("processVersion").textContent =
            process.version ?? "N/A";

        document.getElementById("createdBy").textContent =
            process.createdByName || "N/A";

        document.getElementById("processDescription").textContent =
            process.description || "N/A";

        document.title = `BPMS | ${process.name || "Process Details"}`;

    } catch (error) {
        console.error("Process details error:", error);
        showError("Unable to load process details. " + error.message);
    }
}

// Display errors
function showError(message) {
    document.getElementById("detailsMessage").textContent = message;
    document.getElementById("processName").textContent =
        "Process Details Unavailable";
}

// Load process steps
async function loadProcessSteps() {

    const stepsBody = document.getElementById("processStepsBody");
    const message = document.getElementById("processStepsMessage");

    stepsBody.innerHTML = "";
    message.textContent = "Loading process steps...";

    try {
        const response = await fetch(
            `${API_BASE_URL}/api/process-step/process-definition/${processId}`,
            {
                method: "GET",
                headers: getHeaders()
            }
        );

        if (!response.ok) {
            throw new Error(`Request failed: ${response.status}`);
        }

        const steps = await response.json();

        stepsBody.innerHTML = "";

        if (!steps.length) {
            message.textContent = "No steps configured for this process yet.";
            return;
        }

        message.textContent = "";

        steps.forEach(step => {

            const row = document.createElement("tr");

            const orderCell = document.createElement("td");
            orderCell.textContent = step.stepOrder;

            const nameCell = document.createElement("td");
            nameCell.textContent = step.stepName;

            const roleCell = document.createElement("td");
            roleCell.textContent = step.assignedRoleName || "N/A";

            row.append(orderCell, nameCell, roleCell);
            stepsBody.appendChild(row);
        });

    } catch (error) {
        console.error("Process steps error:", error);
        message.textContent = "Unable to load process steps.";
    }
}

// Load available roles
async function loadRoles() {

    const roleDropdown = document.getElementById("assignedRole");

    try {
        const response = await fetch(
            `${API_BASE_URL}/api/roles`,
            {
                method: "GET",
                headers: getHeaders()
            }
        );

        if (!response.ok) {
            throw new Error(`Request failed: ${response.status}`);
        }

        const roles = await response.json();

        roleDropdown.innerHTML =
            '<option value="">Select Role</option>';

        roles.forEach(role => {

            const option = document.createElement("option");

            option.value = role.id;
            option.textContent = role.name;

            roleDropdown.appendChild(option);
        });

    } catch (error) {
        console.error("Roles loading error:", error);
        alert("Unable to load available roles.");
    }
}

// Modal elements
const stepModal = document.getElementById("stepModal");
const stepForm = document.getElementById("stepForm");

// Open modal
document.getElementById("addProcessStepButton")
    .addEventListener("click", async () => {

        stepForm.reset();
        stepModal.style.display = "flex";

        await loadRoles();
    });

// Close modal
document.getElementById("cancelStepButton")
    .addEventListener("click", () => {

        stepModal.style.display = "none";
        stepForm.reset();
    });


function showToast(message, type = "success") {

    const toast = document.getElementById("toastNotification");
    const toastMessage = document.getElementById("toastMessage");

    toastMessage.textContent = message;

    toast.classList.remove("success", "error");
    toast.classList.add(type);
    toast.classList.add("show");

    setTimeout(() => {
        toast.classList.remove("show");
    }, 3000);
}

// Create process step
stepForm.addEventListener("submit", async (event) => {

    event.preventDefault();

    const stepName = document.getElementById("stepName").value.trim();
    const roleId = document.getElementById("assignedRole").value;
    const stepOrder = Number(document.getElementById("stepOrder").value);

    if (!stepName || !roleId || !Number.isInteger(stepOrder) || stepOrder <= 0) {
        alert("Please enter valid process step details.");
        return;
    }

    const saveButton = document.getElementById("saveProcessStepButton");

    saveButton.disabled = true;
    saveButton.textContent = "Saving...";

    try {
        const response = await fetch(
            `${API_BASE_URL}/api/process-step/${processId}/${roleId}`,
            {
                method: "POST",
                headers: getHeaders(),
                body: JSON.stringify({
                    stepName: stepName,
                    stepOrder: stepOrder
                })
            }
        );

        const responseText = await response.text();

        if (!response.ok) {
            throw new Error(
                responseText || "Unable to create process step."
            );
        }

        stepModal.style.display = "none";
        stepForm.reset();

        await loadProcessSteps();

        showToast("Process step created successfully!");

    } catch (error) {
        console.error("Create process step error:", error);
        showToast(error.message, "error");

    } finally {
        saveButton.disabled = false;
        saveButton.textContent = "Add Step";
    }
});

// Back to Process Management
document.getElementById("backButton").addEventListener("click", () => {
    window.location.href = "processes.html";
});

// Logout
document.getElementById("logoutButton").addEventListener("click", () => {
    sessionStorage.clear();
    window.location.replace("../login.html");
});

// Initialize page
async function initializePage() {

    if (!processId || !/^\d+$/.test(processId)) {
        showError("Invalid process ID.");
        return;
    }

    await Promise.all([
        loadProcessDetails(),
        loadProcessSteps()
    ]);
}

initializePage();
