
const API_BASE_URL = "http://localhost:8080";

const token = sessionStorage.getItem("authToken");
const role = sessionStorage.getItem("userRole");

if (!token || role !== "ADMIN") {
    sessionStorage.clear();
    window.location.replace("../login.html");
}

let users = [];
let roles = [];
let editingUserId = null;

const userTableBody = document.getElementById("userTableBody");
const userModal = document.getElementById("userModal");
const userForm = document.getElementById("userForm");
const userMessage = document.getElementById("userMessage");
const userRole = document.getElementById("userRole");

const userName = document.getElementById("adminName");
const loggedInName = sessionStorage.getItem("userName");

if (userName) {
    userName.textContent = loggedInName || "Administrator";
}

const profileIcon = document.querySelector(".profile-icon");

if (profileIcon) {
    profileIcon.textContent = loggedInName
        ? loggedInName.charAt(0).toUpperCase()
        : "A";
}

// Common API request function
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

// Load users
async function loadUsers() {
    try {
        users = await apiRequest("/api/users");
        renderUsers(users);
    } catch (error) {
        showMessage("Unable to load users. " + error.message, true);
    }
}

// Load available roles
async function loadRoles() {
    try {
        roles = await apiRequest("/api/roles");

        userRole.innerHTML = '<option value="">Select Role</option>';

        roles.forEach(role => {
            const option = document.createElement("option");
            option.value = role.id;
            option.textContent = role.name;
            userRole.appendChild(option);
        });
    } catch (error) {
        showMessage("Unable to load roles. " + error.message, true);
    }
}

// Display users in table
function renderUsers(userList) {
    userTableBody.innerHTML = "";

    if (!userList.length) {
        userTableBody.innerHTML =
            '<tr><td colspan="5">No users found.</td></tr>';
        return;
    }

    userList.forEach(user => {
        const row = document.createElement("tr");

        const idCell = document.createElement("td");
        idCell.textContent = user.id;

        const nameCell = document.createElement("td");
        nameCell.textContent = user.name;

        const emailCell = document.createElement("td");
        emailCell.textContent = user.email;

        const roleCell = document.createElement("td");
        const roleBadge = document.createElement("span");
        roleBadge.className = "user-role";
        roleBadge.textContent = user.role?.name || "N/A";
        roleCell.appendChild(roleBadge);

        const actionCell = document.createElement("td");

        const editButton = document.createElement("button");
        editButton.textContent = "Edit";
        editButton.className = "action-btn edit-btn";
        editButton.addEventListener("click", () => openEditModal(user.id));

        const deleteButton = document.createElement("button");
        deleteButton.textContent = "Delete";
        deleteButton.className = "action-btn delete-btn";
        deleteButton.addEventListener("click", () => deleteUser(user.id));

        actionCell.append(editButton, deleteButton);
        row.append(idCell, nameCell, emailCell, roleCell, actionCell);

        userTableBody.appendChild(row);
    });
}

// Open modal for creating user
document.getElementById("addUserButton").addEventListener("click", () => {
    editingUserId = null;
    userForm.reset();

    document.getElementById("userEmail").disabled = false;
    document.getElementById("userPassword").required = true;
    document.getElementById("modalTitle").textContent = "Add New User";

    userMessage.textContent = "";
    userModal.style.display = "flex";
});

// Open modal for editing user
function openEditModal(id) {
    const user = users.find(item => item.id === id);

    if (!user) return;

    editingUserId = id;
    userForm.reset();

    document.getElementById("userName").value = user.name;
    document.getElementById("userEmail").value = user.email;
    document.getElementById("userEmail").disabled = true;

    // A new password is required by the current UserUpdateDTO.
    document.getElementById("userPassword").value = "";
    document.getElementById("userPassword").required = true;

    userRole.value = user.role?.id || "";

    document.getElementById("modalTitle").textContent = "Edit User";
    userMessage.textContent = "";
    userModal.style.display = "flex";
}

// Save user: create or update
userForm.addEventListener("submit", async event => {
    event.preventDefault();

    const name = document.getElementById("userName").value.trim();
    const email = document.getElementById("userEmail").value.trim();
    const password = document.getElementById("userPassword").value;
    const roleId = Number(userRole.value);

    if (!name || !roleId || !password || (!editingUserId && !email)) {
        showMessage("Please fill in all required fields.", true);
        return;
    }

    const payload = editingUserId
        ? { name, password, roleId }
        : { name, email, password, roleId };

    try {
        if (editingUserId) {
            await apiRequest(`/api/users/${editingUserId}`, "PUT", payload);
            showMessage("User updated successfully.");
        } else {
            await apiRequest("/api/users", "POST", payload);
            showMessage("User created successfully.");
        }

        closeModal();
        await loadUsers();

    } catch (error) {
        showMessage("Unable to save user. " + error.message, true);
    }
});

// Delete user
async function deleteUser(id) {
    const confirmed = confirm("Are you sure you want to delete this user?");

    if (!confirmed) return;

    try {
        await apiRequest(`/api/users/${id}`, "DELETE");
        showMessage("User deleted successfully.");
        await loadUsers();
    } catch (error) {
        showMessage("Unable to delete user. " + error.message, true);
    }
}

// Search users
document.getElementById("searchUser").addEventListener("input", event => {
    const searchValue = event.target.value.toLowerCase();

    const filteredUsers = users.filter(user =>
        user.name.toLowerCase().includes(searchValue) ||
        user.email.toLowerCase().includes(searchValue)
    );

    renderUsers(filteredUsers);
});

// Close modal
function closeModal() {
    userModal.style.display = "none";
    userForm.reset();
    document.getElementById("userEmail").disabled = false;
    editingUserId = null;
}

document.getElementById("cancelButton").addEventListener("click", closeModal);

// Show messages

let messageTimer;

function showMessage(message, isError = false) {
    clearTimeout(messageTimer);

    userMessage.textContent = message;
    userMessage.style.color = isError ? "#dc2626" : "#15803d";

    // Keep error messages visible until the next action.
    if (!isError) {
        messageTimer = setTimeout(() => {
            userMessage.textContent = "";
        }, 3000);
    }
}


// Logout
document.getElementById("logoutButton").addEventListener("click", () => {
    sessionStorage.clear();
    window.location.replace("../login.html");
});

// Initialize page
async function initializePage() {
    await loadRoles();
    await loadUsers();
}

initializePage();
