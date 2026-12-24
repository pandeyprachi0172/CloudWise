// Main frontend controller for CloudWise (Sample Data Mode)
const PAGE_TITLES = {
  dashboard: "Dashboard Overview",
  "service-advisor": "Service Model Advisor",
  "deployment-advisor": "Deployment Model Advisor",
  "cost-calculator": "Monthly Cost Calculator",
  autoscaling: "24-Hour Auto-Scaling Simulator",
  analytics: "Cloud Cost & Model Analytics",
  scenarios: "Saved Scenarios (Neon PostgreSQL)",
  "how-we-decide": "How We Decide",
};

// Navigation & Mobile Drawer
const sidebar = document.getElementById("sidebar");
const navItems = document.querySelectorAll(".nav-item");
const pages = document.querySelectorAll(".page");
const pageTitle = document.getElementById("pageTitle");

function switchPage(pageId) {
  navItems.forEach((btn) => btn.classList.toggle("active", btn.dataset.page === pageId));
  pages.forEach((sec) => sec.classList.toggle("active", sec.id === `page-${pageId}`));
  pageTitle.textContent = PAGE_TITLES[pageId] || "CloudWise";
  sidebar.classList.remove("open");

  if (pageId === "analytics") {
    renderAnalyticsCharts();
  }
  if (pageId === "scenarios") {
    loadSavedScenarios();
  }
}

navItems.forEach((btn) => {
  btn.addEventListener("click", () => switchPage(btn.dataset.page));
});

document.querySelectorAll("[data-goto]").forEach((btn) => {
  btn.addEventListener("click", () => switchPage(btn.dataset.goto));
});

document.getElementById("menuBtn").addEventListener("click", () => sidebar.classList.add("open"));
document.getElementById("closeSidebarBtn").addEventListener("click", () => sidebar.classList.remove("open"));

// Helper for backend API calls with loading state
async function postJson(url, payload, submitBtn) {
  const originalText = submitBtn ? submitBtn.textContent : "";
  if (submitBtn) {
    submitBtn.disabled = true;
    submitBtn.textContent = "Loading...";
  }
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const contentType = res.headers.get("content-type") || "";
    const data = contentType.includes("application/json")
      ? await res.json()
      : { message: `Server returned non-JSON response (${res.status}). Restart server if needed.` };
    if (!res.ok) {
      throw new Error((data.errors && data.errors.join(", ")) || data.message || "Request failed");
    }
    return data;
  } finally {
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.textContent = originalText;
    }
  }
}

// 1. Service Model Advisor
document.getElementById("serviceForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const btn = e.target.querySelector('button[type="submit"]');
  const control = document.getElementById("svcControl").value;
  const team = document.getElementById("svcTeam").value;
  const useCase = document.getElementById("svcUseCase").value;

  const managementPreference = team === "large" ? "full" : team === "none" ? "none" : "minimal";
  const appDev = useCase === "custom-infra" ? "custom-infra" : useCase === "business-tool" ? "ready-software" : "build-app";

  try {
    const data = await postJson(
      "/api/advisor/service",
      { control, managementPreference, appDev },
      btn
    );
    document.getElementById("svcBadge").textContent = data.model;
    document.getElementById("svcSummary").textContent = data.explanation;
    document.getElementById("svcReasons").innerHTML = (data.reasons || [])
      .map((r) => `<li>${r}</li>`)
      .join("");
    document.getElementById("dashService").textContent = data.model;
  } catch (err) {
    document.getElementById("svcSummary").textContent = `Error: ${err.message}`;
  }
});

