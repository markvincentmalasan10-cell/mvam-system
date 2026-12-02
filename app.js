require("dotenv").config();

const express = require("express");
const path = require("path");
const connectDB = require("./config/database");

const studentRoutes = require("./routes/studentRoutes");
const teacherRoutes = require("./routes/teacherRoutes");
const { authRoutes, requireAdmin, protectPage } = require("./routes/authRoutes");

const validatePhoto = require("./middleware/photoRules");
const errorHandler = require("./middleware/errorHandler");

const app = express();

app.use(express.json({ limit: "3mb" }));

app.use("/api", authRoutes);
app.get(["/", "/index.html", "/teachers.html"], protectPage);

app.use(express.static(path.join(__dirname, "public")));

app.use("/api/students", requireAdmin, validatePhoto, studentRoutes);
app.use("/api/teachers", requireAdmin, validatePhoto, teacherRoutes);

app.use((req, res) => res.status(404).json({ message: "API endpoint not found" }));

app.use(errorHandler);

async function startServer() {
    try {
        await connectDB();
        const port = process.env.PORT || 3000;
        app.listen(port, () => console.log(`Server running on port ${port}, http://localhost:${port}`));
    } catch (error) {
        console.error("Unable to start application:", error.message);
        process.exit(1);
    }
}

startServer();
