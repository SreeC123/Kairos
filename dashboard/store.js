const fs = require("fs");

/**
 * Minimal flat-file store for run history. Good enough for a self-hosted
 * single-user dashboard; swap for a real database if you outgrow it.
 */
class Store {
  constructor(filePath) {
    this.filePath = filePath;
    if (!fs.existsSync(this.filePath)) {
      fs.writeFileSync(this.filePath, JSON.stringify({ runs: [] }, null, 2));
    }
  }

  _read() {
    return JSON.parse(fs.readFileSync(this.filePath, "utf-8"));
  }

  _write(data) {
    fs.writeFileSync(this.filePath, JSON.stringify(data, null, 2));
  }

  addRun(run) {
    const data = this._read();
    data.runs.push(run);
    this._write(data);
    return run;
  }

  listRuns(project) {
    const data = this._read();
    return data.runs
      .filter((r) => !project || r.project === project)
      .sort((a, b) => b.timestamp - a.timestamp);
  }

  listProjects() {
    const data = this._read();
    const byProject = {};
    for (const run of data.runs) {
      const existing = byProject[run.project];
      if (!existing || run.timestamp > existing.timestamp) {
        byProject[run.project] = { project: run.project, lastRun: run.timestamp, ...summarize(run) };
      }
    }
    return Object.values(byProject).sort((a, b) => b.lastRun - a.lastRun);
  }
}

function summarize(run) {
  const passed = (run.results || []).filter((r) => r.passed).length;
  const total = (run.results || []).length;
  return { passed, total, failed: total - passed };
}

module.exports = { Store };
