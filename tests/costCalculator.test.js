const assert = require("assert");
const {
  validateCostInput,
  calculateMonthlyCost,
} = require("../services/costCalculator");

function runTests() {
  // Official ABES Rate Card test: 1 Medium VM (₹8/hr * 720 = ₹5760), 100GB storage (₹200), 50GB transfer (₹250), 10 SaaS users (₹1500)
  const res = calculateMonthlyCost({
    instances: 1,
    vmSize: "medium",
    storageGB: 100,
    bandwidthGB: 50,
    users: 10,
    variantNumber: 27,
  });

  assert.strictEqual(res.status, "ok");
  assert.strictEqual(res.currency, "INR");
  assert.strictEqual(res.variantNumber, 27);
  assert.strictEqual(res.models.iaasOnDemand.compute, 5760);
  assert.strictEqual(res.models.iaasOnDemand.storage, 200);
  assert.strictEqual(res.models.iaasOnDemand.transfer, 250);
  assert.strictEqual(res.models.iaasOnDemand.total, 6210);
  assert.strictEqual(res.models.iaasReserved.compute, 3456); // 40% discount
  assert.strictEqual(res.models.paas.compute, 4320); // ₹6 * 720
  assert.strictEqual(res.models.saas.total, 1500); // 10 * ₹150
  assert.strictEqual(res.models.onPremise.total, 9666.67);
  assert.strictEqual(res.cheapestOption.model, "saas");

  // Invalid inputs
  const bad = validateCostInput({ instances: 0, storageGB: -5, vmSize: "xl" });
  assert.strictEqual(bad.valid, false);
  assert.strictEqual(bad.errors.length, 3);

  console.log("All official ABES costCalculator tests passed!");
}

runTests();