// 2. Deployment Model Advisor
document.getElementById("deploymentForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const btn = e.target.querySelector('button[type="submit"]');
  const depSens = document.getElementById("depSensitivity").value;
  const depBudget = document.getElementById("depBudget").value;
  const depScale = document.getElementById("depScale").value;

  const security = depSens === "high" ? "high" : depSens === "mixed" ? "medium" : "low";
  const privacy = depSens === "shared" ? "shared-org" : depSens === "high" ? "strict" : "standard";
  const budget = depBudget === "high" ? "high" : depBudget === "balanced" ? "medium" : "low";
  const scalability = depScale === "elastic" ? "high" : "low";

  try {
    const data = await postJson(
      "/api/advisor/deployment",
      { security, privacy, budget, scalability },
      btn
    );
    document.getElementById("depBadge").textContent = data.model;
    document.getElementById("depSummary").textContent = data.explanation;
    document.getElementById("depReasons").innerHTML = (data.reasons || [])
      .map((r) => `<li>${r}</li>`)
      .join("");
    document.getElementById("dashDeployment").textContent = data.model;
  } catch (err) {
    document.getElementById("depSummary").textContent = `Error: ${err.message}`;
  }
});

// 3. Official ABES Cost Calculator (INR ₹)
let latestWorkloadInputs = {};
let latestCostResult = {};
let latestScalingResult = {};

