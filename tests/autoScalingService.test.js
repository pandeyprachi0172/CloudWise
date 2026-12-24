const assert = require("assert");
const {
  validateScalingConfig,
  calculateRequiredInstances,
  run24HourSimulation,
} = require("../services/autoScalingService");

function runTests() {
  // Official rule: ceil(rps / (capacity * 0.70)), min 1
  // Medium VM capacity = 200 -> effective = 140 rps
  assert.strictEqual(calculateRequiredInstances(50, 200), 1);
  assert.strictEqual(calculateRequiredInstances(140, 200), 1);
  assert.strictEqual(calculateRequiredInstances(141, 200), 2);
  assert.strictEqual(calculateRequiredInstances(281, 200), 3);

  // 1-hour scale-up delay & SLA breach test (24 hourly values)
  const customTraffic = [100, 300, 300, 100, ...Array(20).fill(100)]; // Hour 1 needs 3 instances, active=1 -> SLA breach; Hour 2 active=3
  const sim = run24HourSimulation({
    instanceCapacity: 200,
    hourlyRate: 8,
    customTraffic,
  });
  assert.strictEqual(sim.status, "ok");
  assert.strictEqual(sim.hourly[1].activeInstances, 1);
  assert.strictEqual(sim.hourly[1].slaBreach, true);
  assert.strictEqual(sim.hourly[2].activeInstances, 3);
  assert.strictEqual(sim.hourly[2].slaBreach, false);
  assert.strictEqual(sim.summary.slaBreachHours, 1);
  assert.ok(sim.summary.moneySaved > 0);
  assert.ok(sim.summary.overProvisioningWastePct > 0);

  // Invalid config
  const bad = validateScalingConfig({ minInstances: 0, instanceCapacity: -1, hourlyRate: -5 });
  assert.strictEqual(bad.valid, false);
  assert.strictEqual(bad.errors.length, 3);

  console.log("All official ABES autoScalingService tests passed!");
}

runTests();
