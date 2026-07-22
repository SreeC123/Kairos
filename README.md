# Kairos

<img src="assets/logo.svg" alt="Kairos" width="320" />

**CI testing, robustness checks, and monitoring for MCP servers.** Catch broken tool schemas and failing tool calls before your users' AI agents do.

Every company shipping an MCP server today is flying blind on whether it actually works in production. Kairos connects to your server the way an AI agent would, checks every tool's schema, calls every tool with a real generated input, probes it with a deliberately bad input, and tells you exactly what broke — in your terminal, in CI, or on a live dashboard.

```
$ kairos test --command node --args server.js

Kairos — MCP Server Test Report
================================================
✓ PASS  get_weather       (4ms)
✓ PASS  add_numbers       (1ms)
✓ PASS  search_docs       (1ms)
✗ FAIL  divide_numbers    (1ms)
    -> Division by zero is not allowed
    -> called with: {"a":0,"b":0}
================================================
3 passed, 1 failed, 4 total

Robustness checks (invalid-type input)
------------------------------------------------
✓ HANDLED  get_weather     (2ms)
✓ HANDLED  add_numbers     (1ms)
✓ HANDLED  search_docs     (2ms)
✓ HANDLED  divide_numbers  (1ms)
```

## Quickstart

```bash
npm install -g kairos-watch
kairos test --command node --args path/to/your/server.js
```

Or without installing globally: `npx kairos-watch test --command node --args server.js`

Exit code is `1` if anything failed, `0` if everything passed — drop it straight into CI.

## What it checks

- **Schema sanity** — every tool's `inputSchema` is checked for mistakes that actually break AI agents: missing `type: object`, `required` fields that aren't in `properties`, properties with no type at all.
- **Live tool calls** — a real generated argument object (favoring edge-case values like `0` and empty strings) is used to actually call each tool, catching exceptions, error responses, and slow calls.
- **Robustness** — each tool is also called with a deliberately wrong-typed argument, with a 5-second hang guard, to check whether your server rejects bad input gracefully or hangs on it.

## Connecting to a server

```bash
# Local server over stdio (most common for dev/CI)
kairos test --command node --args server.js

# Remote server over streamable HTTP
kairos test --url https://your-server.example.com/mcp

# Remote server over legacy SSE
kairos test --url https://your-server.example.com/mcp --transport sse
```

## Config file

Drop a `kairos.config.json` in your project root instead of retyping flags:

```json
{
  "command": "node",
  "args": ["server.js"],
  "project": "my-app"
}
```

CLI flags always override the config file.

## The dashboard

Self-host a small dashboard to track pass rate and latency trends over time — no external service, no signup:

```bash
kairos serve --port 4000
```

Then upload any run to it:

```bash
kairos test --command node --args server.js --project my-app --upload --dashboard-url http://localhost:4000
```

History is stored in a local JSON file (`./kairos-dashboard-data.json` by default). Pass `--api-key` to `serve` to require a key on incoming uploads.

## CI integration

Two ways to wire it into GitHub Actions — see [`.github/workflows/example-ci.yml`](.github/workflows/example-ci.yml) and [`action.yml`](action.yml) for the full examples:

```yaml
- run: npx kairos-watch test --command node --args server.js
```

## Try the demo

This repo includes a small example MCP server with one intentional bug, so you can see Kairos catch something real:

```bash
npm install
npm run demo
```

## Marketing site

A static landing page lives in [`docs/index.html`](docs/index.html) — open it directly in a browser, or deploy it as-is to any static host.

## Roadmap

- [x] stdio, streamable HTTP, and SSE transports
- [x] Schema validation + live tool-call testing
- [x] Robustness testing with hang detection
- [x] Self-hosted dashboard with upload
- [ ] Hosted (managed) dashboard option
- [ ] Schema-drift detection against a previous run
- [ ] Agent-simulation suite — replay realistic multi-step tool-call chains
- [ ] Stripe billing for the hosted tier

## Contributing

Issues and PRs welcome — this is early, and the fastest way to shape it is to tell us what broke when you pointed it at your own server.

## License

MIT
