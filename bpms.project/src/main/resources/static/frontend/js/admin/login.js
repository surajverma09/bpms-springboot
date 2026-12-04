
const API_BASE_URL = "http://localhost:8080";

const loginForm = document.getElementById("loginForm");
const emailInput = document.getElementById("email");
const passwordInput = document.getElementById("password");
const loginButton = document.getElementById("loginButton");
const errorMessage = document.getElementById("errorMessage");
const togglePassword = document.getElementById("togglePassword");

// Show / Hide password
togglePassword.addEventListener("click", () => {

    const isPassword = passwordInput.type === "password";

    passwordInput.type = isPassword ? "text" : "password";

    togglePassword.textContent = isPassword ? "Hide" : "Show";

    togglePassword.setAttribute(
        "aria-label",
        isPassword ? "Hide password" : "Show password"
    );
});

// Role-based redirection
function redirectUser(role) {

    const dashboards = {
        ADMIN: "admin/dashboard.html",
        MANAGER: "manager/dashboard.html",
        HR: "hr/dashboard.html",
        FINANCE: "finance/dashboard.html",
        EMPLOYEE: "employee/dashboard.html"
    };

    const dashboard = dashboards[role];

    if (!dashboard) {
        throw new Error("Your account has an unsupported role.");
    }

    window.location.href = dashboard;
}

// Login API
loginForm.addEventListener("submit", async (event) => {

    event.preventDefault();

    errorMessage.textContent = "";

    const email = emailInput.value.trim();
    const password = passwordInput.value;

    // Validate login fields

    if (!email && !password) {
        errorMessage.textContent =
            "Please enter your email and password.";
        return;
    }

    if (!email) {
        errorMessage.textContent =
            "Please enter your email address.";
        return;
    }

    if (!password) {
        errorMessage.textContent =
            "Please enter your password.";
        return;
    }

    loginButton.disabled = true;
    loginButton.textContent = "Signing in...";

    try {

        const response = await fetch(
            `${API_BASE_URL}/api/auth/login`,
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    email: email,
                    password: password
                })
            }
        );

        const data = await response.json();

        if (!response.ok) {

            if (response.status === 401) {
                throw new Error("Invalid email or password. Please try again.");
            }

            if (response.status === 403) {
                throw new Error("You are not authorized to access this account.");
            }

            throw new Error("Unable to sign in. Please try again later.");
        }

        // Extract backend response
        const token = data.accessToken;
        const role = data.role?.toUpperCase();

        // Validate response
        if (!token || !role || !data.email || !data.name) {
            throw new Error(
                "Invalid authentication response from server."
            );
        }

        // Store user information
        sessionStorage.setItem("authToken", token);
        sessionStorage.setItem("userRole", role);
        sessionStorage.setItem("userEmail", data.email);
        sessionStorage.setItem("userName", data.name);

        // Redirect according to role
        redirectUser(role);

    } catch (error) {

        errorMessage.textContent =
            error.message || "Something went wrong.";

    } finally {

        loginButton.disabled = false;
        loginButton.textContent = "Sign in";

    }

});
