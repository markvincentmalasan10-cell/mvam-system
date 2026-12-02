const logoutButton = document.createElement("button");
logoutButton.type = "button";
logoutButton.className = "logout-button";
logoutButton.setAttribute("aria-label", "Log out");
logoutButton.innerHTML = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M10 4H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h5M14 7l5 5-5 5M8 12h11"/></svg><span>Logout</span>';
document.querySelector(".sidebar").append(logoutButton);

logoutButton.addEventListener("click", async () => {
    if (!window.confirm("Are you sure you want to log out?")) return;
    logoutButton.disabled = true;
    try {
        await fetch("/api/logout", { method: "POST" });
        window.location.href = "/login.html";
    } catch (error) {
        logoutButton.disabled = false;
        alert("Could not log out. Please try again.");
    }
});
