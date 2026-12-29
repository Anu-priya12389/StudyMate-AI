const loginForm = document.getElementById("loginForm");
const forgotPasswordLink = document.getElementById("forgotPasswordLink");

// NORMAL LOGIN
loginForm.addEventListener("submit", async function(event) {

    event.preventDefault();

    const email = document.getElementById("email").value;
    const password = document.getElementById("password").value;

    const { data, error } = await supabaseClient.auth.signInWithPassword({
        email: email,
        password: password
    });

    if (error) {
        alert("Login Error: " + error.message);
        return;
    }

    console.log("Login successful:", data);

    alert("Login successful!");

    window.location.href = "dashboard.html";
});


// FORGOT PASSWORD
if (forgotPasswordLink) {

    forgotPasswordLink.addEventListener("click", async function(event) {

        event.preventDefault();

        const email = document.getElementById("email").value.trim();

        if (!email) {
            alert("Please enter your registered email address first.");
            document.getElementById("email").focus();
            return;
        }
        console.log("RESET REDIRECT URL:",window.location.origin + "/Frontend/reset-password.html");

        const { error } = await supabaseClient.auth.resetPasswordForEmail(email, {
            redirectTo: window.location.origin + "/Frontend/reset-password.html"
        });

        if (error) {
            alert("Password Reset Error: " + error.message);
            return;
        }

        alert("Password reset link sent! Please check your email.");
    });

}
// SHOW / HIDE PASSWORD

const passwordInput = document.getElementById("password");
const togglePassword = document.getElementById("togglePassword");

togglePassword.addEventListener("click", function() {

    if (passwordInput.type === "password") {

        passwordInput.type = "text";
        togglePassword.textContent = "🙈";

    } else {

        passwordInput.type = "password";
        togglePassword.textContent = "👁️";

    }

});