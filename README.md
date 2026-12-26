# CloudWise – Smart Cloud Service & Cost Advisor

**Summary:** Smart cloud service advisor, 5-model INR cost calculator, and 24-hour auto-scaling simulator.

- **Student Name:** Prachi Pandey
- **University Roll Number:** `2500320100827`
- **Problem Chosen:** `CloudWise` (Problem 2, Variant `27`)
- **Live Demo:** https://cloudwise-fo0r.onrender.com
- **Health Endpoint:** https://cloudwise-fo0r.onrender.com/health
- **GitHub Repository:** https://github.com/pandeyprachi0172/CloudWise
- **Demo Video:** https://youtu.be/myE5CW010uI
- **System Architecture:** [View Architecture](architecture.png)

---

## Table of Contents
1. [Problem Statement & Objectives](#problem-statement--objectives)
2. [Key Features](#key-features)
3. [Technology Stack](#technology-stack)
4. [System Architecture](#system-architecture)
5. [Service & Deployment Advisor Logic](#service--deployment-advisor-logic)
6. [Official ABES Cloud Rate Card & Cost Methodology](#official-abes-cloud-rate-card--cost-methodology)
7. [24-Hour Auto-Scaling Methodology](#24-hour-auto-scaling-methodology)
8. [Neon PostgreSQL Database](#neon-postgresql-database)
9. [Local Setup & Environment Variables](#local-setup--environment-variables)
10. [API Documentation](#api-documentation)
11. [Testing](#testing)
12. [Screenshots](#screenshots)
13. [Free-Tier Deployment Guide](#free-tier-deployment-guide)
14. [Scaling Considerations for 800 Users](#scaling-considerations-for-800-users)
15. [Limitations & Future Improvements](#limitations--future-improvements)
16. [AI Assistance](#ai-assistance)
17. [Copyright](#copyright)

---

## Problem Statement & Objectives
CloudWise helps a startup (such as one from the ABES incubation cell) decide how to run its workload on the cloud by:
- Recommending a **Service Model** (`IaaS`, `PaaS`, `SaaS`) and **Deployment Model** (`Public`, `Private`, `Hybrid`, `Community`).
- Comparing monthly costs across **5 models** in **INR (`₹`)** using the official fictional ABES Cloud rate card.
- Simulating **24-hour elastic auto-scaling** with target utilization, minimum instances, and scale-up delay.
- Persisting and sharing scenarios in **Neon PostgreSQL** with side-by-side comparison.

---

## Key Features
- **Service & Deployment Model Advisors:** Transparent rule-based scoring with explanations, advantages, limitations, and alternatives.
- **How We Decide Page:** Documents the exact scoring rules from `services/advisorService.js`.
- **5-Model Monthly Cost Calculator (INR):** Compares On-Demand IaaS, Reserved IaaS, PaaS, SaaS, and On-Premise with separate compute, storage, and data transfer costs.
- **24-Hour Auto-Scaling Simulator:** Supports `College ERP`, `Food Delivery`, `Steady`, `Business`, `Viral`, and custom 24-value traffic curves.
- **Saved Scenarios & Comparison:** Saves full scenarios to Neon PostgreSQL, generates `/scenario/:id` shareable links, restores inputs/charts, and compares any two scenarios side by side.

---

## Technology Stack
- **Frontend:** HTML5, CSS3, Vanilla JavaScript, Chart.js (CDN)
- **Backend:** Node.js, Express.js
- **Database:** Neon PostgreSQL (`pg` + `dotenv`)
- **Testing:** Node.js built-in `assert` and `http` modules

---

## System Architecture

![CloudWise System Architecture](architecture.png)

```mermaid
flowchart LR
    U[Browser UI - HTML/CSS/JS + Chart.js] -->|HTTP / JSON| E[Express.js Server - server.js]
    E --> R[API Routes - routes/api.js]
    R --> C[Controller - controllers/cloudwiseController.js]
    C --> A[advisorService.js]
    C --> M[costCalculator.js]
    C --> S[autoScalingService.js]
    C --> D[scenarioService.js]
    M --> K[config/abesRates.js]
    S --> K
    D --> DB[(Neon PostgreSQL)]
```

---

## Service & Deployment Advisor Logic
Implemented in `services/advisorService.js` and documented on the **How We Decide** page:
- **Service Model (`IaaS`, `PaaS`, `SaaS`):** Scores based on `control` (`high`/`medium`/`low`), `managementPreference` (`full`/`minimal`/`none`), `maintenance`, `appDev`, and `budget`.
- **Deployment Model (`Public`, `Private`, `Hybrid`, `Community`):** Scores based on `sharedCommunity`/`privacy`, `security`, `budget`, `scalability`, and `control`.

---

## Official ABES Cloud Rate Card & Cost Methodology
Centralized in `config/abesRates.js` (30-day month = `720` hours, `personalVariant = 27`):

| Option | Rate | Capacity |
| :--- | :--- | :--- |
| IaaS VM Small | `₹4/hour` | `100 req/s` |
| IaaS VM Medium | `₹8/hour` | `200 req/s` |
| IaaS VM Large | `₹16/hour` | `400 req/s` |
| Reserved IaaS | `40%` off, `720 hours` | Same as on-demand |
| PaaS App Instance | `₹6/hour` | `150 req/s` |
| SaaS Subscription | `₹150/user/month` | Unlimited |
| On-Premise Server | `₹2,40,000 / 36 + ₹3,000/month` | `400 req/s` |
| Storage | `₹2/GB-month` | – |
| Data Transfer Out | `₹5/GB` | – |

---

## 24-Hour Auto-Scaling Methodology
Implemented in `services/autoScalingService.js` using `config/abesRates.js`:
- **Target Utilisation:** `70%` (`0.70`)
- **Minimum Instances:** `1` every hour
- **Scale-Up Delay:** `1 hour` (new instances serve traffic from the next hour)
- **Formula:** `Math.max(1, Math.ceil(rps / (instanceCapacity * 0.70)))`
- **Metrics:** Compares dynamic instance-hours against fixed peak provisioning to compute **Over-Provisioning Waste (%)**, **Money Saved (₹)**, and **SLA Breach Hours**.

---

## Neon PostgreSQL Database
Configured in `config/db.js` using `process.env.DATABASE_URL` (SSL enabled). Table `scenarios` stores:
- `id` (`SERIAL PRIMARY KEY`), `name`, `variant_number` (`27`), `workload_inputs` (`JSONB`), `service_recommendation` (`JSONB`), `deployment_recommendation` (`JSONB`), `cost_breakdown` (`JSONB`), `scaling_results` (`JSONB`), `created_at`.

---

## Local Setup & Environment Variables
1. Clone the repository and install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env` and fill in your Neon connection string:
   ```env
   PORT=3000
   NODE_ENV=development
   CORS_ORIGIN=*
   DATABASE_URL=postgresql://USER:PASSWORD@HOST/DATABASE?sslmode=require
   ```
3. Start the server:
   ```bash
   npm start
   ```
4. Open `http://localhost:3000`.

---

## API Documentation

- `GET /health` → Returns application health, roll number, problem name, and deployed Git commit.
- `POST /api/advisor/service` → Service model recommendation.
- `POST /api/advisor/deployment` → Deployment model recommendation.
- `POST /api/cost/calculate` → Five-model monthly cost breakdown (INR).
- `POST /api/scaling/simulate` → 24-hour auto-scaling simulation.
- `POST /api/estimate` → Combined recommendation, cost breakdown, and scaling summary.
- `POST /api/scenarios` → Save scenario to Neon PostgreSQL.
- `GET /api/scenarios` → List saved scenarios.
- `GET /api/scenarios/:id` → Retrieve a single saved scenario.
---

## Testing
Run all 6 test suites:
```bash
node tests/advisorService.test.js
node tests/costCalculator.test.js
node tests/scalingSimulator.test.js
node tests/autoScalingService.test.js
node tests/api.test.js
node tests/scenarioService.test.js
```

---
## Screenshots

### Dashboard Overview
![CloudWise Dashboard](dashboard.png)

### Cost Calculator
![CloudWise Cost Calculator](cost_calculator.png)

### 24-Hour Auto-Scaling Simulator
![CloudWise Auto Scaling](Auto_scalling.png)

### Saved Scenarios & Side-by-Side Comparison
![CloudWise Saved Scenarios](compare.png)

---

## Free-Tier Deployment Guide
1. **Neon PostgreSQL (Free Tier):** Create a project at Neon, copy `DATABASE_URL` (no credit card required).
2. **Render Web Service (Free Tier):** Connect your public GitHub repo, set Build Command `npm install`, Start Command `npm start`, and add `DATABASE_URL`, `NODE_ENV=production`, and `CORS_ORIGIN=*` in Render Environment Variables.
3. Verify `https://<your-render-url>/health` returns `200 OK`.

---

## Scaling Considerations for 800 Users

CloudWise is designed with a modular backend and database connection pooling to support future scalability. For workloads involving 800 users, additional backend instances, load balancing, and database capacity optimization may be required. Actual performance would need to be verified through load testing.

---

## Limitations & Future Improvements
- **Limitations:** No user authentication; free-tier Render services sleep after 15 minutes of inactivity.
- **Future Improvements:** PDF scenario export, on-premise break-even chart, and mixed Reserved + On-Demand optimization.

---

## AI Assistance

AI tools were used during development for coding assistance, debugging, and improving documentation. All suggested changes were reviewed, tested, and modified as required during the development process.


---

## Copyright

© 2026 Prachi Pandey. All rights reserved.

This project was developed as part of the ABES Cloud Hackathon 2026. Unauthorized copying, redistribution, or commercial use of this project without permission is not permitted.
