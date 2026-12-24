/**
 * CloudWise 24-Hour Auto-Scaling Simulator
 * Uses configurable/sample scaling rules until official ABES scaling rules are provided.
 */

function validateSimulationInput(input = {}) {
  const errors = [];
  const baseInstances = Number(input.baseInstances ?? 2);
  const capacityPerInstance = Number(input.capacityPerInstance ?? 200);
  const pattern = input.pattern || "business";

  if (!Number.isFinite(baseInstances) || baseInstances < 1) {
    errors.push("baseInstances must be a number >= 1");
  }
  if (!Number.isFinite(capacityPerInstance) || capacityPerInstance < 1) {
    errors.push("capacityPerInstance must be a number >= 1");
  }
  if (!["steady", "business", "viral"].includes(pattern)) {
    errors.push("pattern must be one of: steady, business, viral");
  }

  return { valid: errors.length === 0, errors };
}

function simulate24Hours(input = {}) {
  const validation = validateSimulationInput(input);
  if (!validation.valid) {
    return { status: "invalid_input", errors: validation.errors };
  }

  const baseInstances = Number(input.baseInstances ?? 2);
  const capacityPerInstance = Number(input.capacityPerInstance ?? 200);
  const pattern = input.pattern || "business";
  const peakMultiplier = pattern === "steady" ? 1.5 : pattern === "business" ? 3 : 5;

  const hourly = [];
  for (let h = 0; h < 24; h++) {
    const wave = Math.max(0.25, Math.sin(((h - 6) / 18) * Math.PI));
    const requestsPerSec = Math.round(
      baseInstances * capacityPerInstance * (0.6 + wave * (peakMultiplier - 0.6))
    );
    const activeInstances = Math.max(
      baseInstances,
      Math.ceil(requestsPerSec / capacityPerInstance)
    );
    hourly.push({
      hour: `${String(h).padStart(2, "0")}:00`,
      requestsPerSec,
      activeInstances,
    });
  }

  const instancesList = hourly.map((x) => x.activeInstances);
  return {
    status: "ok",
    note: "Sample simulation rules (pending official ABES scaling rules).",
    summary: {
      minInstances: Math.min(...instancesList),
      peakInstances: Math.max(...instancesList),
      totalInstanceHours: instancesList.reduce((sum, n) => sum + n, 0),
    },
    hourly,
  };
}

module.exports = {
  validateSimulationInput,
  simulate24Hours,
};
