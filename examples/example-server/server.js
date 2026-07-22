// A tiny example MCP server used to demo the Kairos CLI.
// Three tools work fine. One — divide_numbers — crashes on a
// perfectly reasonable input (b = 0), which is exactly the kind
// of bug that's easy to miss by hand and easy to catch in CI.
const { McpServer } = require("@modelcontextprotocol/sdk/server/mcp.js");
const { StdioServerTransport } = require("@modelcontextprotocol/sdk/server/stdio.js");
const { z } = require("zod");

const server = new McpServer({ name: "kairos-example-server", version: "0.1.0" });

server.registerTool(
  "get_weather",
  {
    title: "Get Weather",
    description: "Returns a (fake) weather report for a location",
    inputSchema: { location: z.string().describe("City name") },
  },
  async ({ location }) => ({
    content: [{ type: "text", text: `It's a sunny 72F in ${location}.` }],
  })
);

server.registerTool(
  "add_numbers",
  {
    title: "Add Numbers",
    description: "Adds two numbers together",
    inputSchema: { a: z.number(), b: z.number() },
  },
  async ({ a, b }) => ({
    content: [{ type: "text", text: String(a + b) }],
  })
);

server.registerTool(
  "search_docs",
  {
    title: "Search Docs",
    description: "Searches (fake) internal documentation",
    inputSchema: { query: z.string(), limit: z.number().optional() },
  },
  async ({ query, limit }) => ({
    content: [{ type: "text", text: `Found 0 results for "${query}" (limit ${limit ?? 10})` }],
  })
);

// Deliberately buggy: no guard against b === 0.
server.registerTool(
  "divide_numbers",
  {
    title: "Divide Numbers",
    description: "Divides a by b",
    inputSchema: { a: z.number(), b: z.number() },
  },
  async ({ a, b }) => {
    if (b === 0) {
      throw new Error("Division by zero is not allowed"); // unhandled by the caller -> Kairos should catch this
    }
    return { content: [{ type: "text", text: String(a / b) }] };
  }
);

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main();
