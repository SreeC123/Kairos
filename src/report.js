function printReport({ results, robustness, schemaIssues, toolCount }, jsonOutput) {
  if (jsonOutput) {
    console.log(JSON.stringify({ toolCount, results, robustness, schemaIssues }, null, 2));
    return;
  }

  console.log("\nKairos — MCP Server Test Report");
  console.log("=".repeat(48));

  if (toolCount === 0) {
    console.log("No tools found on this server.\n");
    return;
  }

  let passed = 0;
  let failed = 0;

  for (const r of results) {
    const symbol = r.passed ? "\u2713" : "\u2717";
    const status = r.passed ? "PASS" : "FAIL";
    console.log(`${symbol} ${status}  ${r.tool}  (${r.latencyMs}ms)`);

    if (!r.passed) {
      console.log(`    -> ${r.error}`);
      console.log(`    -> called with: ${JSON.stringify(r.input)}`);
    }

    const issues = schemaIssues[r.tool] || [];
    for (const issue of issues) {
      console.log(`    [schema ${issue.level}] ${issue.message}`);
    }

    r.passed ? passed++ : failed++;
  }

  console.log("=".repeat(48));
  console.log(`${passed} passed, ${failed} failed, ${results.length} total`);

  if (Array.isArray(robustness) && robustness.length > 0) {
    console.log("\nRobustness checks (invalid-type input)");
    console.log("-".repeat(48));
    for (const r of robustness) {
      const symbol = r.status === "handled" ? "\u2713" : r.status === "warning" ? "!" : "\u2717";
      console.log(`${symbol} ${r.status.toUpperCase()}  ${r.tool}  (${r.latencyMs}ms)`);
      console.log(`    -> ${r.message}`);
    }
  }
  console.log("");
}

module.exports = { printReport };
