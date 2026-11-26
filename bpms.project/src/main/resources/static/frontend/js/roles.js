
const API_BASE_URL = "http://localhost:8080";

const token = sessionStorage.getItem("authToken");
const currentRole = sessionStorage.getItem("userRole");

if (!token || currentRole !== "ADMIN") {
    sessionStorage.clear();
    window.location.replace("../login.html");
}

const roleTableBody = document.getElementById("roleTableBody");
const roleMessage = document.getElementById("roleMessage");

const adminName = sessionStorage.getItem("userName");
document.getElementById("adminName").textContent =
    adminName || "Administrator";

const profileIcon = document.querySelector(".profile-icon");

if (profileIcon) {
    profileIcon.textContent = adminName
        ? adminName.charAt(0).toUpperCase()
        : "A";
}

// Fetch data from backend
async function fetchData(endpoint) {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        method: "GET",
        headers: {
            "Authorization": `Bearer ${token}`,
            "Content-Type": "application/json"
        }
    });

    if (!response.ok) {
        throw new Error(`Request failed: ${response.status}`);
    }

    return await response.json();
}

// Display roles and assigned user counts
function renderRoles(roles, users) {
    roleTableBody.innerHTML = "";

    if (roles.length === 0) {
        roleTableBody.innerHTML =
            '<tr><td colspan="3">No roles found.</td></tr>';
        return;
    }

    roles.forEach(role => {
        const assignedUsers = users.filter(user =>
            Number(user.role?.id) === Number(role.id)
        );

        const row = document.createElement("tr");

        const idCell = document.createElement("td");
        idCell.textContent = role.id;

        const nameCell = document.createElement("td");
        const roleBadge = document.createElement("span");
        roleBadge.className = "role-name";
        roleBadge.textContent = role.name;
        nameCell.appendChild(roleBadge);

        const countCell = document.createElement("td");
        countCell.className = "user-count";
        countCell.textContent = assignedUsers.length;

        row.append(idCell, nameCell, countCell);
        roleTableBody.appendChild(row);
    });

    document.getElementById("totalRoles").textContent = roles.length;

    document.getElementById("totalAssignedUsers").textContent =
        users.length;
}

// Load page data
async function loadRoleManagement() {
    try {
        roleMessage.textContent = "Loading roles...";

        const [roles, users] = await Promise.all([
            fetchData("/api/roles"),
            fetchData("/api/users")
        ]);

        roles.sort((a, b ) => Number(a.id) - Number(b.id))
        renderRoles(roles, users);

        roleMessage.textContent = "";

    } catch (error) {
        console.error("Role Management Error:", error);
        roleMessage.textContent =
            "Unable to load roles. Please try again.";
        roleMessage.style.color = "#dc2626";
    }
}

// Logout
document.getElementById("logoutButton").addEventListener("click", () => {
    sessionStorage.clear();
    window.location.replace("../login.html");
});

// Initialize
loadRoleManagement();
