require("dotenv").config();
const path = require("path");
const express = require("express");
const securityMiddleware = require("./middleware/security");
const errorHandler = require("./middleware/errorHandler");
const apiRoutes = require("./routes/api");

const app = express();
const PORT = process.env.PORT || 3000;

app.disable("x-powered-by");
app.use(securityMiddleware);
app.use(express.json({ limit: "100kb" }));
app.use(express.static(path.join(__dirname, "public")));

app.get("/health", (req, res) => {
  res.json({
    status: "healthy",
    application: "CloudWise",
    timestamp: new Date().toISOString(),
  });
});

app.use("/api", apiRoutes);
app.use("/api", (req, res) => {
  res.status(404).json({ status: "not_found", message: "API endpoint not found." });
});

// Shareable scenario URLs serve the SPA dashboard
app.get("/scenario/:id", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

app.use(errorHandler);

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`CloudWise server running at http://localhost:${PORT}`);
  });
}

module.exports = app;
