const assert = require("assert");
const { CREATE_SCENARIOS_TABLE_SQL } = require("../config/db");
const {
  validateScenarioInput,
  createScenario,
  listScenarios,
  getScenarioById,
} = require("../services/scenarioService");

async function runTests() {
  // 1. Verify schema SQL includes required columns
  assert.ok(CREATE_SCENARIOS_TABLE_SQL.includes("CREATE TABLE IF NOT EXISTS scenarios"));
  assert.ok(CREATE_SCENARIOS_TABLE_SQL.includes("workload_inputs JSONB"));
  assert.ok(CREATE_SCENARIOS_TABLE_SQL.includes("cost_breakdown JSONB"));
  assert.ok(CREATE_SCENARIOS_TABLE_SQL.includes("scaling_results JSONB"));

  // 2. Validation catches missing fields
  const bad = validateScenarioInput({});
  assert.strictEqual(bad.valid, false);
  assert.strictEqual(bad.errors.length, 6);

  // 3. When DATABASE_URL is not set, returns db_not_configured cleanly
  const prevUrl = process.env.DATABASE_URL;
  delete process.env.DATABASE_URL;

  const createRes = await createScenario({
    name: "Test Scenario",
    workloadInputs: { instances: 1 },
    serviceRecommendation: { model: "PaaS" },
    deploymentRecommendation: { model: "Public Cloud" },
    costBreakdown: { total: 4770 },
    scalingResults: { slaBreachHours: 1 },
  });
  assert.strictEqual(createRes.status, "db_not_configured");

  const listRes = await listScenarios();
  assert.strictEqual(listRes.status, "db_not_configured");

  const getRes = await getScenarioById(1);
  assert.strictEqual(getRes.status, "db_not_configured");

  const badId = await getScenarioById("abc");
  assert.strictEqual(badId.status, "invalid_input");

  if (prevUrl) process.env.DATABASE_URL = prevUrl;

  console.log("All scenarioService unit tests passed!");
}

runTests().catch((err) => {
  console.error(err);
  process.exit(1);
});
