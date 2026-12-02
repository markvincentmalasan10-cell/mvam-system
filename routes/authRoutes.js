const express = require("express");
const { randomUUID } = require("crypto");

const router = express.Router();
const sessions = new Set();

if (!process.env.ADMIN_USERNAME || !process.env.ADMIN_PASSWORD) {
    throw new Error("Set ADMIN_USERNAME and ADMIN_PASSWORD in .env");
}

function isLoggedIn(req) {
    const cookie = (req.headers.cookie || "").split("; ").find(item => item.startsWith("nbm_admin="));
    const sessionId = cookie?.split("=")[1];
    return sessions.has(sessionId);
}

function requireAdmin(req, res, next) {
    if (!isLoggedIn(req)) return res.status(401).json({ message: "Please log in" });
    next();
}

function protectPage(req, res, next) {
    if (!isLoggedIn(req)) return res.redirect("/login.html");
    next();
}

router.post("/login", (req, res) => {
    if (req.body?.username !== process.env.ADMIN_USERNAME || req.body?.password !== process.env.ADMIN_PASSWORD) {
        return res.status(401).json({ message: "Invalid username or password" });
    }

    const sessionId = randomUUID();
    sessions.add(sessionId);
    res.cookie("nbm_admin", sessionId, { httpOnly: true, sameSite: "strict", secure: req.secure, maxAge: 8 * 60 * 60 * 1000 });
    res.json({ message: "Logged in" });
});

router.post("/logout", (req, res) => {
    const cookie = (req.headers.cookie || "").split("; ").find(item => item.startsWith("nbm_admin="));
    if (cookie) sessions.delete(cookie.split("=")[1]);
    res.clearCookie("nbm_admin", { httpOnly: true, sameSite: "strict" });
    res.json({ message: "Logged out" });
});

module.exports = { authRoutes: router, requireAdmin, protectPage };
