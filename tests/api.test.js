const assert = require("assert");
const http = require("http");
const app = require("../server");

function request(server, method, path, body = null) {
  return new Promise((resolve, reject) => {
    const addr = server.address();
    const data = body !== null ? JSON.stringify(body) : null;
    const req = http.request(
      {
        hostname: "127.0.0.1",
        port: addr.port,
        path,
        method,
        headers: data
          ? {
              "Content-Type": "application/json",
              "Content-Length": Buffer.byteLength(data),
            }
          : {},
      },
      (res) => {
        let raw = "";
        res.on("data", (chunk) => (raw += chunk));
        res.on("end", () => {
          try {
            resolve({ status: res.statusCode, body: JSON.parse(raw) });
          } catch {
            resolve({ status: res.statusCode, body: raw });
          }
        });
      }
    );
    req.on("error", reject);
    if (data) req.write(data);
    req.end();
  });
}

async function runTests() {
  const server = app.listen(0);
  try {
    // 1. GET /health
    const health = await request(server, "GET", "/health");
    assert.strictEqual(health.status, 200);
    assert.strictEqual(health.body.status, "healthy");
    assert.strictEqual(health.body.application, "CloudWise");
    assert.strictEqual(health.body.roll_no, "2500320100827");
    assert.strictEqual(health.body.problem, "CloudWise");
    assert.ok(typeof health.body.commit === "string" && health.body.commit.length > 0);
    assert.ok(health.body.timestamp);

    // 2. POST /api/advisor/service (valid & invalid)
    const svcOk = await request(server, "POST", "/api/advisor/service", {
      control: "medium",
      managementPreference: "minimal",
    });
    assert.strictEqual(svcOk.status, 200);
    assert.strictEqual(svcOk.body.model, "PaaS");

    const svcBad = await request(server, "POST", "/api/advisor/service", {
      control: "invalid",
    });
    assert.strictEqual(svcBad.status, 400);
    assert.strictEqual(svcBad.body.status, "invalid_input");

    // 3. POST /api/advisor/deployment (valid & invalid)
    const depOk = await request(server, "POST", "/api/advisor/deployment", {
      security: "low",
      budget: "low",
      scalability: "high",
    });
    assert.strictEqual(depOk.status, 200);
    assert.strictEqual(depOk.body.model, "Public Cloud");

    const depBad = await request(server, "POST", "/api/advisor/deployment", {
      security: "invalid",
    });
    assert.strictEqual(depBad.status, 400);

    // 4. POST /api/cost/calculate (official ABES rate card + variant 27)
    const costOk = await request(server, "POST", "/api/cost/calculate", {
      instances: 1,
      vmSize: "medium",
      storageGB: 100,
      bandwidthGB: 50,
      users: 10,
    });
    assert.strictEqual(costOk.status, 200);
    assert.strictEqual(costOk.body.status, "ok");
    assert.strictEqual(costOk.body.variantNumber, 27);
    assert.strictEqual(costOk.body.models.iaasOnDemand.total, 6210);

    const costBad = await request(server, "POST", "/api/cost/calculate", {
      instances: 0,
    });
    assert.strictEqual(costBad.status, 400);
    assert.strictEqual(costBad.body.status, "invalid_input");

    // 5. POST /api/scaling/simulate (valid & invalid)
    const simOk = await request(server, "POST", "/api/scaling/simulate", {
      instanceCapacity: 200,
      hourlyRate: 8,
      pattern: "business",
    });
    assert.strictEqual(simOk.status, 200);
    assert.strictEqual(simOk.body.status, "ok");
    assert.strictEqual(simOk.body.hourly.length, 24);

    const simBad = await request(server, "POST", "/api/scaling/simulate", {
      minInstances: 0,
    });
    assert.strictEqual(simBad.status, 400);

    // 6. POST /api/estimate (full cost breakdown + recommendation + scaling)
    const estOk = await request(server, "POST", "/api/estimate", {
      instances: 1,
      vmSize: "medium",
      storageGB: 100,
      bandwidthGB: 50,
      users: 10,
    });
    assert.strictEqual(estOk.status, 200);
    assert.strictEqual(estOk.body.status, "ok");
    assert.strictEqual(estOk.body.variantNumber, 27);
    assert.ok(estOk.body.costBreakdown.models.iaasOnDemand);
    assert.ok(estOk.body.recommendation.service);
    assert.ok(estOk.body.scalingComparison);

    console.log("All 9 backend API integration tests passed!");
  } finally {
    server.close();
  }
}

runTests().catch((err) => {
  console.error(err);
  process.exit(1);
});

