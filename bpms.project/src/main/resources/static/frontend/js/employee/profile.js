
const API_BASE_URL = "http://localhost:8080";

// Authentication
const token = sessionStorage.getItem("authToken");
const userRole = sessionStorage.getItem("userRole");

if (!token || userRole !== "EMPLOYEE") {
    sessionStorage.clear();
    window.location.href = "../login.html";
}

// DOM Elements
const profileAvatar = document.getElementById("profileAvatar");
const profileDisplayName = document.getElementById("profileDisplayName");
const profileDisplayEmail = document.getElementById("profileDisplayEmail");
const profileRole = document.getElementById("profileRole");

const profileForm = document.getElementById("profileForm");
const profileName = document.getElementById("profileName");
const profileEmail = document.getElementById("profileEmail");
const profileUserId = document.getElementById("profileUserId");
const profileRoleInput = document.getElementById("profileRoleInput");

const editProfileButton = document.getElementById("editProfileButton");
const profileFormActions = document.getElementById("profileFormActions");
const saveProfileButton = document.getElementById("saveProfileButton");
const cancelProfileButton = document.getElementById("cancelProfileButton");
const profileMessage = document.getElementById("profileMessage");

const passwordForm = document.getElementById("passwordForm");
const currentPassword = document.getElementById("currentPassword");
const newPassword = document.getElementById("newPassword");
const confirmPassword = document.getElementById("confirmPassword");

const changePasswordButton = document.getElementById("changePasswordButton");
const clearPasswordButton = document.getElementById("clearPasswordButton");
const passwordMessage = document.getElementById("passwordMessage");

const accountCreatedAt = document.getElementById("accountCreatedAt");
const accountUpdatedAt = document.getElementById("accountUpdatedAt");

let currentProfile = null;

// API Helper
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
                ? "Session expired. Please log in again."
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

        throw new Error(
            errorMessage || `Request failed: ${response.status}`
        );
    }

    if (response.status === 204) {
        return null;
    }

    return response.json();
}

// Format Date
function formatDate(value) {

    if (!value) return "—";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "—";

    return date.toLocaleString("en-IN");
}

// Load Profile
async function loadProfile() {

    try {

        const profile = await apiRequest("/api/users/my-profile");

        currentProfile = profile;

        displayProfile(profile);

    } catch (error) {

        showToast(error.message, "error");

        profileMessage.textContent = error.message;
        profileMessage.className = "form-message error";
    }
}

// Display Profile
function displayProfile(profile) {

    const name = profile.name || "";

    profileDisplayName.textContent = name || "Employee";
    profileDisplayEmail.textContent = profile.email || "—";

    profileAvatar.textContent =
        name.trim().charAt(0).toUpperCase() || "E";

    profileRole.textContent = profile.role?.name || "EMPLOYEE";

    profileName.value = name;
    profileEmail.value = profile.email || "";
    profileUserId.value = profile.id ?? "";
    profileRoleInput.value = profile.role?.name || "EMPLOYEE";

    accountCreatedAt.textContent = formatDate(profile.createdAt);
    accountUpdatedAt.textContent = formatDate(profile.updatedAt);
}

// Edit Profile
editProfileButton.addEventListener("click", () => {

    profileName.disabled = false;

    profileFormActions.hidden = false;
    editProfileButton.hidden = true;

    profileName.focus();

    profileMessage.textContent = "";
});

// Cancel Profile Editing
function cancelProfileEditing() {

    if (!currentProfile) return;

    profileName.value = currentProfile.name || "";
    profileName.disabled = true;

    profileFormActions.hidden = true;
    editProfileButton.hidden = false;

    profileMessage.textContent = "";
}

cancelProfileButton.addEventListener("click", cancelProfileEditing);

// Update Profile
profileForm.addEventListener("submit", async event => {

    event.preventDefault();

    const name = profileName.value.trim();

    if (!name) {
        showMessage(profileMessage, "Name cannot be empty.", "error");
        return;
    }

    try {

        saveProfileButton.disabled = true;
        saveProfileButton.textContent = "Saving...";

        const updatedProfile = await apiRequest(
            "/api/users/my-profile",
            {
                method: "PUT",
                body: JSON.stringify({
                    name: name
                })
            }
        );

        currentProfile = updatedProfile;

        displayProfile(updatedProfile);

        // Keep the updated name in the current session
        sessionStorage.setItem("userName", updatedProfile.name);

        profileName.disabled = true;
        profileFormActions.hidden = true;
        editProfileButton.hidden = false;

        showMessage(
            profileMessage,
            null,
            "success"
        );

        showToast("Profile updated successfully.", "success");

    } catch (error) {

        showToast(error.message, "error");
        showMessage(profileMessage, error.message, "error");

    } finally {

        saveProfileButton.disabled = false;
        saveProfileButton.textContent = "Save Changes";
    }
});

// Change Password
passwordForm.addEventListener("submit", async event => {

    event.preventDefault();

    const current = currentPassword.value;
    const newPass = newPassword.value;
    const confirmPass = confirmPassword.value;

    if (!current || !newPass || !confirmPass) {
        showMessage(
            passwordMessage,
            "Please fill in all password fields.",
            "error"
        );
        return;
    }

    if (newPass.length < 8) {
        showMessage(
            passwordMessage,
            "New password must contain at least 8 characters.",
            "error"
        );
        return;
    }


    if (newPass !== confirmPass) {
        showMessage(
            passwordMessage,
            "New password and confirmation do not match.",
            "error"
        );
        return;
    }

    if (current === newPass) {
        showMessage(
            passwordMessage,
            "New password must be different from current password.",
            "error"
        );
        return;
    }

    try {

        changePasswordButton.disabled = true;
        changePasswordButton.textContent = "Updating...";

        const updatedProfile = await apiRequest(
            "/api/users/my-profile",
            {
                method: "PUT",
                body: JSON.stringify({
                    name: currentProfile.name,
                    currentPassword: current,
                    newPassword: newPass
                })
            }
        );

        if (updatedProfile) {
            currentProfile = updatedProfile;
            displayProfile(updatedProfile);
        }

        passwordForm.reset();

        showMessage(
            passwordMessage,
            null,
            "success"
        );

        showToast("Password changed successfully.", "success");

    } catch (error) {

        showToast(error.message, "error");

        showMessage(passwordMessage, error.message, "error");

    } finally {

        changePasswordButton.disabled = false;
        changePasswordButton.textContent = "Change Password";
    }
});

// Clear Password Fields
clearPasswordButton.addEventListener("click", () => {

    passwordForm.reset();
    passwordMessage.textContent = "";
});

// Display Form Messages
function showMessage(element, message, type) {

    element.textContent = message;
    element.className = `form-message ${type}`;
}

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

// Logout
document.getElementById("logoutButton").addEventListener("click", () => {

    sessionStorage.clear();
    window.location.href = "../login.html";
});

// Initial Load
loadProfile();