async function calculateOfficialCost(submitBtn) {
  const payload = {
    users: Number(document.getElementById("calcUsers").value) || 1,
    vmSize: document.getElementById("calcVmSize").value || "medium",
    instances: Number(document.getElementById("calcInstances").value) || 1,
    storageGB: Number(document.getElementById("calcStorage").value) || 0,
    bandwidthGB: Number(document.getElementById("calcBandwidth").value) || 0,
    osControl: document.getElementById("calcOsControl").value === "yes",
    campusData: document.getElementById("calcCampusData").value === "yes",
  };
  latestWorkloadInputs = payload;

  try {
    const data = await postJson("/api/cost/calculate", payload, submitBtn);
    latestCostResult = data;
    const m = data.models;
    const fmt = (n) => `₹${Number(n).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

    document.getElementById("bkCompute").textContent = fmt(m.iaasOnDemand.compute);
    document.getElementById("bkStorage").textContent = fmt(m.iaasOnDemand.storage);
    document.getElementById("bkBandwidth").textContent = fmt(m.iaasOnDemand.transfer);
    document.getElementById("calcCheapestModel").textContent = data.cheapestOption.model;
    document.getElementById("calcTotal").textContent = fmt(data.cheapestOption.total);
    document.getElementById("dashCost").textContent = fmt(data.cheapestOption.total);

    document.getElementById("calcModelComparison").innerHTML = `
      <div class="breakdown-row"><span>On-Demand IaaS</span><strong>${fmt(m.iaasOnDemand.total)}</strong></div>
      <div class="breakdown-row"><span>Reserved IaaS (40% off)</span><strong>${fmt(m.iaasReserved.total)}</strong></div>
      <div class="breakdown-row"><span>PaaS</span><strong>${fmt(m.paas.total)}</strong></div>
      <div class="breakdown-row"><span>SaaS</span><strong>${fmt(m.saas.total)}</strong></div>
      <div class="breakdown-row"><span>On-Premise</span><strong>${fmt(m.onPremise.total)}</strong></div>
    `;

    renderCostChart(m);
    renderDashboardChart(m.iaasOnDemand.compute, m.iaasOnDemand.storage, m.iaasOnDemand.transfer);
  } catch (err) {
    document.getElementById("calcTotal").textContent = `Error: ${err.message}`;
  }
}

document.getElementById("costForm").addEventListener("submit", (e) => {
  e.preventDefault();
  calculateOfficialCost(e.target.querySelector('button[type="submit"]'));
});

// 4. 24-Hour Auto-Scaling Simulator (Official ABES Rules)
function parseCustomTraffic() {
  const raw = (document.getElementById("customTrafficInput")?.value || "").trim();
  if (!raw) return null;
  const parts = raw.split(",").map((s) => Number(s.trim()));
  if (parts.length !== 24 || parts.some((n) => !Number.isFinite(n) || n < 0)) {
    throw new Error("Please enter exactly 24 non-negative numbers separated by commas.");
  }
  return parts;
}

document.getElementById("scalePattern")?.addEventListener("change", () => {
  const el = document.getElementById("customTrafficInput");
  if (el) el.value = "";
  runScalingSimulation();
});

async function runScalingSimulation(submitBtn) {
  const errEl = document.getElementById("trafficError");
  if (errEl) errEl.textContent = "";

  let customTraffic = null;
  try {
    customTraffic = parseCustomTraffic();
  } catch (err) {
    if (errEl) errEl.textContent = err.message;
    return;
  }

  const payload = {
    pattern: document.getElementById("scalePattern").value,
    instanceCapacity: Number(document.getElementById("scaleCapacity").value) || 200,
  };
  if (customTraffic) payload.customTraffic = customTraffic;

  try {
    const data = await postJson("/api/scaling/simulate", payload, submitBtn);
    latestScalingResult = { summary: data.summary, hourly: data.hourly };
    latestWorkloadInputs.customTraffic = data.hourly.map((x) => x.traffic);

    const customInput = document.getElementById("customTrafficInput");
    if (customInput && !customInput.value.trim()) {
      customInput.value = latestWorkloadInputs.customTraffic.join(", ");
    }

    const fmt = (n) => `₹${Number(n).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    const breachHours = data.hourly.filter((x) => x.slaBreach).map((x) => x.hour);

    document.getElementById("simMin").textContent = data.summary.minInstances;
    document.getElementById("simPeak").textContent = data.summary.peakRequiredInstances;
    document.getElementById("simWaste").textContent = `${data.summary.overProvisioningWastePct}%`;
    document.getElementById("simCost").textContent = fmt(data.summary.moneySaved);
    document.getElementById("simHours").textContent = data.summary.slaBreachHours;
    document.getElementById("simBreachList").textContent =
      breachHours.length > 0 ? breachHours.join(", ") : "None";
    document.getElementById("dashInstances").textContent = data.summary.peakRequiredInstances;

    renderScalingChart(
      data.hourly.map((x) => x.hour),
      data.hourly.map((x) => x.traffic),
      data.hourly.map((x) => x.activeInstances),
      data.summary.peakRequiredInstances
    );
  } catch (err) {
    if (errEl) errEl.textContent = err.message;
  }
}

document.getElementById("scalingForm").addEventListener("submit", (e) => {
  e.preventDefault();
  runScalingSimulation(e.target.querySelector('button[type="submit"]'));
});

// Initialize default views from backend APIs on load
calculateOfficialCost();
runScalingSimulation();
renderAnalyticsCharts();

// 5. Saved Scenarios (Neon PostgreSQL)
async function loadSavedScenarios() {
  const listEl = document.getElementById("savedScenariosList");
  if (!listEl) return;
  listEl.innerHTML = '<p class="muted">Loading saved scenarios...</p>';
  try {
    const res = await fetch("/api/scenarios");
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || "Failed to load scenarios");
    if (!data.scenarios || data.scenarios.length === 0) {
      listEl.innerHTML = '<p class="muted">No scenarios saved yet.</p>';
      return;
    }
    const optionsHtml = data.scenarios
      .map((s) => `<option value="${s.id}">${s.name} (#${s.id})</option>`)
      .join("");
    const selA = document.getElementById("compareScenarioA");
    const selB = document.getElementById("compareScenarioB");
    if (selA) selA.innerHTML = optionsHtml;
    if (selB) {
      selB.innerHTML = optionsHtml;
      if (data.scenarios.length > 1) selB.selectedIndex = 1;
    }

    listEl.innerHTML = data.scenarios
      .map(
        (s) => `
        <div class="breakdown-row" style="align-items:center; gap:0.5rem;">
          <div>
            <strong>${s.name}</strong>
            <div class="kpi-sub">${new Date(s.created_at).toLocaleString()}</div>
          </div>
          <button type="button" class="btn btn-secondary" onclick="openScenarioById(${s.id})">Open</button>
        </div>`
      )
      .join("");
  } catch (err) {
    listEl.innerHTML = `<p class="muted">Error: ${err.message}</p>`;
  }
}

