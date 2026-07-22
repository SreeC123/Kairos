/**
 * Checks a tool's inputSchema (JSON Schema) for structural problems
 * that would confuse an AI agent trying to call the tool correctly.
 * This isn't a full JSON Schema validator — it's a fast, opinionated
 * check for the mistakes that actually happen in hand-written MCP servers.
 */
function checkSchema(schema) {
  const issues = [];

  if (!schema) {
    issues.push({ level: "error", message: "Tool has no inputSchema at all" });
    return issues;
  }

  if (schema.type !== "object") {
    issues.push({
      level: "warning",
      message: `inputSchema.type is "${schema.type}", expected "object" (most MCP clients assume tool args are an object)`,
    });
  }

  if (schema.properties && typeof schema.properties !== "object") {
    issues.push({ level: "error", message: "inputSchema.properties is not an object" });
  }

  if (schema.required && !Array.isArray(schema.required)) {
    issues.push({ level: "error", message: "inputSchema.required is not an array" });
  }

  if (schema.required && Array.isArray(schema.required) && schema.properties) {
    for (const req of schema.required) {
      if (!(req in schema.properties)) {
        issues.push({
          level: "error",
          message: `required field "${req}" is listed in "required" but not defined in "properties"`,
        });
      }
    }
  }

  if (schema.properties) {
    for (const [key, propSchema] of Object.entries(schema.properties)) {
      if (!propSchema || typeof propSchema !== "object") {
        issues.push({ level: "error", message: `property "${key}" has an invalid schema definition` });
        continue;
      }
      if (!propSchema.type && !propSchema.enum && !propSchema.anyOf && !propSchema.oneOf) {
        issues.push({
          level: "warning",
          message: `property "${key}" has no "type" — an agent may not know what value to pass`,
        });
      }
    }
  }

  return issues;
}

module.exports = { checkSchema };
