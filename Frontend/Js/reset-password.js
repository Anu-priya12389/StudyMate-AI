
const resetPasswordForm = document.getElementById("resetPasswordForm");

resetPasswordForm.addEventListener("submit", async function(event) {

    event.preventDefault();

    const newPassword = document.getElementById("newPassword").value;
    const confirmPassword = document.getElementById("confirmPassword").value;

    // Check whether passwords match
    if (newPassword !== confirmPassword) {
        alert("Passwords do not match!");
        return;
    }

    // Check password length
    if (newPassword.length < 6) {
        alert("Password must contain at least 6 characters.");
        return;
    }

    // Update password in Supabase
    const { data, error } = await supabaseClient.auth.updateUser({
        password: newPassword
    });

    if (error) {
        alert("Password Reset Error: " + error.message);
        return;
    }

    console.log("Password updated successfully:", data);

    alert("Password updated successfully! Please login with your new password.");

    window.location.href = "login.html";

});
