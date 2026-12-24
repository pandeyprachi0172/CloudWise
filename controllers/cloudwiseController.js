const {
  recommendServiceModel,
  recommendDeploymentModel,
} = require("../services/advisorService");
const { calculateMonthlyCost } = require("../services/costCalculator");
const { run24HourSimulation } = require("../services/autoScalingService");
const {
  createScenario,
  listScenarios,
  getScenarioById,
} = require("../services/scenarioService");

function handleServiceAdvisor(req, res) {
  const result = recommendServiceModel(req.body || {});
  if (result.status === "invalid_input") {
    return res.status(400).json(result);
  }
  return res.json(result);
}

function handleDeploymentAdvisor(req, res) {
  const result = recommendDeploymentModel(req.body || {});
  if (result.status === "invalid_input") {
    return res.status(400).json(result);
  }
  return res.json(result);
}

function handleCostCalculate(req, res) {
  const payload = { ...(req.body || {}), variantNumber: 27 };
  const result = calculateMonthlyCost(payload);
  if (result.status === "invalid_input") {
    return res.status(400).json(result);
  }
  return res.json(result);
}

function handleScalingSimulate(req, res) {
  const result = run24HourSimulation(req.body || {});
  if (result.status === "invalid_input") {
    return res.status(400).json(result);
  }
  return res.json(result);
}

function handleFullEstimate(req, res) {
  const body = req.body || {};
  const serviceRec = recommendServiceModel(body);
  const deploymentRec = recommendDeploymentModel(body);
  const cost = calculateMonthlyCost({ ...body, variantNumber: 27 });
  const scaling = run24HourSimulation(body);

  if (
    serviceRec.status === "invalid_input" ||
    deploymentRec.status === "invalid_input" ||
    cost.status === "invalid_input" ||
    scaling.status === "invalid_input"
  ) {
    return res.status(400).json({
      status: "invalid_input",
      errors: [
        ...(serviceRec.errors || []),
        ...(deploymentRec.errors || []),
        ...(cost.errors || []),
        ...(scaling.errors || []),
      ],
    });
  }

  return res.json({
    status: "ok",
    variantNumber: 27,
    recommendation: { service: serviceRec, deployment: deploymentRec },
    costBreakdown: cost,
    scalingComparison: scaling.summary,
  });
}

async function handleCreateScenario(req, res, next) {
  try {
    const result = await createScenario(req.body || {});
    if (result.status === "invalid_input") return res.status(400).json(result);
    if (result.status === "db_not_configured") return res.status(503).json(result);
    return res.status(201).json(result);
  } catch (err) {
    return next(err);
  }
}

async function handleListScenarios(req, res, next) {
  try {
    const result = await listScenarios();
    if (result.status === "db_not_configured") return res.status(503).json(result);
    return res.json(result);
  } catch (err) {
    return next(err);
  }
}

async function handleGetScenario(req, res, next) {
  try {
    const result = await getScenarioById(req.params.id);
    if (result.status === "invalid_input") return res.status(400).json(result);
    if (result.status === "not_found") return res.status(404).json(result);
    if (result.status === "db_not_configured") return res.status(503).json(result);
    return res.json(result);
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  handleServiceAdvisor,
  handleDeploymentAdvisor,
  handleCostCalculate,
  handleScalingSimulate,
  handleFullEstimate,
  handleCreateScenario,
  handleListScenarios,
  handleGetScenario,
};

