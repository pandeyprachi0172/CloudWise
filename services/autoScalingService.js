/**
 * CloudWise 24-Hour Auto-Scaling Service
 * Uses official ABES CloudWise scaling rules from config/abesRates.js:
 *  - Target utilisation: 70%
 *  - Minimum instances: 1 every hour
 *  - Scale-up delay: 1 hour (new instances serve traffic from the next hour)
 */
const RATES = require("../config/abesRates");

function validateScalingConfig(config = {}) {
  const errors = [];
  const minInstances = Number(config.minInstances ?? RATES.scaling.minInstances);
  const instanceCapacity = Number(
    config.instanceCapacity ?? RATES.iaas.medium.capacityRps
  );
  const hourlyRate = Number(config.hourlyRate ?? RATES.iaas.medium.hourlyRate);

  if (!Number.isFinite(minInstances) || minInstances < 1) {
    errors.push("minInstances must be a number >= 1");
  }
  if (!Number.isFinite(instanceCapacity) || instanceCapacity < 1) {
    errors.push("instanceCapacity must be a number >= 1");
  }
  if (!Number.isFinite(hourlyRate) || hourlyRate < 0) {
    errors.push("hourlyRate must be a number >= 0");
  }
  if (config.customTraffic !== undefined) {
    if (
      !Array.isArray(config.customTraffic) ||
      config.customTraffic.length !== 24 ||
      config.customTraffic.some((v) => !Number.isFinite(Number(v)) || Number(v) < 0)
    ) {
      errors.push("customTraffic must be an array of exactly 24 non-negative numbers");
    }
  }

  return { valid: errors.length === 0, errors };
}

function calculateRequiredInstances(
  requestsPerSecond,
  instanceCapacity = RATES.iaas.medium.capacityRps
) {
  const effectiveCap = instanceCapacity * RATES.scaling.targetUtilization;
  const needed = Math.ceil(Math.max(0, requestsPerSecond) / effectiveCap);
  return Math.max(RATES.scaling.minInstances, needed);
}

function detectScalingAction(previousInstances, nextInstances) {
  if (nextInstances > previousInstances) return "scale-up";
  if (nextInstances < previousInstances) return "scale-down";
  return "steady";
}

function calculateUtilization(traffic, activeInstances, instanceCapacity) {
  const totalCapacity = activeInstances * instanceCapacity;
  if (totalCapacity <= 0) return 0;
  return Math.min(100, Math.round((traffic / totalCapacity) * 100));
}

function generate24HourTraffic(pattern = "business", trafficMultiplier = 1) {
  if (pattern === "college-erp") {
    // Low overnight, sharp morning/afternoon campus peak (09:00-16:00)
    const erp = [20, 15, 15, 15, 20, 40, 80, 180, 320, 420, 450, 400, 350, 380, 410, 360, 250, 150, 100, 80, 60, 45, 30, 25];
    return erp.map((v) => Math.round(v * trafficMultiplier));
  }
  if (pattern === "food-delivery") {
    // Lunch (12:00-14:00) and Dinner (19:00-22:00) spikes
    const food = [40, 25, 20, 15, 15, 25, 50, 90, 130, 150, 200, 350, 480, 420, 240, 180, 210, 280, 420, 560, 520, 390, 200, 90];
    return food.map((v) => Math.round(v * trafficMultiplier));
  }
  const peakFactor = pattern === "steady" ? 1.5 : pattern === "viral" ? 5 : 3;
  const hourlyTraffic = [];
  for (let h = 0; h < 24; h++) {
    const wave = Math.max(0.2, Math.sin(((h - 6) / 18) * Math.PI));
    const baseReq = 150 * (0.5 + wave * (peakFactor - 0.5));
    hourlyTraffic.push(Math.round(baseReq * trafficMultiplier));
  }
  return hourlyTraffic;
}

function run24HourSimulation(userConfig = {}) {
  const validation = validateScalingConfig(userConfig);
  if (!validation.valid) {
    return { status: "invalid_input", errors: validation.errors };
  }

  const instanceCapacity = Number(
    userConfig.instanceCapacity ?? RATES.iaas.medium.capacityRps
  );
  const hourlyRate = Number(
    userConfig.hourlyRate ?? RATES.iaas.medium.hourlyRate
  );
  const trafficSeries = Array.isArray(userConfig.customTraffic)
    ? userConfig.customTraffic
    : generate24HourTraffic(
        userConfig.pattern || "business",
        Number(userConfig.trafficMultiplier ?? 1)
      );

  const hourly = [];
  const scalingEvents = [];
  let activeInstances = RATES.scaling.minInstances;
  let pendingInstances = null;
  let slaBreachHours = 0;

  for (let h = 0; h < trafficSeries.length; h++) {
    // Apply 1-hour delayed scale-up from previous hour if any
    if (pendingInstances !== null) {
      activeInstances = pendingInstances;
      pendingInstances = null;
    }

    const traffic = Math.max(0, Number(trafficSeries[h]) || 0);
    const requiredInstances = calculateRequiredInstances(
      traffic,
      instanceCapacity
    );

    const slaBreach = activeInstances < requiredInstances;
    if (slaBreach) slaBreachHours++;

    let action = "steady";
    if (requiredInstances > activeInstances) {
      // Scale-up delay: 1 hour -> new instances serve traffic from next hour
      pendingInstances = requiredInstances;
      action = "scale-up";
      scalingEvents.push({
        hour: `${String(h).padStart(2, "0")}:00`,
        action: "scale-up",
        from: activeInstances,
        to: requiredInstances,
        effectiveNextHour: true,
      });
    } else if (requiredInstances < activeInstances) {
      action = "scale-down";
      scalingEvents.push({
        hour: `${String(h).padStart(2, "0")}:00`,
        action: "scale-down",
        from: activeInstances,
        to: requiredInstances,
      });
      activeInstances = requiredInstances;
    }

    hourly.push({
      hour: `${String(h).padStart(2, "0")}:00`,
      traffic,
      requiredInstances,
      activeInstances,
      slaBreach,
      utilization: calculateUtilization(
        traffic,
        activeInstances,
        instanceCapacity
      ),
      action,
    });
  }

  const dynamicInstanceHours = hourly.reduce(
    (sum, x) => sum + x.activeInstances,
    0
  );
  const peakRequired = Math.max(...hourly.map((x) => x.requiredInstances));
  const fixedInstanceHours = peakRequired * hourly.length;

  const dynamicCost = Math.round(dynamicInstanceHours * hourlyRate * 100) / 100;
  const fixedCost = Math.round(fixedInstanceHours * hourlyRate * 100) / 100;
  const moneySaved = Math.round((fixedCost - dynamicCost) * 100) / 100;
  const overProvisioningWastePct =
    fixedInstanceHours > 0
      ? Math.round(
          ((fixedInstanceHours - dynamicInstanceHours) / fixedInstanceHours) *
            10000
        ) / 100
      : 0;

  return {
    status: "ok",
    currency: RATES.currency,
    summary: {
      minInstances: RATES.scaling.minInstances,
      peakRequiredInstances: peakRequired,
      dynamicInstanceHours,
      fixedInstanceHours,
      dynamicCost,
      fixedCost,
      moneySaved,
      overProvisioningWastePct,
      slaBreachHours,
      totalScalingEvents: scalingEvents.length,
    },
    scalingEvents,
    hourly,
  };
}

module.exports = {
  validateScalingConfig,
  calculateRequiredInstances,
  detectScalingAction,
  calculateUtilization,
  generate24HourTraffic,
  run24HourSimulation,
};
