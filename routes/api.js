const express = require("express");
const {
  handleServiceAdvisor,
  handleDeploymentAdvisor,
  handleCostCalculate,
  handleScalingSimulate,
  handleFullEstimate,
  handleCreateScenario,
  handleListScenarios,
  handleGetScenario,
} = require("../controllers/cloudwiseController");

const router = express.Router();

router.post("/advisor/service", handleServiceAdvisor);
router.post("/advisor/deployment", handleDeploymentAdvisor);
router.post("/cost/calculate", handleCostCalculate);
router.post("/scaling/simulate", handleScalingSimulate);
router.post("/estimate", handleFullEstimate);

router.post("/scenarios", handleCreateScenario);
router.get("/scenarios", handleListScenarios);
router.get("/scenarios/:id", handleGetScenario);

module.exports = router;
