/**
 * CloudWise Monthly Cost Calculator
 * Uses the official ABES CloudWise rate card from config/abesRates.js.
 */
const RATES = require("../config/abesRates");

function validateCostInput(input = {}) {
  const errors = [];
  const instances = Number(input.instances ?? 1);
  const storageGB = Number(input.storageGB ?? 0);
  const bandwidthGB = Number(input.bandwidthGB ?? 0);
  const users = Number(input.users ?? 1);
  const vmSize = input.vmSize || "medium";

  if (!Number.isFinite(instances) || instances < 1) {
    errors.push("instances must be a number >= 1");
  }
  if (!Number.isFinite(storageGB) || storageGB < 0) {
    errors.push("storageGB must be a number >= 0");
  }
  if (!Number.isFinite(bandwidthGB) || bandwidthGB < 0) {
    errors.push("bandwidthGB must be a number >= 0");
  }
  if (!Number.isFinite(users) || users < 1) {
    errors.push("users must be a number >= 1");
  }
  if (!["small", "medium", "large"].includes(vmSize)) {
    errors.push("vmSize must be one of: small, medium, large");
  }

  return { valid: errors.length === 0, errors };
}

function round2(n) {
  return Math.round(n * 100) / 100;
}

function calculateMonthlyCost(input = {}) {
  const validation = validateCostInput(input);
  if (!validation.valid) {
    return { status: "invalid_input", errors: validation.errors };
  }

  const instances = Number(input.instances ?? 1);
  const storageGB = Number(input.storageGB ?? 0);
  const bandwidthGB = Number(input.bandwidthGB ?? 0);
  const users = Number(input.users ?? 1);
  const vmSize = input.vmSize || "medium";
  const hours = RATES.hoursPerMonth;

  const storageCost = round2(storageGB * RATES.storagePerGbMonth);
  const transferCost = round2(bandwidthGB * RATES.dataTransferOutPerGb);

  const iaasHourly = RATES.iaas[vmSize].hourlyRate;
  const iaasOnDemandCompute = round2(instances * iaasHourly * hours);
  const iaasReservedCompute = round2(
    instances * iaasHourly * hours * (1 - RATES.iaas.reservedDiscount)
  );
  const paasCompute = round2(instances * RATES.paas.hourlyRate * hours);
  const saasCompute = round2(users * RATES.saas.perUserPerMonth);
  const onPremCompute = round2(
    RATES.onPremise.oneTimeCapex / RATES.onPremise.amortizationMonths +
      RATES.onPremise.monthlyPowerAndUpkeep
  );

  const models = {
    iaasOnDemand: {
      compute: iaasOnDemandCompute,
      storage: storageCost,
      transfer: transferCost,
      total: round2(iaasOnDemandCompute + storageCost + transferCost),
    },
    iaasReserved: {
      compute: iaasReservedCompute,
      storage: storageCost,
      transfer: transferCost,
      total: round2(iaasReservedCompute + storageCost + transferCost),
    },
    paas: {
      compute: paasCompute,
      storage: storageCost,
      transfer: transferCost,
      total: round2(paasCompute + storageCost + transferCost),
    },
    saas: {
      compute: saasCompute,
      storage: 0,
      transfer: 0,
      total: saasCompute,
    },
    onPremise: {
      compute: onPremCompute,
      storage: 0,
      transfer: 0,
      total: onPremCompute,
    },
  };

  const ranked = Object.entries(models).sort((a, b) => a[1].total - b[1].total);

  return {
    status: "ok",
    currency: RATES.currency,
    currencySymbol: RATES.currencySymbol,
    variantNumber: input.variantNumber ?? RATES.personalVariant,
    vmSize,
    models,
    cheapestOption: {
      model: ranked[0][0],
      total: ranked[0][1].total,
    },
  };
}

module.exports = {
  validateCostInput,
  calculateMonthlyCost,
};
