const { Client } = require("@modelcontextprotocol/sdk/client/index.js");
const { StdioClientTransport } = require("@modelcontextprotocol/sdk/client/stdio.js");
const { StreamableHTTPClientTransport } = require("@modelcontextprotocol/sdk/client/streamableHttp.js");
const { SSEClientTransport } = require("@modelcontextprotocol/sdk/client/sse.js");

/**
 * Launches the target MCP server as a child process (stdio transport)
 * and connects an MCP client to it.
 */
async function connectStdio(command, args) {
  const transport = new StdioClientTransport({ command, args });
  const client = new Client({ name: "kairos-cli", version: "0.1.0" });
  await client.connect(transport);
  return client;
}

/**
 * Connects to a remote MCP server over streamable HTTP (the modern
 * MCP remote transport). Use this for servers already deployed
 * somewhere, as opposed to ones launched locally via stdio.
 */
async function connectHttp(url) {
  const transport = new StreamableHTTPClientTransport(new URL(url));
  const client = new Client({ name: "kairos-cli", version: "0.1.0" });
  await client.connect(transport);
  return client;
}

/**
 * Connects to a remote MCP server over legacy SSE transport.
 * Prefer connectHttp() unless the target server only supports SSE.
 */
async function connectSSE(url) {
  const transport = new SSEClientTransport(new URL(url));
  const client = new Client({ name: "kairos-cli", version: "0.1.0" });
  await client.connect(transport);
  return client;
}

module.exports = { connectStdio, connectHttp, connectSSE };
