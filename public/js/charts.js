// Chart.js helper module for CloudWise (uses sample data until backend integration)
const chartInstances = {};

function createOrUpdateChart(id, config) {
  const ctx = document.getElementById(id);
  if (!ctx) return;

  if (chartInstances[id]) {
    chartInstances[id].destroy();
  }
  chartInstances[id] = new Chart(ctx, config);
}

function renderDashboardChart(compute = 110, storage = 13, bandwidth = 25) {
  createOrUpdateChart("dashboardChart", {
    type: "doughnut",
    data: {
      labels: ["Compute", "Storage", "Bandwidth"],
      datasets: [
        {
          data: [compute, storage, bandwidth],
          backgroundColor: ["#1d4ed8", "#3b82f6", "#93c5fd"],
          borderWidth: 0,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { position: "bottom" } },
    },
  });
}

function renderCostChart(models) {
  createOrUpdateChart("costChart", {
    type: "bar",
    data: {
      labels: ["On-Demand IaaS", "Reserved IaaS", "PaaS", "SaaS", "On-Premise"],
      datasets: [
        {
          label: "Monthly Cost (₹)",
          data: [
            models.iaasOnDemand.total,
            models.iaasReserved.total,
            models.paas.total,
            models.saas.total,
            models.onPremise.total,
          ],
          backgroundColor: ["#0a192f", "#1e40af", "#1d4ed8", "#3b82f6", "#60a5fa"],
          borderRadius: 6,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: { y: { beginAtZero: true } },
    },
  });
}

function renderScalingChart(hours, traffic, instances, fixedPeak = null) {
  const datasets = [
    {
      label: "Traffic (Req/sec)",
      data: traffic,
      borderColor: "#2563eb",
      backgroundColor: "rgba(37, 99, 235, 0.1)",
      yAxisID: "y",
      tension: 0.35,
      fill: true,
    },
    {
      label: "Dynamic Instances",
      data: instances,
      borderColor: "#0a192f",
      backgroundColor: "#0a192f",
      yAxisID: "y1",
      stepped: true,
    },
  ];
  if (fixedPeak !== null) {
    datasets.push({
      label: "Fixed Peak Provisioning",
      data: hours.map(() => fixedPeak),
      borderColor: "#dc2626",
      borderDash: [6, 4],
      yAxisID: "y1",
      pointRadius: 0,
    });
  }

  createOrUpdateChart("scalingChart", {
    type: "line",
    data: {
      labels: hours,
      datasets,
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        y: { type: "linear", position: "left", beginAtZero: true, title: { display: true, text: "Requests / sec" } },
        y1: { type: "linear", position: "right", beginAtZero: true, grid: { drawOnChartArea: false }, title: { display: true, text: "Instances" } },
      },
    },
  });
}

function renderAnalyticsCharts() {
  createOrUpdateChart("analyticsModelChart", {
    type: "bar",
    data: {
      labels: ["IaaS", "PaaS", "SaaS"],
      datasets: [
        {
          label: "Sample Monthly Cost ($)",
          data: [125, 148, 190],
          backgroundColor: ["#0a192f", "#1d4ed8", "#60a5fa"],
          borderRadius: 6,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: { y: { beginAtZero: true } },
    },
  });

  createOrUpdateChart("analyticsDeployChart", {
    type: "bar",
    data: {
      labels: ["Public", "Hybrid", "Community", "Private"],
      datasets: [
        {
          label: "Relative Cost Index (Sample)",
          data: [40, 65, 70, 95],
          backgroundColor: ["#3b82f6", "#1d4ed8", "#1e40af", "#0a192f"],
          borderRadius: 6,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: { y: { beginAtZero: true, max: 100 } },
    },
  });
}
