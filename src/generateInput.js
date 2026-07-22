/**
 * Produces a plausible sample value for a single JSON Schema property.
 * Deliberately picks "edge-ish" defaults (0, empty-ish values) rather than
 * friendly ones — real bugs hide in the values a human tester would never
 * bother trying by hand.
 */
function sampleForType(propSchema) {
  if (!propSchema || typeof propSchema !== "object") return "test-value";
  if (propSchema.default !== undefined) return propSchema.default;
  if (Array.isArray(propSchema.enum) && propSchema.enum.length) return propSchema.enum[0];

  switch (propSchema.type) {
    case "string":
      return propSchema.example ?? "test-value";
    case "number":
    case "integer":
      return 0;
    case "boolean":
      return true;
    case "array":
      return [];
    case "object":
      return {};
    default:
      return "test-value";
  }
}

/**
 * Walks a tool's inputSchema and builds a "happy path" argument object
 * covering every required field.
 */
function generateHappyPathInput(schema) {
  if (!schema || schema.type !== "object" || !schema.properties) return {};
  const input = {};
  const required = Array.isArray(schema.required) ? schema.required : [];
  for (const key of required) {
    input[key] = sampleForType(schema.properties[key]);
  }
  return input;
}

/**
 * Given a schema and its happy-path input, returns a variant where the
 * first required field has the WRONG type — e.g. a number where a string
 * is expected. Used to check whether a server handles bad input gracefully
 * or hangs / crashes on it. Returns null if there's nothing required to mutate.
 */
function generateInvalidInput(schema, happyPathInput) {
  if (!schema || !schema.properties) return null;
  const required = Array.isArray(schema.required) ? schema.required : [];
  if (required.length === 0) return null;

  const targetKey = required[0];
  const propSchema = schema.properties[targetKey] || {};
  const mutated = { ...happyPathInput };

  switch (propSchema.type) {
    case "string":
      mutated[targetKey] = 12345; // number where a string was expected
      break;
    case "number":
    case "integer":
      mutated[targetKey] = "not-a-number";
      break;
    case "boolean":
      mutated[targetKey] = "not-a-boolean";
      break;
    case "array":
      mutated[targetKey] = "not-an-array";
      break;
    case "object":
      mutated[targetKey] = "not-an-object";
      break;
    default:
      mutated[targetKey] = null;
  }

  return mutated;
}

module.exports = { generateHappyPathInput, generateInvalidInput, sampleForType };
