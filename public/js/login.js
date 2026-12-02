const form = document.getElementById("loginForm");
const message = document.getElementById("loginMessage");
const submit = form.querySelector("button[type=submit]");

form.addEventListener("submit", async event => {
    event.preventDefault();
    submit.disabled = true;
    message.textContent = "";
    try {
        const response = await fetch("/api/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                username: document.getElementById("username").value.trim(),
                password: document.getElementById("password").value
            })
        });
        const result = await response.json();
        if (!response.ok) throw new Error(result.message);
        window.location.href = "/";
    } catch (error) {
        message.textContent = error.message || "Could not log in";
        submit.disabled = false;
    }
});