async function openScenarioById(id) {
  const hint = document.getElementById("scenarioDetailHint");
  const body = document.getElementById("scenarioDetailBody");
  const content = document.getElementById("detailContent");
  const shareUrlEl = document.getElementById("detailShareUrl");

  hint.textContent = "Loading scenario details...";
  body.style.display = "none";

  try {
    const res = await fetch(`/api/scenarios/${id}`);
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || "Failed to fetch scenario");

    const s = data.scenario;
    const sharePath = s.shareableUrl || `/scenario/${s.id}`;
    const fullShareUrl = `${window.location.origin}${sharePath}`;
    shareUrlEl.textContent = fullShareUrl;
    shareUrlEl.href = sharePath;
    hint.textContent = `${s.name} (Variant ${s.variant_number})`;

    const models = s.cost_breakdown?.models;
    const costHtml = models
      ? `On-Demand IaaS: ₹${models.iaasOnDemand.total} (Compute ₹${models.iaasOnDemand.compute}, Storage ₹${models.iaasOnDemand.storage}, Transfer ₹${models.iaasOnDemand.transfer}) | Reserved IaaS: ₹${models.iaasReserved.total} | PaaS: ₹${models.paas.total} | SaaS: ₹${models.saas.total} | On-Premise: ₹${models.onPremise.total}`
      : JSON.stringify(s.cost_breakdown);

    const hourlyArr = Array.isArray(s.scaling_results?.hourly) ? s.scaling_results.hourly : [];
    const scalingHtml = s.scaling_results?.summary
      ? `Peak: ${s.scaling_results.summary.peakRequiredInstances ?? "-"} | Saved: ₹${s.scaling_results.summary.moneySaved ?? "-"} | SLA Breaches: ${s.scaling_results.summary.slaBreachHours ?? "-"} | Hourly entries: ${hourlyArr.length}`
      : JSON.stringify(s.scaling_results);

    content.innerHTML = `
      <div><strong>Service Recommendation:</strong> ${s.service_recommendation?.model || "-"}</div>
      <div><strong>Deployment Recommendation:</strong> ${s.deployment_recommendation?.model || "-"}</div>
      <div><strong>Workload Inputs:</strong> <code>${JSON.stringify(s.workload_inputs)}</code></div>
      <div><strong>Cost Breakdown:</strong> ${costHtml}</div>
      <div><strong>Scaling Results:</strong> ${scalingHtml}</div>
    `;
    body.style.display = "block";

    // Restore saved inputs & 24-hr scaling chart if present
    const w = s.workload_inputs || {};
    if (w.users) document.getElementById("calcUsers").value = w.users;
    if (w.vmSize) document.getElementById("calcVmSize").value = w.vmSize;
    if (w.instances) document.getElementById("calcInstances").value = w.instances;
    if (w.storageGB !== undefined) document.getElementById("calcStorage").value = w.storageGB;
    if (w.bandwidthGB !== undefined) document.getElementById("calcBandwidth").value = w.bandwidthGB;
    if (Array.isArray(w.customTraffic) && w.customTraffic.length === 24) {
      const ci = document.getElementById("customTrafficInput");
      if (ci) ci.value = w.customTraffic.join(", ");
    }
    if (hourlyArr.length === 24) {
      renderScalingChart(
        hourlyArr.map((x) => x.hour),
        hourlyArr.map((x) => x.traffic),
        hourlyArr.map((x) => x.activeInstances),
        s.scaling_results?.summary?.peakRequiredInstances ?? null
      );
    }
  } catch (err) {
    hint.textContent = `Error: ${err.message}`;
  }
}

