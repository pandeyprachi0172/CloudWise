require("dotenv").config();
const path = require("path");
const { execSync } = require("child_process");
const express = require("express");
const securityMiddleware = require("./middleware/security");
const errorHandler = require("./middleware/errorHandler");
const apiRoutes = require("./routes/api");

const app = express();
const PORT = process.env.PORT || 3000;

function getDeployCommit() {
  if (process.env.RENDER_GIT_COMMIT) return process.env.RENDER_GIT_COMMIT;
  if (process.env.GIT_COMMIT) return process.env.GIT_COMMIT;
  try {
    return execSync("git rev-parse --short HEAD", { stdio: ["ignore", "pipe", "ignore"] })
      .toString()
      .trim();
  } catch {
    return "unknown";
  }
}

const DEPLOY_COMMIT = getDeployCommit();

app.disable("x-powered-by");
app.use(securityMiddleware);
app.use(express.json({ limit: "100kb" }));
app.use(express.static(path.join(__dirname, "public")));

app.get("/health", (req, res) => {
  res.json({
    status: "healthy",
    application: "CloudWise",
    roll_no: "2500320100827",
    problem: "CloudWise",
    commit: DEPLOY_COMMIT,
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
