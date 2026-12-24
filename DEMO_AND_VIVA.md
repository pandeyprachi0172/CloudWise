# CloudWise – Demo Script, Viva Q&A & Code Guide

## A. Three-Minute Demonstration Script
1. **Problem (20s):** Startups at the ABES incubation cell often struggle to pick the right cloud service model, deployment model, and budget. CloudWise solves this using the official ABES Cloud rate card in INR.
2. **Advisor (40s):** Open *Service Model Advisor* and *Deployment Advisor*, submit a workload, and show how transparent rule-based scoring recommends `PaaS` + `Public Cloud` (and explain *How We Decide*).
3. **Cost Calculator (40s):** Open *Cost Calculator*, enter users, VM size, storage, and transfer, and show the 5-model comparison (On-Demand IaaS, Reserved IaaS, PaaS, SaaS, On-Premise) with separate compute, storage, and transfer costs in `₹`.
4. **24-Hour Auto-Scaling (40s):** Open *Auto-Scaling Simulator*, select `College ERP`, and show the 24-hour chart comparing Dynamic Instances vs. Fixed Peak Provisioning, highlighting 70% target utilization, 1-hour scale-up delay, waste %, money saved, and SLA breach hours.
5. **Saved Scenarios & Neon Persistence (40s):** Save the scenario, copy the `/scenario/:id` shareable URL, refresh or open it directly, and run a *Side-by-Side Comparison* between two saved scenarios.

---

## B. Five-Minute Detailed Demonstration
1. **Dashboard Overview:** Point out the 4 KPIs and the `✓ Official ABES Cloud Rate Card (₹ INR)` badge.
2. **Service Model Advisor:** Test *High* control → `IaaS`, then *Medium* → `PaaS`.
3. **Deployment Advisor:** Test *Strict* security + *Dedicated budget* → `Private Cloud`.
4. **How We Decide:** Show that every rule matches `services/advisorService.js`.
5. **Cost Calculator:** Submit `10` users, `Medium` VM, `100 GB` storage, `50 GB` transfer → show `SaaS` (`₹1,500`) as cheapest vs. On-Demand IaaS (`₹6,210`).
6. **Auto-Scaling Simulator:** Switch between `College ERP` and `Food Delivery`, edit a value in the 24-hour traffic curve, and point out the red dashed Fixed Peak line.
7. **Saved Scenarios:** Save a scenario, click *Open*, click *Copy Link*, and compare two scenarios side by side.

---

## C. Twenty Viva Questions & Answers
1. **What is Cloud Computing?** Delivering compute, storage, and software over the internet on-demand with pay-as-you-go pricing.
2. **Difference between IaaS, PaaS, and SaaS?** IaaS gives raw VMs/OS control; PaaS manages the runtime so you focus on code; SaaS is ready-to-use software.
3. **Public vs. Private vs. Hybrid vs. Community Cloud?** Public is shared multi-tenant; Private is dedicated single-tenant; Hybrid combines both; Community is shared by organizations with common goals.
4. **How does CloudWise calculate monthly cost?** Using `config/abesRates.js`: `720` hours/month, `₹2/GB` storage, `₹5/GB` transfer, and model-specific compute rates.
5. **What is a Reserved Instance?** Committing to a VM for all `720` hours/month in exchange for a `40%` discount.
6. **What is Auto-Scaling?** Automatically adding or removing instances as traffic rises or falls.
7. **Why 70% target utilization?** Leaving `30%` headroom prevents CPU saturation during sudden micro-spikes.
8. **What is an SLA breach hour in CloudWise?** An hour where active instances are fewer than required instances—caused here by the `1-hour` scale-up delay.
9. **What is Over-Provisioning Waste?** The percentage of instance-hours wasted if you provision for peak demand all 24 hours instead of auto-scaling.
10. **What is a REST API?** An HTTP interface using standard methods (`GET`, `POST`) and JSON payloads.
11. **Why Express.js?** Lightweight, fast Node.js framework for routing, middleware, and serving static files.
12. **Why PostgreSQL & Neon?** PostgreSQL is a reliable relational DB with `JSONB` support; Neon offers a serverless, free-tier PostgreSQL without a credit card.
13. **How is persistence guaranteed?** Scenarios are stored in Neon PostgreSQL, so server restarts or redeploys lose zero data.
14. **How does the 24-hour traffic curve work?** 24 hourly `req/s` values (`00:00`–`23:00`) from templates or custom user input.
15. **How would CloudWise handle 800 concurrent users?** Stateless Express instances can scale horizontally behind a load balancer while Neon handles pooled queries.
16. **Why keep `abesRates.js` separate?** Single source of truth—changing a rate updates both cost and scaling logic immediately.
17. **How are secrets protected?** `DATABASE_URL` lives only in `.env` (gitignored) and hosting environment variables; `.env.example` has placeholders only.
18. **How did you test CloudWise?** 6 automated Node.js test suites (`advisorService`, `costCalculator`, `scalingSimulator`, `autoScalingService`, `api`, `scenarioService`) plus live Neon CRUD checks.
19. **What is `/health` used for?** Evaluators and load balancers ping `GET /health` to verify the backend is alive.
20. **What are the current limitations?** No user login/auth, and free-tier Render services sleep after 15 minutes of inactivity.

---

## D. Project Code Explanation
- **`config/abesRates.js`:** Centralized official ABES rate card, scaling rules, and `personalVariant: 27`.
- **`config/db.js`:** Connects to Neon PostgreSQL via `process.env.DATABASE_URL` and defines the `scenarios` table.
- **`services/advisorService.js`:** Rule-based scoring for Service and Deployment models.
- **`services/costCalculator.js`:** Computes 5-model monthly costs in INR.
- **`services/autoScalingService.js`:** Simulates 24-hour scaling with 70% utilization, min 1 instance, and 1-hour delay.
- **`services/scenarioService.js`:** CRUD operations for Neon PostgreSQL.
- **`controllers/cloudwiseController.js` & `routes/api.js`:** HTTP handlers and `/api/*` routing.
- **`server.js`:** Express entry point, `dotenv.config()`, `/health`, static `public/` serving, and `/scenario/:id` fallback.
- **`public/index.html`, `public/css/style.css`, `public/js/charts.js`, `public/js/app.js`:** Responsive dashboard UI and Chart.js visualizations.
