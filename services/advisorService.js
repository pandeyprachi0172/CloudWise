/**
 * CloudWise Recommendation Engine
 * Transparent, rule-based logic for:
 *  1. Service Model: IaaS | PaaS | SaaS
 *  2. Deployment Model: Public Cloud | Private Cloud | Hybrid Cloud | Community Cloud
 */

const VALID_LEVELS = ["low", "medium", "high"];
const VALID_MGMT = ["none", "minimal", "full"];

const SERVICE_DETAILS = {
  IaaS: {
    advantages: [
      "Full control over OS, networking, and virtual machines",
      "Supports custom architectures and legacy app migrations",
      "Flexible scaling of raw compute and storage",
    ],
    limitations: [
      "Highest operational and patching responsibility",
      "Requires skilled DevOps or sysadmin expertise",
    ],
  },
  PaaS: {
    advantages: [
      "Managed runtime, OS patching, and built-in scaling",
      "Faster development and deployment for web apps & APIs",
      "Lower operational overhead than IaaS",
    ],
    limitations: [
      "Less control over underlying OS and hardware",
      "Potential vendor lock-in to platform runtimes",
    ],
  },
  SaaS: {
    advantages: [
      "Zero infrastructure or server maintenance",
      "Immediate access from any browser with predictable pricing",
      "Automatic updates and vendor-managed security",
    ],
    limitations: [
      "Minimal customization of underlying software",
      "Data and uptime depend on the SaaS provider",
    ],
  },
};

const DEPLOYMENT_DETAILS = {
  "Public Cloud": {
    advantages: [
      "Pay-as-you-go pricing with zero upfront hardware cost",
      "Instant global scalability for traffic spikes",
      "Managed physical security and high availability",
    ],
    limitations: [
      "Shared multi-tenant infrastructure",
      "Less granular control over physical hardware",
    ],
  },
  "Private Cloud": {
    advantages: [
      "Dedicated single-tenant hardware for strict compliance",
      "Maximum control over security, networking, and data",
      "Consistent performance for steady workloads",
    ],
    limitations: [
      "High upfront and ongoing maintenance cost",
      "Limited elasticity compared to Public Cloud",
    ],
  },
  "Hybrid Cloud": {
    advantages: [
      "Keeps sensitive data private while scaling public workloads",
      "Protects existing on-premises investments",
      "Supports cloud bursting during peak demand",
    ],
    limitations: [
      "Higher networking and integration complexity",
      "Requires managing policies across two environments",
    ],
  },
  "Community Cloud": {
    advantages: [
      "Shared infrastructure cost across partner organizations",
      "Tailored to common industry or regulatory standards",
      "Better collaboration for universities, healthcare, or gov",
    ],
    limitations: [
      "Shared governance and resource allocation",
      "Higher cost than Public Cloud",
    ],
  },
};

function validateServiceInput(input = {}) {
  const errors = [];
  if (input.control && !VALID_LEVELS.includes(input.control)) {
    errors.push("control must be low, medium, or high");
  }
  if (input.budget && !VALID_LEVELS.includes(input.budget)) {
    errors.push("budget must be low, medium, or high");
  }
  if (input.managementPreference && !VALID_MGMT.includes(input.managementPreference)) {
    errors.push("managementPreference must be none, minimal, or full");
  }
  return { valid: errors.length === 0, errors };
}

function validateDeploymentInput(input = {}) {
  const errors = [];
  if (input.security && !VALID_LEVELS.includes(input.security)) {
    errors.push("security must be low, medium, or high");
  }
  if (input.budget && !VALID_LEVELS.includes(input.budget)) {
    errors.push("budget must be low, medium, or high");
  }
  if (input.scalability && !VALID_LEVELS.includes(input.scalability)) {
    errors.push("scalability must be low, medium, or high");
  }
  if (input.control && !VALID_LEVELS.includes(input.control)) {
    errors.push("control must be low, medium, or high");
  }
  return { valid: errors.length === 0, errors };
}

function recommendServiceModel(input = {}) {
  const validation = validateServiceInput(input);
  if (!validation.valid) {
    return { status: "invalid_input", errors: validation.errors };
  }

  const control = input.control || "medium";
  const management = input.managementPreference || "minimal";
  const budget = input.budget || "medium";
  const appDev = input.appDev || "build-app";
  const maintenance = input.maintenance || "shared";

  const scores = { IaaS: 0, PaaS: 0, SaaS: 0 };
  const reasons = { IaaS: [], PaaS: [], SaaS: [] };

  if (control === "high") {
    scores.IaaS += 4;
    reasons.IaaS.push("High control over OS, networking, and runtime is required.");
  } else if (control === "medium") {
    scores.PaaS += 4;
    reasons.PaaS.push("Medium control lets developers focus on application code.");
  } else {
    scores.SaaS += 4;
    reasons.SaaS.push("Low control needed; ready-to-use software fits best.");
  }

  if (management === "full" || maintenance === "self") {
    scores.IaaS += 3;
    reasons.IaaS.push("Team is willing to handle server management and OS patching.");
  } else if (management === "minimal" || maintenance === "shared") {
    scores.PaaS += 3;
    reasons.PaaS.push("Shared maintenance with a managed runtime is preferred.");
  } else {
    scores.SaaS += 3;
    reasons.SaaS.push("Provider-managed maintenance with zero server setup preferred.");
  }

  if (appDev === "custom-infra") {
    scores.IaaS += 2;
    reasons.IaaS.push("Custom infrastructure or legacy migration requires VMs.");
  } else if (appDev === "build-app") {
    scores.PaaS += 2;
    reasons.PaaS.push("Building custom web apps/APIs is fastest on PaaS.");
  } else if (appDev === "ready-software") {
    scores.SaaS += 2;
    reasons.SaaS.push("Using off-the-shelf business software avoids custom coding.");
  }

  if (budget === "low" && control === "low") {
    scores.SaaS += 1;
  } else if (budget === "high" && control === "high") {
    scores.IaaS += 1;
  }

  const ranked = ["PaaS", "IaaS", "SaaS"].sort((a, b) => scores[b] - scores[a]);
  const model = ranked[0];
  const alternative = ranked[1];

  const summaries = {
    IaaS: "Infrastructure as a Service (IaaS) is recommended for full control over servers, OS, and custom infrastructure.",
    PaaS: "Platform as a Service (PaaS) is recommended because it balances developer productivity with minimal infrastructure management.",
    SaaS: "Software as a Service (SaaS) is recommended because you prefer ready-to-use software with zero server maintenance.",
  };

  return {
    status: "ok",
    model,
    alternative,
    scoreBreakdown: scores,
    explanation: summaries[model],
    reasons: reasons[model],
    advantages: SERVICE_DETAILS[model].advantages,
    limitations: SERVICE_DETAILS[model].limitations,
  };
}