document.getElementById("compareScenariosBtn")?.addEventListener("click", async () => {
  const idA = document.getElementById("compareScenarioA")?.value;
  const idB = document.getElementById("compareScenarioB")?.value;
  const out = document.getElementById("comparisonResult");
  if (!idA || !idB || !out) return;

  out.innerHTML = '<p class="muted">Loading comparison...</p>';
  try {
    const [resA, resB] = await Promise.all([
      fetch(`/api/scenarios/${idA}`).then((r) => r.json()),
      fetch(`/api/scenarios/${idB}`).then((r) => r.json()),
    ]);
    const a = resA.scenario;
    const b = resB.scenario;
    const getTotal = (s, key) =>
      s?.cost_breakdown?.models?.[key]?.total !== undefined
        ? `₹${s.cost_breakdown.models[key].total}`
        : s?.cost_breakdown?.total || "-";

    out.innerHTML = `
      <table style="width:100%; border-collapse:collapse; font-size:0.9rem;">
        <thead>
          <tr style="border-bottom:2px solid #e2e8f0; text-align:left;">
            <th style="padding:0.5rem;">Metric</th>
            <th style="padding:0.5rem;">${a.name}</th>
            <th style="padding:0.5rem;">${b.name}</th>
          </tr>
        </thead>
        <tbody>
          <tr><td style="padding:0.4rem;">Service Model</td><td>${a.service_recommendation?.model || "-"}</td><td>${b.service_recommendation?.model || "-"}</td></tr>
          <tr><td style="padding:0.4rem;">Deployment Model</td><td>${a.deployment_recommendation?.model || "-"}</td><td>${b.deployment_recommendation?.model || "-"}</td></tr>
          <tr><td style="padding:0.4rem;">On-Demand IaaS</td><td>${getTotal(a, "iaasOnDemand")}</td><td>${getTotal(b, "iaasOnDemand")}</td></tr>
          <tr><td style="padding:0.4rem;">Reserved IaaS</td><td>${getTotal(a, "iaasReserved")}</td><td>${getTotal(b, "iaasReserved")}</td></tr>
          <tr><td style="padding:0.4rem;">PaaS</td><td>${getTotal(a, "paas")}</td><td>${getTotal(b, "paas")}</td></tr>
          <tr><td style="padding:0.4rem;">SaaS</td><td>${getTotal(a, "saas")}</td><td>${getTotal(b, "saas")}</td></tr>
          <tr><td style="padding:0.4rem;">On-Premise</td><td>${getTotal(a, "onPremise")}</td><td>${getTotal(b, "onPremise")}</td></tr>
          <tr><td style="padding:0.4rem;">SLA Breach Hours</td><td>${a.scaling_results?.summary?.slaBreachHours ?? a.scaling_results?.slaBreachHours ?? "-"}</td><td>${b.scaling_results?.summary?.slaBreachHours ?? b.scaling_results?.slaBreachHours ?? "-"}</td></tr>
        </tbody>
      </table>
    `;
  } catch (err) {
    out.innerHTML = `<p class="muted">Error comparing scenarios: ${err.message}</p>`;
  }
});

document.getElementById("copyScenarioLinkBtn")?.addEventListener("click", async () => {
  const url = document.getElementById("detailShareUrl").textContent;
  try {
    await navigator.clipboard.writeText(url);
    document.getElementById("copyScenarioLinkBtn").textContent = "Copied!";
    setTimeout(() => {
      document.getElementById("copyScenarioLinkBtn").textContent = "Copy Link";
    }, 1500);
  } catch {
    // Fallback if clipboard API is restricted
    prompt("Copy shareable scenario URL:", url);
  }
});

document.getElementById("saveScenarioForm")?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const btn = e.target.querySelector('button[type="submit"]');
  const statusEl = document.getElementById("scenarioStatus");
  const name = document.getElementById("scenarioName").value.trim();

  const payload = {
    name,
    workloadInputs: latestWorkloadInputs,
    serviceRecommendation: { model: document.getElementById("dashService").textContent },
    deploymentRecommendation: { model: document.getElementById("dashDeployment").textContent },
    costBreakdown: latestCostResult,
    scalingResults: latestScalingResult,
  };

  statusEl.textContent = "Saving scenario to Neon...";
  try {
    const data = await postJson("/api/scenarios", payload, btn);
    statusEl.textContent = `Saved! Shareable URL: ${data.scenario.shareableUrl}`;
    document.getElementById("scenarioName").value = "";
    await loadSavedScenarios();
    await openScenarioById(data.scenario.id);
  } catch (err) {
    statusEl.textContent = `Error: ${err.message}`;
  }
});

// Auto-open scenario if visited via /scenario/:id
const scenarioMatch = window.location.pathname.match(/^\/scenario\/(\d+)$/);
if (scenarioMatch) {
  switchPage("scenarios");
  openScenarioById(scenarioMatch[1]);
}
