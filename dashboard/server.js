const express = require("express");
const path = require("path");
const { Store } = require("./store.js");

function createServer({ dataFile, apiKey }) {
  const app = express();
  const store = new Store(dataFile);

  app.use(express.json({ limit: "2mb" }));
  app.use(express.static(path.join(__dirname, "public")));

  app.post("/api/runs", (req, res) => {
    if (apiKey) {
      const provided = req.header("x-api-key") || req.body.apiKey;
      if (provided !== apiKey) {
        return res.status(401).json({ error: "invalid or missing API key" });
      }
    }
    const { project, toolCount, results, robustness, schemaIssues } = req.body || {};
    if (!project) return res.status(400).json({ error: "project is required" });

    const run = {
      project,
      toolCount: toolCount || 0,
      results: results || [],
      robustness: robustness || [],
      schemaIssues: schemaIssues || {},
      timestamp: Date.now(),
    };
    store.addRun(run);
    res.json({ ok: true });
  });

  app.get("/api/runs", (req, res) => {
    res.json(store.listRuns(req.query.project));
  });

  app.get("/api/projects", (req, res) => {
    res.json(store.listProjects());
  });

  return app;
}

module.exports = { createServer };
