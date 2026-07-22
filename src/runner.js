const { checkSchema } = require("./schemaCheck.js");
const { generateHappyPathInput, generateInvalidInput } = require("./generateInput.js");

const ROBUSTNESS_TIMEOUT_MS = 5000;

function withTimeout(promise, ms) {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(`TIMEOUT_${ms}MS`)), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

/**
 * Lists every tool the server exposes, checks each schema, makes a real
 * happy-path tool call, and — where the schema has required fields — a
 * second call with a deliberately wrong-typed value, to see whether the
 * server handles bad input gracefully or hangs/crashes on it.
 */
async function runTests(client) {
  const { tools } = await client.listTools();
  const results = [];
  const robustness = [];
  const schemaIssues = {};

  for (const tool of tools) {
    schemaIssues[tool.name] = checkSchema(tool.inputSchema);
    const input = generateHappyPathInput(tool.inputSchema);
    const start = Date.now();

    try {
      const result = await client.callTool({ name: tool.name, arguments: input });
      const latencyMs = Date.now() - start;
      const isError = result && result.isError === true;
      results.push({
        tool: tool.name,
        passed: !isError,
        latencyMs,
        input,
        error: isError ? summarizeContent(result.content) : undefined,
      });
    } catch (err) {
      const latencyMs = Date.now() - start;
      results.push({
        tool: tool.name,
        passed: false,
        latencyMs,
        input,
        error: err && err.message ? err.message : String(err),
      });
    }

    const invalidInput = generateInvalidInput(tool.inputSchema, input);
    if (invalidInput) {
      const rStart = Date.now();
      try {
        const result = await withTimeout(
          client.callTool({ name: tool.name, arguments: invalidInput }),
          ROBUSTNESS_TIMEOUT_MS
        );
        const latencyMs = Date.now() - rStart;
        const isError = result && result.isError === true;
        robustness.push({
          tool: tool.name,
          status: isError ? "handled" : "warning",
          latencyMs,
          input: invalidInput,
          message: isError
            ? "Server correctly rejected the invalid input"
            : "Server accepted a type-invalid input without complaint — may be missing input validation",
        });
      } catch (err) {
        const latencyMs = Date.now() - rStart;
        const timedOut = err && err.message === `TIMEOUT_${ROBUSTNESS_TIMEOUT_MS}MS`;
        robustness.push({
          tool: tool.name,
          status: timedOut ? "error" : "handled",
          latencyMs,
          input: invalidInput,
          message: timedOut
            ? `Tool did not respond within ${ROBUSTNESS_TIMEOUT_MS}ms to invalid input — possible hang`
            : `Server threw on invalid input (${err.message}) — acceptable, but a structured error response is friendlier to agents`,
        });
      }
    }
  }

  return { results, robustness, schemaIssues, toolCount: tools.length };
}

function summarizeContent(content) {
  if (!Array.isArray(content)) return "Tool returned an error";
  const text = content.find((c) => c.type === "text");
  return text ? text.text : "Tool returned an error";
}

module.exports = { runTests };
