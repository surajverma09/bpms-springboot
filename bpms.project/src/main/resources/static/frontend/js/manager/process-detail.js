
const API_BASE_URL = "http://localhost:8080";

const token = sessionStorage.getItem("authToken");
const role = sessionStorage.getItem("userRole");

if (!token || role !== "MANAGER") {

    sessionStorage.clear();
    window.location.replace("../login.html");

} else {

    // Manager profile
    const managerName = sessionStorage.getItem("userName");

    document.getElementById("managerName").textContent =
        managerName || "Manager";

    const profileIcon = document.querySelector(".profile-icon");

    if (profileIcon) {
        profileIcon.textContent = managerName
            ? managerName.charAt(0).toUpperCase()
            : "M";
    }

    // Get process ID
    const params = new URLSearchParams(window.location.search);
    const processId = params.get("id");

    // API headers
    function getHeaders() {
        return {
            "Authorization": `Bearer ${token}`,
            "Content-Type": "application/json"
        };
    }

    // Common API request
    async function apiRequest(endpoint, options = {}) {

        const response = await fetch(
            `${API_BASE_URL}${endpoint}`,
            {
                ...options,
                headers: {
                    ...getHeaders(),
                    ...options.headers
                }
            }
        );

        if (response.status === 401) {
            sessionStorage.clear();
            window.location.replace("../login.html");
            throw new Error("Session expired. Please log in again.");
        }

        if (response.status === 403) {
            throw new Error("You are not authorized to perform this action.");
        }

        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(
                errorText || `Request failed: ${response.status}`
            );
        }

        if (response.status === 204) {
            return null;
        }

        const responseText = await response.text();

        return responseText ? JSON.parse(responseText) : null;
    }

    // Load process details
    async function loadProcessDetails() {

        try {

            const process = await apiRequest(
                `/api/process-definition/${processId}`
            );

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

            document.title =
                `BPMS | ${process.name || "Process Details"}`;

        } catch (error) {

            console.error("Process details error:", error);
            showError("Unable to load process details: " + error.message);
            throw error;
        }
    }

    // Display process details error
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

            const steps = await apiRequest(
                `/api/process-step/process-definition/${processId}`
            );

            if (!Array.isArray(steps)) {
                throw new Error("Invalid process steps response.");
            }

            stepsBody.innerHTML = "";

            if (steps.length === 0) {

                message.textContent =
                    "No steps configured for this process yet.";

                return;
            }

            message.textContent = "";

            steps.sort((a, b) => a.stepOrder - b.stepOrder);

            steps.forEach(step => {

                const row = document.createElement("tr");

                const orderCell = document.createElement("td");
                orderCell.textContent = step.stepOrder;

                const nameCell = document.createElement("td");
                nameCell.textContent = step.stepName;

                const roleCell = document.createElement("td");
                roleCell.textContent =
                    step.assignedRoleName || "N/A";

                row.append(orderCell, nameCell, roleCell);

                stepsBody.appendChild(row);
            });

        } catch (error) {

            console.error("Process steps error:", error);

            message.textContent =
                "Unable to load process steps: " + error.message;

            throw error;
        }
    }

    // Load available roles
    async function loadRoles() {

        const roleDropdown = document.getElementById("assignedRole");

        roleDropdown.innerHTML =
            '<option value="">Loading roles...</option>';

        try {

            const roles = await apiRequest("/api/roles");

            if (!Array.isArray(roles)) {
                throw new Error("Invalid roles response.");
            }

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

            roleDropdown.innerHTML =
                '<option value="">Unable to load roles</option>';

            showToast(error.message, "error");

            throw error;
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

            try {
                await loadRoles();
            } catch (error) {
                console.error(error);
            }
        });

    // Close modal
    function closeStepModal() {

        stepModal.style.display = "none";
        stepForm.reset();
    }

    document.getElementById("cancelStepButton")
        .addEventListener("click", closeStepModal);

    // Toast notification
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

    // Create process step
    stepForm.addEventListener("submit", async event => {

        event.preventDefault();

        const stepName =
            document.getElementById("stepName").value.trim();

        const roleId =
            document.getElementById("assignedRole").value;

        const stepOrder =
            Number(document.getElementById("stepOrder").value);

        if (!stepName || !roleId ||
            !Number.isInteger(stepOrder) || stepOrder <= 0) {

            showToast("Please enter valid process step details.", "error");
            return;
        }

        const saveButton =
            document.getElementById("saveProcessStepButton");

        saveButton.disabled = true;
        saveButton.textContent = "Saving...";

        try {

            await apiRequest(
                `/api/process-step/${processId}/${roleId}`,
                {
                    method: "POST",
                    body: JSON.stringify({
                        stepName: stepName,
                        stepOrder: stepOrder
                    })
                }
            );

            closeStepModal();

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
    document.getElementById("backButton")
        .addEventListener("click", () => {

            window.location.href = "processes.html";
        });

    // Logout
    document.getElementById("logoutButton")
        .addEventListener("click", () => {

            sessionStorage.clear();
            window.location.replace("../login.html");
        });

    // Initialize
    async function initializePage() {

        if (!processId || !/^\d+$/.test(processId)) {

            showError("Invalid process ID.");

            document.getElementById("addProcessStepButton").disabled = true;

            return;
        }

        try {

            await Promise.all([
                loadProcessDetails(),
                loadProcessSteps()
            ]);

        } catch (error) {

            console.error("Process page initialization failed:", error);
        }
    }

    initializePage();
}