function recommendDeploymentModel(input = {}) {
  const validation = validateDeploymentInput(input);
  if (!validation.valid) {
    return { status: "invalid_input", errors: validation.errors };
  }

  const security = input.security || "low";
  const privacy = input.privacy || "standard";
  const budget = input.budget || "low";
  const scalability = input.scalability || "high";
  const control = input.control || "low";
  const sharedCommunity = Boolean(input.sharedCommunity) || privacy === "shared-org";

  if (sharedCommunity) {
    return {
      status: "ok",
      model: "Community Cloud",
      alternative: "Hybrid Cloud",
      scoreBreakdown: { "Public Cloud": 0, "Private Cloud": 0, "Hybrid Cloud": 2, "Community Cloud": 10 },
      explanation: "Community Cloud is recommended because partner organizations share common compliance and infrastructure goals.",
      reasons: [
        "Shared infrastructure reduces cost across partner organizations.",
        "Tailored to shared industry, research, or regulatory standards.",
      ],
      advantages: DEPLOYMENT_DETAILS["Community Cloud"].advantages,
      limitations: DEPLOYMENT_DETAILS["Community Cloud"].limitations,
    };
  }

  const scores = { "Public Cloud": 0, "Private Cloud": 0, "Hybrid Cloud": 0 };
  const reasons = { "Public Cloud": [], "Private Cloud": [], "Hybrid Cloud": [] };

  if (security === "high" || privacy === "strict") {
    scores["Private Cloud"] += 4;
    scores["Hybrid Cloud"] += 2;
    reasons["Private Cloud"].push("Strict security and data privacy require isolated single-tenant hardware.");
    reasons["Hybrid Cloud"].push("Sensitive data can stay private while non-sensitive apps run in public cloud.");
  } else if (security === "medium") {
    scores["Hybrid Cloud"] += 4;
    reasons["Hybrid Cloud"].push("Mixed security needs fit a split between private core and public services.");
  } else {
    scores["Public Cloud"] += 4;
    reasons["Public Cloud"].push("Standard security needs are well served by major public cloud providers.");
  }

  if (budget === "low") {
    scores["Public Cloud"] += 3;
    reasons["Public Cloud"].push("Pay-as-you-go pricing avoids upfront hardware capital expenditure.");
  } else if (budget === "high") {
    scores["Private Cloud"] += 3;
    reasons["Private Cloud"].push("Budget supports dedicated private infrastructure.");
  } else {
    scores["Hybrid Cloud"] += 2;
    reasons["Hybrid Cloud"].push("Balanced budget leverages existing on-prem assets alongside cloud.");
  }

  if (scalability === "high") {
    scores["Public Cloud"] += 3;
    scores["Hybrid Cloud"] += 2;
    reasons["Public Cloud"].push("Elastic on-demand scaling handles unpredictable traffic spikes.");
    reasons["Hybrid Cloud"].push("Supports cloud bursting during peak traffic.");
  } else {
    scores["Private Cloud"] += 1;
    reasons["Private Cloud"].push("Steady, predictable workload fits dedicated capacity.");
  }

  if (control === "high") {
    scores["Private Cloud"] += 2;
    reasons["Private Cloud"].push("High infrastructure control is best achieved on dedicated hardware.");
  }

  const ranked = ["Public Cloud", "Hybrid Cloud", "Private Cloud"].sort(
    (a, b) => scores[b] - scores[a]
  );
  const model = ranked[0];
  const alternative = ranked[1];

  const summaries = {
    "Public Cloud": "Public Cloud is recommended for maximum elasticity, fast setup, and pay-as-you-go cost efficiency.",
    "Private Cloud": "Private Cloud is recommended for strict security, data privacy, and dedicated single-tenant control.",
    "Hybrid Cloud": "Hybrid Cloud is recommended to keep sensitive data private while scaling public-facing workloads.",
  };

  return {
    status: "ok",
    model,
    alternative,
    scoreBreakdown: scores,
    explanation: summaries[model],
    reasons: reasons[model],
    advantages: DEPLOYMENT_DETAILS[model].advantages,
    limitations: DEPLOYMENT_DETAILS[model].limitations,
  };
}

function getFullRecommendation(input = {}) {
  return {
    service: recommendServiceModel(input),
    deployment: recommendDeploymentModel(input),
  };
}

module.exports = {
  validateServiceInput,
  validateDeploymentInput,
  recommendServiceModel,
  recommendDeploymentModel,
  getFullRecommendation,
};
