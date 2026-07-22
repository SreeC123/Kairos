const fs = require("fs");
const path = require("path");

/**
 * Looks for kairos.config.json in the current directory and returns its
 * contents, or {} if none exists. CLI flags always take priority over
 * whatever is in this file.
 */
function loadConfig(cwd = process.cwd()) {
  const configPath = path.join(cwd, "kairos.config.json");
  if (!fs.existsSync(configPath)) return {};
  try {
    return JSON.parse(fs.readFileSync(configPath, "utf-8"));
  } catch (err) {
    console.error(`Warning: could not parse kairos.config.json (${err.message}) — ignoring it`);
    return {};
  }
}

module.exports = { loadConfig };
