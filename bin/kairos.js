#!/usr/bin/env node
const { Command } = require("commander");
const { connectStdio, connectHttp, connectSSE } = require("../src/mcpClient.js");
const { runTests } = require("../src/runner.js");
const { printReport } = require("../src/report.js");
const { loadConfig } = require("../src/config.js");
const { uploadReport } = require("../src/upload.js");

const program = new Command();

program
  .name("kairos")
  .description("CI testing, robustness checks, and monitoring for MCP servers — catch broken tool schemas and failing tool calls before they ship.")
  .version("0.2.0");

program
  .command("test")
  .description("Connect to an MCP server, validate its tool schemas, and run live + robustness tool calls against every tool")
  .option("-c, --command <command>", 'command to launch a local MCP server over stdio, e.g. "node"')
  .option("-a, --args <args...>", "arguments to the command, e.g. server.js")
  .option("-u, --url <url>", "URL of a remote MCP server (streamable HTTP by default)")
  .option("--transport <type>", "force transport type when using --url: http | sse", "http")
  .option("--json", "print machine-readable JSON instead of a console report")
  .option("--project <name>", "project name to tag this run with (used with --upload)")
  .option("--upload", "push this run's results to a Kairos dashboard")
  .option("--dashboard-url <url>", "dashboard URL to upload to", "http://localhost:4000")
  .option("--api-key <key>", "API key for the dashboard, if it requires one")
  .action(async (opts) => {
    const config = loadConfig();
    const merged = { ...config, ...cleanUndefined(opts) };

    let client;
    try {
      if (merged.url) {
        client = merged.transport === "sse" ? await connectSSE(merged.url) : await connectHttp(merged.url);
      } else if (merged.command) {
        client = await connectStdio(merged.command, merged.args || []);
      } else {
        console.error("Kairos needs either --command (stdio) or --url (remote server). See kairos test --help.");
        process.exitCode = 2;
        return;
      }

      const report = await runTests(client);
      printReport(report, merged.json);

      if (merged.upload) {
        const project = merged.project || "default";
        await uploadReport(merged.dashboardUrl, merged.apiKey, project, report);
        if (!merged.json) console.log(`Uploaded results to ${merged.dashboardUrl} (project: ${project})`);
      }

      const anyFailed = report.results.some((r) => !r.passed);
      process.exitCode = anyFailed ? 1 : 0;
    } catch (err) {
      console.error("Kairos failed to run:", err instanceof Error ? err.message : err);
      process.exitCode = 2;
    } finally {
      if (client && typeof client.close === "function") {
        await client.close().catch(() => {});
      }
    }
  });

program
  .command("serve")
  .description("Start the self-hosted Kairos dashboard (stores run history in a local file)")
  .option("-p, --port <port>", "port to listen on", "4000")
  .option("--data-file <path>", "where to store run history", "./kairos-dashboard-data.json")
  .option("--api-key <key>", "require this API key for incoming uploads")
  .action((opts) => {
    const { createServer } = require("../dashboard/server.js");
    const app = createServer({ dataFile: opts.dataFile, apiKey: opts.apiKey });
    app.listen(opts.port, () => {
      console.log(`Kairos dashboard running at http://localhost:${opts.port}`);
      console.log(`Storing history in ${opts.dataFile}`);
      if (opts.apiKey) console.log("Uploads require the configured API key.");
    });
  });

function cleanUndefined(obj) {
  const out = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) out[k] = v;
  }
  return out;
}

program.parse();
