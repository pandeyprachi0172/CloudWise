const assert = require("assert");
const {
  validateSimulationInput,
  simulate24Hours,
} = require("../services/scalingSimulator");

function runTests() {
  // Valid 24-hour simulation
  const res = simulate24Hours({
    baseInstances: 2,
    capacityPerInstance: 200,
    pattern: "business",
  });
  assert.strictEqual(res.status, "ok");
  assert.strictEqual(res.hourly.length, 24);
  assert.ok(res.summary.minInstances >= 2);
  assert.ok(res.summary.peakInstances >= res.summary.minInstances);
  assert.ok(res.summary.totalInstanceHours >= 48);

  // Invalid input
  const bad = validateSimulationInput({
    baseInstances: 0,
    capacityPerInstance: -10,
    pattern: "unknown",
  });
  assert.strictEqual(bad.valid, false);
  assert.strictEqual(bad.errors.length, 3);

  console.log("All scalingSimulator tests passed!");
}

runTests();
