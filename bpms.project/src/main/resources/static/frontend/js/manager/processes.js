
const API_BASE_URL = "http://localhost:8080";

const token = sessionStorage.getItem("authToken");
const currentRole = sessionStorage.getItem("userRole");

if (!token || currentRole !== "MANAGER") {
    sessionStorage.clear();
    window.location.replace("../login.html");
} else {

    let processes = [];
    let messageTimer;

    const processTableBody = document.getElementById("processTableBody");
    const processMessage = document.getElementById("processMessage");
    const processModal = document.getElementById("processModal");
    const processForm = document.getElementById("processForm");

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

    // API request
    async function apiRequest(endpoint, method = "GET", body = null) {

        const options = {
            method,
            headers: {
                "Authorization": `Bearer ${token}`,
                "Content-Type": "application/json"
            }
        };

        if (body !== null) {
            options.body = JSON.stringify(body);
        }

        const response = await fetch(`${API_BASE_URL}${endpoint}`, options);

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
            throw new Error(errorText || `Request failed: ${response.status}`);
        }

        if (response.status === 204) {
            return null;
        }

        const responseText = await response.text();

        return responseText ? JSON.parse(responseText) : null;
    }

    // Display messages
    function showMessage(message, isError = false) {

        clearTimeout(messageTimer);

        processMessage.textContent = message;
        processMessage.style.color = isError ? "#dc2626" : "#15803d";

        if (!isError) {
            messageTimer = setTimeout(() => {
                processMessage.textContent = "";
            }, 3000);
        }
    }

    // Load processes
    async function loadProcesses() {

        try {

            const result = await apiRequest("/api/process-definition");

            processes = Array.isArray(result) ? result : [];

            renderProcesses(processes);

            document.getElementById("totalProcesses").textContent =
                processes.length;

        } catch (error) {

            console.error("Process loading error:", error);
            showMessage("Unable to load processes: " + error.message, true);
        }
    }

    // Render process table
    function renderProcesses(processList) {

        processTableBody.innerHTML = "";

        if (processList.length === 0) {

            processTableBody.innerHTML =
                '<tr><td colspan="6">No processes found.</td></tr>';

            return;
        }

        processList.forEach(process => {

            const row = document.createElement("tr");

            const idCell = document.createElement("td");
            idCell.textContent = process.id;

            const nameCell = document.createElement("td");
            nameCell.textContent = process.name;

            const descriptionCell = document.createElement("td");
            descriptionCell.className = "process-description";
            descriptionCell.textContent = process.description;

            const versionCell = document.createElement("td");

            const versionBadge = document.createElement("span");
            versionBadge.className = "process-version";
            versionBadge.textContent = `V${process.version}`;

            versionCell.appendChild(versionBadge);

            const createdByCell = document.createElement("td");
            createdByCell.textContent = process.createdByName || "N/A";

            const actionCell = document.createElement("td");

            const viewButton = document.createElement("button");
            viewButton.textContent = "View";
            viewButton.className = "view-process-btn";

            viewButton.addEventListener("click", () => {
                viewProcessDetails(process.id);
            });

            actionCell.appendChild(viewButton);

            row.append(
                idCell,
                nameCell,
                descriptionCell,
                versionCell,
                createdByCell,
                actionCell
            );

            processTableBody.appendChild(row);
        });
    }

    // Open create modal
    document.getElementById("addProcessButton")
        .addEventListener("click", () => {

            processForm.reset();
            processModal.style.display = "flex";
        });

    // Create process
    processForm.addEventListener("submit", async event => {

        event.preventDefault();

        const name = document.getElementById("processName").value.trim();

        const description =
            document.getElementById("processDescription").value.trim();

        if (!name || !description) {
            showMessage("Please fill in all required fields.", true);
            return;
        }

        if (name.length > 150 || description.length > 500) {
            showMessage("Please check the maximum character limits.", true);
            return;
        }

        const payload = {
            name,
            description
        };

        const saveButton = document.getElementById("saveProcessButton");

        try {

            saveButton.disabled = true;
            saveButton.textContent = "Creating...";

            await apiRequest(
                "/api/process-definition",
                "POST",
                payload
            );

            closeProcessModal();

            await loadProcesses();

            showMessage("Process created successfully.");

        } catch (error) {

            console.error("Process creation error:", error);

            showMessage(
                "Unable to create process: " + error.message,
                true
            );

        } finally {

            saveButton.disabled = false;
            saveButton.textContent = "Create Process";
        }
    });

    // View process details
    function viewProcessDetails(id) {

        window.location.href = `process-detail.html?id=${encodeURIComponent(id)}`;
    }

    // Search processes
    document.getElementById("searchProcess")
        .addEventListener("input", event => {

            const searchValue = event.target.value.toLowerCase();

            const filteredProcesses = processes.filter(process =>
                (process.name || "").toLowerCase().includes(searchValue) ||
                (process.description || "").toLowerCase().includes(searchValue)
            );

            renderProcesses(filteredProcesses);
        });

    // Close modal
    function closeProcessModal() {

        processModal.style.display = "none";
        processForm.reset();
    }

    document.getElementById("cancelProcessButton")
        .addEventListener("click", closeProcessModal);

    // Logout
    document.getElementById("logoutButton")
        .addEventListener("click", () => {

            sessionStorage.clear();
            window.location.replace("../login.html");
        });

    // Initialize
    loadProcesses();
}
