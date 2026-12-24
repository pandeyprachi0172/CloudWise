const assert = require("assert");
const {
  validateServiceInput,
  validateDeploymentInput,
  recommendServiceModel,
  recommendDeploymentModel,
  getFullRecommendation,
} = require("../services/advisorService");

function runTests() {
  // Test 1: Startup / Hackathon Web App -> PaaS + Public Cloud
  const startup = getFullRecommendation({
    control: "medium",
    managementPreference: "minimal",
    budget: "low",
    appDev: "build-app",
    maintenance: "shared",
    security: "low",
    privacy: "standard",
    scalability: "high",
  });
  assert.strictEqual(startup.service.status, "ok");
  assert.strictEqual(startup.service.model, "PaaS");
  assert.ok(startup.service.advantages.length > 0);
  assert.ok(startup.service.limitations.length > 0);
  assert.ok(startup.service.alternative);
  assert.strictEqual(startup.deployment.model, "Public Cloud");

  // Test 2: Enterprise / Banking with strict compliance -> IaaS + Private Cloud
  const banking = getFullRecommendation({
    control: "high",
    managementPreference: "full",
    budget: "high",
    appDev: "custom-infra",
    maintenance: "self",
    security: "high",
    privacy: "strict",
    scalability: "low",
  });
  assert.strictEqual(banking.service.model, "IaaS");
  assert.strictEqual(banking.deployment.model, "Private Cloud");

  // Test 3: Non-technical team needing ready-to-use software -> SaaS + Public Cloud
  const nonTech = getFullRecommendation({
    control: "low",
    managementPreference: "none",
    budget: "low",
    appDev: "ready-software",
    maintenance: "provider",
    security: "low",
    scalability: "high",
  });
  assert.strictEqual(nonTech.service.model, "SaaS");
  assert.strictEqual(nonTech.deployment.model, "Public Cloud");

  // Test 4: Mixed sensitivity + balanced budget -> Hybrid Cloud
  const hybrid = recommendDeploymentModel({
    security: "medium",
    budget: "medium",
    scalability: "high",
    control: "medium",
  });
  assert.strictEqual(hybrid.model, "Hybrid Cloud");

  // Test 5: Partner organizations sharing resources -> Community Cloud
  const community = recommendDeploymentModel({
    privacy: "shared-org",
  });
  assert.strictEqual(community.model, "Community Cloud");

  // Test 6: Input validation
  assert.strictEqual(validateServiceInput({ control: "invalid" }).valid, false);
  assert.strictEqual(validateDeploymentInput({ security: "invalid" }).valid, false);

  console.log("All 6 advisorService test cases passed!");
}

runTests();
