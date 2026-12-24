/**
 * CloudWise Saved Scenarios Service (Neon PostgreSQL)
 */
const { getPool, ensureSchema } = require("../config/db");

function validateScenarioInput(input = {}) {
  const errors = [];
  if (!input.name || typeof input.name !== "string" || !input.name.trim()) {
    errors.push("name is required");
  }
  if (!input.workloadInputs || typeof input.workloadInputs !== "object") {
    errors.push("workloadInputs object is required");
  }
  if (!input.serviceRecommendation || typeof input.serviceRecommendation !== "object") {
    errors.push("serviceRecommendation object is required");
  }
  if (!input.deploymentRecommendation || typeof input.deploymentRecommendation !== "object") {
    errors.push("deploymentRecommendation object is required");
  }
  if (!input.costBreakdown || typeof input.costBreakdown !== "object") {
    errors.push("costBreakdown object is required");
  }
  if (!input.scalingResults || typeof input.scalingResults !== "object") {
    errors.push("scalingResults object is required");
  }
  return { valid: errors.length === 0, errors };
}

async function createScenario(input = {}) {
  const validation = validateScenarioInput(input);
  if (!validation.valid) {
    return { status: "invalid_input", errors: validation.errors };
  }

  const db = getPool();
  if (!db) {
    return {
      status: "db_not_configured",
      message: "DATABASE_URL is not configured. Set it in your environment to save scenarios to Neon PostgreSQL.",
    };
  }

  await ensureSchema();
  const result = await db.query(
    `INSERT INTO scenarios
      (name, variant_number, workload_inputs, service_recommendation, deployment_recommendation, cost_breakdown, scaling_results)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING id, name, variant_number, created_at`,
    [
      input.name.trim(),
      27,
      JSON.stringify(input.workloadInputs),
      JSON.stringify(input.serviceRecommendation),
      JSON.stringify(input.deploymentRecommendation),
      JSON.stringify(input.costBreakdown),
      JSON.stringify(input.scalingResults),
    ]
  );

  const row = result.rows[0];
  return {
    status: "ok",
    scenario: {
      ...row,
      shareableUrl: `/scenario/${row.id}`,
    },
  };
}

async function listScenarios() {
  const db = getPool();
  if (!db) {
    return {
      status: "db_not_configured",
      message: "DATABASE_URL is not configured.",
      scenarios: [],
    };
  }

  await ensureSchema();
  const result = await db.query(
    `SELECT id, name, variant_number, created_at
     FROM scenarios
     ORDER BY created_at DESC
     LIMIT 50`
  );

  return {
    status: "ok",
    scenarios: result.rows.map((r) => ({
      ...r,
      shareableUrl: `/scenario/${r.id}`,
    })),
  };
}

async function getScenarioById(id) {
  const numericId = Number(id);
  if (!Number.isInteger(numericId) || numericId < 1) {
    return { status: "invalid_input", errors: ["Scenario id must be a positive integer"] };
  }

  const db = getPool();
  if (!db) {
    return {
      status: "db_not_configured",
      message: "DATABASE_URL is not configured.",
    };
  }

  await ensureSchema();
  const result = await db.query(`SELECT * FROM scenarios WHERE id = $1`, [numericId]);
  if (result.rows.length === 0) {
    return { status: "not_found", message: "Scenario not found" };
  }

  const row = result.rows[0];
  return {
    status: "ok",
    scenario: {
      ...row,
      shareableUrl: `/scenario/${row.id}`,
    },
  };
}

module.exports = {
  validateScenarioInput,
  createScenario,
  listScenarios,
  getScenarioById,
};
