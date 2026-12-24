/**
 * Official ABES CloudWise Rate Card & Scaling Rules
 * Centralized configuration — single source of truth.
 */

module.exports = {
  currency: "INR",
  currencySymbol: "₹",
  hoursPerMonth: 720,
  personalVariant: 27,

  iaas: {
    small: { hourlyRate: 4, capacityRps: 100 },
    medium: { hourlyRate: 8, capacityRps: 200 },
    large: { hourlyRate: 16, capacityRps: 400 },
    reservedDiscount: 0.4, // 40% discount, charged for all 720 hours
  },

  paas: {
    hourlyRate: 6,
    capacityRps: 150,
  },

  saas: {
    perUserPerMonth: 150,
  },

  onPremise: {
    oneTimeCapex: 240000,
    amortizationMonths: 36,
    monthlyPowerAndUpkeep: 3000,
  },

  storagePerGbMonth: 2,
  dataTransferOutPerGb: 5,

  scaling: {
    targetUtilization: 0.7, // 70%
    minInstances: 1,
    scaleUpDelayHours: 1,   // New instances serve traffic from the next hour
  },
};
